/**
 * Pipecat RTVI + Protobuf integration for React Native.
 *
 * Provides:
 *   decodeFrame        — decode any binary WebSocket frame from the server
 *   encodeAudioFrame   — wrap mic PCM16 bytes for sending
 *   encodeRTVIMessage  — wrap RTVI control messages (client-ready, disconnect-bot, …)
 *   VoiceAgentClient   — plug-and-play connection class
 *
 * Protocol reference (all transport is binary Protobuf):
 *   Frame.audio   → AudioRawFrame  (PCM16, 24 kHz from server / 16 kHz to server)
 *   Frame.message → MessageFrame   (JSON-encoded RTVI events)
 *   Frame.transcription → TranscriptionFrame
 *   Frame.text    → TextFrame
 */

import protobuf from 'protobufjs/light';

// ─── Protobuf schema (JSON descriptor — no .proto file needed) ───────────────

const SCHEMA = {
  nested: {
    pipecat: {
      nested: {
        TextFrame: {
          fields: {
            id:   { type: 'uint64', id: 1 },
            name: { type: 'string', id: 2 },
            text: { type: 'string', id: 3 },
          },
        },
        AudioRawFrame: {
          fields: {
            id:           { type: 'uint64', id: 1 },
            name:         { type: 'string', id: 2 },
            audio:        { type: 'bytes',  id: 3 },
            sample_rate:  { type: 'uint32', id: 4 },
            num_channels: { type: 'uint32', id: 5 },
          },
        },
        TranscriptionFrame: {
          fields: {
            id:        { type: 'uint64', id: 1 },
            name:      { type: 'string', id: 2 },
            text:      { type: 'string', id: 3 },
            user_id:   { type: 'string', id: 4 },
            timestamp: { type: 'string', id: 5 },
          },
        },
        MessageFrame: {
          fields: {
            data: { type: 'string', id: 1 },
          },
        },
        Frame: {
          oneofs: {
            frame: { oneof: ['text', 'audio', 'transcription', 'message'] },
          },
          fields: {
            text:          { type: 'TextFrame',          id: 1 },
            audio:         { type: 'AudioRawFrame',      id: 2 },
            transcription: { type: 'TranscriptionFrame', id: 3 },
            message:       { type: 'MessageFrame',       id: 4 },
          },
        },
      },
    },
  },
};

const root = protobuf.Root.fromJSON(SCHEMA as any);
const FrameType = root.lookupType('pipecat.Frame');

// ─── Public types ─────────────────────────────────────────────────────────────

export interface AudioFrame {
  audio: Uint8Array;
  sample_rate: number;
  num_channels: number;
}

export interface TranscriptionFrame {
  text: string;
  user_id: string;
  timestamp: string;
}

export type DecodedFrame =
  | { type: 'text';          text: string }
  | { type: 'audio';         audio: AudioFrame }
  | { type: 'transcription'; transcription: TranscriptionFrame }
  | { type: 'message';       data: string };

// ─── Codec helpers ────────────────────────────────────────────────────────────

/**
 * Decode a binary WebSocket frame received from the server.
 * Returns null on any decoding error.
 */
export function decodeFrame(buffer: ArrayBuffer): DecodedFrame | null {
  try {
    const msg = FrameType.decode(new Uint8Array(buffer)) as any;

    if (msg.text)          return { type: 'text',          text: msg.text.text ?? '' };
    if (msg.audio)         return {
      type: 'audio',
      audio: {
        audio:        new Uint8Array(msg.audio.audio as Uint8Array),
        sample_rate:  msg.audio.sample_rate  as number ?? 24000,
        num_channels: msg.audio.num_channels as number ?? 1,
      },
    };
    if (msg.transcription) return {
      type: 'transcription',
      transcription: {
        text:      msg.transcription.text      ?? '',
        user_id:   msg.transcription.user_id   ?? '',
        timestamp: msg.transcription.timestamp ?? '',
      },
    };
    if (msg.message)       return { type: 'message', data: msg.message.data ?? '' };

    return null;
  } catch (err) {
    console.warn('[rn-decoder] decodeFrame error:', err);
    return null;
  }
}

/**
 * Wrap a raw PCM16 chunk in an AudioRawFrame so it can be sent to the server.
 * @param pcm16       Uint8Array of PCM16 samples (16 kHz, mono, ~640 bytes = 20 ms)
 * @param sampleRate  Recording sample rate (default: 16000)
 * @param numChannels Mono = 1 (default)
 */
export function encodeAudioFrame(
  pcm16: Uint8Array,
  sampleRate = 16000,
  numChannels = 1,
): Uint8Array {
  const msg = FrameType.create({
    audio: {
      name:         'AudioRawFrame',
      audio:        pcm16,
      sample_rate:  sampleRate,
      num_channels: numChannels,
    },
  });
  return FrameType.encode(msg).finish() as Uint8Array;
}

/**
 * Wrap an RTVI control event in a MessageFrame.
 * @param type  e.g. 'client-ready', 'disconnect-bot'
 * @param data  Optional payload object
 */
