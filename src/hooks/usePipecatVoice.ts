import { useState, useRef, useEffect, useCallback } from 'react';
import { Platform, DeviceEventEmitter } from 'react-native';
import Sound from 'react-native-sound';
import RNFS from 'react-native-fs';
import AudioRecord from 'react-native-audio-record';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import PIPECAT_CONFIG from '../config/pipecatConfig';
import { VoiceAgentClient } from '../services/rn-decoder';
import { pcm16ToWav } from '../utils/wav';

Sound.setCategory('Playback');

// ─── Public types ─────────────────────────────────────────────────────────────

export type ConnectionState =
  | 'idle'        // no active session
  | 'connecting'  // WebSocket handshake in progress
  | 'connected'   // socket open; waiting for bot-ready
  | 'listening'   // bot ready; mic streaming; VAD watching for speech
  | 'processing'  // user stopped speaking; bot is thinking
  | 'speaking'    // bot is playing back audio
  | 'error';

export interface UsePipecatVoiceReturn {
  connectionState: ConnectionState;
  isRecording: boolean;
  error: string | null;
  userTranscript: string;
  botTranscript: string;
  startSession: () => Promise<void>;
  stopSession: (deferred?: boolean) => Promise<void>;
  toggleRecording: () => Promise<void>;
  clearError: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const usePipecatVoice = (): UsePipecatVoiceReturn => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userTranscript, setUserTranscript] = useState('');
  const [botTranscript, setBotTranscript] = useState('');

  const agentRef          = useRef<VoiceAgentClient | null>(null);
  const soundRef          = useRef<Sound | null>(null);
  const audioInitRef      = useRef(false);
  const audioStartedRef   = useRef(false);
  const audioSubRef       = useRef<ReturnType<typeof DeviceEventEmitter.addListener> | null>(null);
  const isActiveRef       = useRef(false);
  const sessionLockRef    = useRef(false);
  const botPcmBufRef      = useRef<Uint8Array[]>([]);
  const botSampleRateRef  = useRef(24000);
  const pendingStopRef    = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const clearError = useCallback(() => setError(null), []);

  const releaseSound = useCallback(() => {
    if (soundRef.current) {
      soundRef.current.stop();
      soundRef.current.release();
      soundRef.current = null;
    }
  }, []);

  const requestMicPermission = useCallback(async (): Promise<boolean> => {
    const permission = Platform.OS === 'ios'
      ? PERMISSIONS.IOS.MICROPHONE
      : PERMISSIONS.ANDROID.RECORD_AUDIO;

    let status = await check(permission);
    if (status !== RESULTS.GRANTED) {
      status = await request(permission);
    }
    if (status !== RESULTS.GRANTED) {
      setError('Microphone permission denied. Please enable it in Settings.');
      return false;
    }
    return true;
  }, []);

  // ── Bot audio playback ─────────────────────────────────────────────────────

  const playBotAudio = useCallback(async () => {
    const chunks = botPcmBufRef.current;
    if (chunks.length === 0) return;

    // Concatenate all received PCM16 chunks into a single buffer
    const totalLen = chunks.reduce((n, c) => n + c.length, 0);
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) { combined.set(c, offset); offset += c.length; }
    botPcmBufRef.current = [];

    try {
      // Build a valid WAV file and write to a temp path
      const wav       = pcm16ToWav(combined, botSampleRateRef.current);
      const wavBase64 = uint8ArrayToBase64(wav);
      const tempPath  = `${RNFS.TemporaryDirectoryPath}/pipecat_bot_${Date.now()}.wav`;

      await RNFS.writeFile(tempPath, wavBase64, 'base64');

      releaseSound();
      const sound = new Sound(tempPath, '', (err) => {
        if (err) {
          console.warn('[usePipecatVoice] Sound load error:', err);
          setConnectionState('listening');
          return;
        }
        soundRef.current = sound;
        sound.play((success) => {
          if (!success) console.warn('[usePipecatVoice] Playback interrupted');
          setConnectionState('listening');
          RNFS.unlink(tempPath).catch(() => {}); // clean up temp file
        });
      });
    } catch (err) {
      console.warn('[usePipecatVoice] playBotAudio error:', err);
      setConnectionState('listening');
    }
  }, [releaseSound]);

  // ── Mic streaming ──────────────────────────────────────────────────────────

  const startAudioStreaming = useCallback(() => {
    try {
      if (!audioInitRef.current) {
        AudioRecord.init({
          sampleRate:    PIPECAT_CONFIG.AUDIO.SAMPLE_RATE,
          channels:      PIPECAT_CONFIG.AUDIO.CHANNELS,
          bitsPerSample: 16,
          audioSource:   1,  // MIC — most universal including emulator
          wavFile:       'pipecat_mic.wav',
        });
        audioInitRef.current = true;
      }

      // Use DeviceEventEmitter directly — bypasses the broken NativeEventEmitter
      // wrapper in react-native-audio-record under New Architecture.
      // The native Android module emits 'data' with a base64 string via
      // RCTDeviceEventEmitter, which DeviceEventEmitter can receive reliably.
      if (audioSubRef.current) {
        audioSubRef.current.remove();
        audioSubRef.current = null;
      }
      audioSubRef.current = DeviceEventEmitter.addListener('data', (b64: string) => {
        if (!isActiveRef.current || !agentRef.current) return;
        try {
          agentRef.current.sendAudio(base64ToUint8Array(b64));
        } catch (e) {
          console.warn('[usePipecatVoice] sendAudio error:', e);
        }
      });

      AudioRecord.start();
      audioStartedRef.current = true;
      setIsRecording(true);
      console.log('[usePipecatVoice] 🎙️  Mic streaming started (DeviceEventEmitter)');
    } catch (e) {
      console.error('[usePipecatVoice] AudioRecord.start() failed:', e);
      audioStartedRef.current = false;
      if (audioSubRef.current) { audioSubRef.current.remove(); audioSubRef.current = null; }
      setIsRecording(false);
    }
  }, []);

  const stopAudioStreaming = useCallback(async () => {
    if (audioSubRef.current) {
      audioSubRef.current.remove();
      audioSubRef.current = null;
    }
    if (audioStartedRef.current) {
      try { await AudioRecord.stop(); } catch (e) {
        console.warn('[usePipecatVoice] AudioRecord.stop() error:', e);
      }
      audioStartedRef.current = false;
    }
    setIsRecording(false);
    console.log('[usePipecatVoice] ⏹️  Mic streaming stopped');
  }, []);

  // ── Session lifecycle ──────────────────────────────────────────────────────

  const startSession = useCallback(async () => {
    // Cancel any pending deferred stop (e.g. from React Strict Mode fast-remount)
    if (pendingStopRef.current) {
      clearTimeout(pendingStopRef.current);
      pendingStopRef.current = null;
    }
    if (sessionLockRef.current || isActiveRef.current) return;
    sessionLockRef.current = true;

    try {
      clearError();
      setConnectionState('connecting');

      const ok = await requestMicPermission();
      if (!ok) { setConnectionState('idle'); return; }

      const agent = new VoiceAgentClient(PIPECAT_CONFIG.WS_URL, {
        onConnected: () => {
          console.log('[usePipecatVoice] ✅ WebSocket connected');
          setConnectionState('connected');
        },

        onBotReady: () => {
          console.log('[usePipecatVoice] 🤖 Bot ready — starting mic stream');
          isActiveRef.current = true;
          setConnectionState('listening');
          startAudioStreaming();
        },

        onBotAudio: (pcm, sampleRate) => {
          botSampleRateRef.current = sampleRate;
          botPcmBufRef.current.push(new Uint8Array(pcm)); // copy the buffer
        },

        onUserTranscript: (text, final) => {
          if (final && text) setUserTranscript(text);
        },

        onBotTranscript: (text) => {
          if (text) setBotTranscript(text);
        },

        onUserSpeaking: (speaking) => {
          if (!speaking) setConnectionState('processing');
          // user-started-speaking → stay in 'listening' state (VAD feedback)
        },

        onBotSpeaking: (speaking) => {
          if (speaking) {
            botPcmBufRef.current = []; // clear buffer for this response
            setConnectionState('speaking');
          } else {
            playBotAudio(); // bot finished — assemble WAV and play
          }
        },

        onError: (msg, fatal) => {
          console.error('[usePipecatVoice] ❌ Error:', msg, 'fatal:', fatal);
          setError(msg);
          if (fatal) setConnectionState('error');
        },

        onDisconnected: () => {
          console.log('[usePipecatVoice] 🔌 Disconnected');
          isActiveRef.current = false;
          sessionLockRef.current = false;
          setIsRecording(false);
          setConnectionState('idle');
        },
      });

      agentRef.current = agent;
      agent.connect();
    } catch (err) {
      sessionLockRef.current = false;
      const msg = err instanceof Error ? err.message : 'Failed to start session';
      setError(msg);
      setConnectionState('error');
      console.error('[usePipecatVoice] startSession error:', err);
    }
  }, [clearError, requestMicPermission, startAudioStreaming, playBotAudio]);

  const stopSession = useCallback(async (deferred = false) => {
    if (deferred) {
      // Schedule a deferred stop; startSession will cancel it on fast remount
      pendingStopRef.current = setTimeout(async () => {
        pendingStopRef.current = null;
        await stopSession(false);
      }, 500);
      return;
    }
    isActiveRef.current = false;
    sessionLockRef.current = false;
    await stopAudioStreaming();
    releaseSound();
    botPcmBufRef.current = [];
    if (agentRef.current) {
      agentRef.current.disconnect();
      agentRef.current = null;
    }
    setConnectionState('idle');
    console.log('[usePipecatVoice] ✅ Session stopped');
  }, [stopAudioStreaming, releaseSound]);

  /**
   * Convenience toggle used by the mic button in VoiceScreen:
   * - idle / error  → start a new session
   * - any other     → stop the current session
   */
  const toggleRecording = useCallback(async () => {
    if (connectionState === 'idle' || connectionState === 'error') {
      await startSession();
    } else {
      await stopSession();
    }
  }, [connectionState, startSession, stopSession]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  // Use the same pendingStopRef so startSession() on Strict Mode remount can
  // cancel this before it fires and tears down a still-live session.
  useEffect(() => {
    return () => {
      if (pendingStopRef.current) clearTimeout(pendingStopRef.current);
      pendingStopRef.current = setTimeout(() => {
        pendingStopRef.current = null;
        isActiveRef.current = false;
        if (audioSubRef.current) { audioSubRef.current.remove(); audioSubRef.current = null; }
        if (audioStartedRef.current) {
          AudioRecord.stop().catch(() => {});
          audioStartedRef.current = false;
        }
        if (agentRef.current) { agentRef.current.disconnect(); agentRef.current = null; }
        releaseSound();
      }, 600);
    };
  }, [releaseSound]);

  return {
    connectionState,
    isRecording,
    error,
    userTranscript,
    botTranscript,
    startSession,
    stopSession,
    toggleRecording,
    clearError,
  };
};

// ─── Base64 ↔ Uint8Array helpers ──────────────────────────────────────────────

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  // Process in 32 KB slices to avoid stack-size limits on large audio buffers
  const CHUNK = 32768;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export default usePipecatVoice;