export function encodeRTVIMessage(type: string, data: Record<string, unknown> = {}): Uint8Array {
  const payload = JSON.stringify({
    id:    `rtvi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label: 'rtvi-ai',
    type,
    data,
  });
  const msg = FrameType.create({ message: { data: payload } });
  return FrameType.encode(msg).finish() as Uint8Array;
}

// ─── VoiceAgentClient ─────────────────────────────────────────────────────────

export interface VoiceAgentCallbacks {
  /** Bot is initialised and ready to receive audio */
  onBotReady?: () => void;
  /** PCM16 audio from the bot; sampleRate is always 24000 */
  onBotAudio?: (pcm: Uint8Array, sampleRate: number) => void;
  /** STT result; final=true means end-of-utterance */
  onUserTranscript?: (text: string, final: boolean) => void;
  /** LLM response text */
  onBotTranscript?: (text: string) => void;
  /** VAD: true = user started speaking, false = user stopped */
  onUserSpeaking?: (speaking: boolean) => void;
  /** TTS: true = bot started speaking, false = bot stopped */
  onBotSpeaking?: (speaking: boolean) => void;
  /** Server-side error */
  onError?: (message: string, fatal: boolean) => void;
  /** WebSocket opened */
  onConnected?: () => void;
  /** WebSocket closed */
  onDisconnected?: () => void;
}

export class VoiceAgentClient {
  private ws: WebSocket | null = null;

  constructor(
    private readonly url: string,
    private readonly callbacks: VoiceAgentCallbacks = {},
  ) {}

  connect(): void {
    if (this.ws) this.disconnect();

    this.ws = new WebSocket(this.url);
    (this.ws as any).binaryType = 'arraybuffer';

    this.ws.onopen = () => {
      console.log('[VoiceAgent] Connected to', this.url);
      this.callbacks.onConnected?.();
      this._sendRTVI('client-ready', { version: '1.0' });
    };

    this.ws.onmessage = (event: any) => {
      const data = event.data;
      if (data instanceof ArrayBuffer) {
        this._handleFrame(data);
      } else if (typeof data === 'string') {
        // React Native New Architecture may deliver binary frames as base64 strings
        try {
          const raw = atob(data);
          const buf = new ArrayBuffer(raw.length);
          const view = new Uint8Array(buf);
          for (let i = 0; i < raw.length; i++) view[i] = raw.charCodeAt(i);
          this._handleFrame(buf);
        } catch {
          // Plain-text control message — ignore
        }
      }
    };

    this.ws.onerror = (err: any) => {
      const msg = (err as any)?.message ?? 'WebSocket error';
      console.error('[VoiceAgent] Error:', msg);
      this.callbacks.onError?.(msg, false);
    };

    this.ws.onclose = (event: any) => {
      console.log(
        '[VoiceAgent] Disconnected — code:', event?.code,
        'reason:', event?.reason || '(none)',
        'wasClean:', event?.wasClean,
      );
      this.ws = null;
      this.callbacks.onDisconnected?.();
    };
  }

  disconnect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this._sendRTVI('disconnect-bot', {});
      this.ws.close();
    }
    this.ws = null;
  }

  /** Stream a ~640-byte PCM16 chunk (16 kHz, mono) recorded from the mic */
  sendAudio(pcm16: Uint8Array): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(encodeAudioFrame(pcm16));
    }
  }

  private _sendRTVI(type: string, data: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(encodeRTVIMessage(type, data));
    }
  }

  private _handleFrame(buffer: ArrayBuffer): void {
    const frame = decodeFrame(buffer);
    if (!frame) return;

    if (frame.type === 'audio') {
      this.callbacks.onBotAudio?.(frame.audio.audio, frame.audio.sample_rate);
      return;
    }

    if (frame.type === 'transcription') {
      this.callbacks.onUserTranscript?.(frame.transcription.text, true);
      return;
    }

    if (frame.type === 'message') {
      this._handleRTVI(frame.data);
    }
  }

  private _handleRTVI(raw: string): void {
    let msg: any;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.label !== 'rtvi-ai') return;

    switch (msg.type as string) {
      case 'bot-ready':
        this.callbacks.onBotReady?.();
        break;
      case 'user-started-speaking':
        this.callbacks.onUserSpeaking?.(true);
        break;
      case 'user-stopped-speaking':
        this.callbacks.onUserSpeaking?.(false);
        break;
      case 'user-transcription':
        this.callbacks.onUserTranscript?.(
          msg.data?.text    ?? '',
          msg.data?.final   ?? false,
        );
        break;
      case 'bot-started-speaking':
        this.callbacks.onBotSpeaking?.(true);
        break;
      case 'bot-stopped-speaking':
        this.callbacks.onBotSpeaking?.(false);
        break;
      case 'bot-transcription':
        this.callbacks.onBotTranscript?.(msg.data?.text ?? '');
        break;
      case 'error': {
        // Log the full payload so the developer can see the real error text
        console.warn('[VoiceAgent] RTVI error payload:', JSON.stringify(msg.data));
        const errMsg =
          msg.data?.message ?? msg.data?.error ?? JSON.stringify(msg.data) ?? 'Unknown error';
        this.callbacks.onError?.(errMsg, msg.data?.fatal ?? false);
        break;
      }
    }
  }
}
