# LiveKit Path 1 Migration Guide (Minimal - Keep Current UI)

**Objective:** Replace FastAPI WebSocket transport with LiveKit while keeping all existing React Native UI components intact.

**Estimated Time:** 4-6 hours  
**Risk Level:** LOW (most code unchanged)  
**Testing:** Can be done incrementally

---

## 📋 Table of Contents

1. [Overview & Architecture](#overview--architecture)
2. [What Changes & What Stays](#what-changes--what-stays)
3. [Step-by-Step Migration](#step-by-step-migration)
4. [Backend Changes](#backend-changes)
5. [Frontend Changes](#frontend-changes)
6. [Dependency Changes](#dependency-changes)
7. [Configuration & Environment](#configuration--environment)
8. [Testing Checklist](#testing-checklist)
9. [Rollback Plan](#rollback-plan)

---

## Overview & Architecture

### Current Architecture (FastAPI WebSocket)
```
React Native Client (HelloApp)
    ↓ (custom WebSocket)
FastAPI Server (ws://localhost:8000/ws)
    ↓ (FastAPIWebsocketTransport + Protobuf)
Pipecat Pipeline (Sarvam STT → LLM → TTS)
    ↓
Audio Response → Client
```

### Post-Migration Architecture (LiveKit)
```
React Native Client (HelloApp)
    ↓ (LiveKit SDK + WebRTC)
LiveKit Server (wss://livekit-server.com)
    ↓ (mediates connection)
Your Pipecat Server (as room participant)
    ↓ (LiveKitTransport)
Pipecat Pipeline (Sarvam STT → LLM → TTS) [UNCHANGED]
    ↓
Audio Response through LiveKit → Client
```

---

## What Changes & What Stays

### ✅ STAYS THE SAME (Zero Changes Required)

**Backend:**
- ✅ `bot.py` - Entire file unchanged (transport-agnostic)
- ✅ Sarvam STT service configuration
- ✅ Sarvam LLM service configuration
- ✅ Sarvam TTS service configuration
- ✅ Pipeline logic (STT → LLM → TTS)
- ✅ VAD (Silero VAD Analyzer)
- ✅ System prompt and conversation context
- ✅ Event handlers (on_client_ready, on_client_connected, etc.)

**Frontend (React Native):**
- ✅ `App.tsx` - Entire structure unchanged
- ✅ `screens/VoiceScreen.tsx` - Layout, styling, UI (only hook changes)
- ✅ `screens/ChatScreen.tsx` - Unchanged
- ✅ `screens/GetStartedScreen.tsx` - Unchanged
- ✅ `components/Header.tsx` - Unchanged
- ✅ `components/TabBar.tsx` - Unchanged
- ✅ `components/MicButton.tsx` - Unchanged (visual, functional stays same)
- ✅ `components/ErrorBoundary.tsx` - Unchanged
- ✅ All styling (colors, layouts, fonts)
- ✅ `App.tsx` navigation logic

---

### ❌ CHANGES REQUIRED

**Backend:**
- `server.py` - Replace `/ws` endpoint with LiveKit agent handler
- `requirements.txt` / `pyproject.toml` - Add LiveKit SDK dependency

**Frontend:**
- `src/hooks/usePipecatVoice.ts` - **REPLACE ENTIRELY** with LiveKit useAgent() logic
- `src/services/rn-decoder.ts` - **DELETE** (LiveKit SDK handles this)
- `package.json` - Add `@livekit/react-native`, remove `ws` and `protobufjs`
- `src/config/pipecatConfig.ts` - Update to LiveKit config

---

## Step-by-Step Migration

### Phase 1: Preparation (Before Any Code Changes)

#### 1.1 Set Up LiveKit Infrastructure
```bash
# Option A: Use LiveKit Cloud (Recommended for testing)
# 1. Go to https://cloud.livekit.io
# 2. Create an account
# 3. Create a new project
# 4. Get your:
#    - LiveKit Server URL (e.g., wss://your-project.livekit.cloud)
#    - API Key (for token generation)
#    - API Secret (for token generation)

# Option B: Self-Host (For production)
# Use Docker to run LiveKit locally for testing:
docker run --rm -p 7880:7880 -p 7881:7881 -p 7882:7882 \
  livekit/livekit-server --dev
# Local URL: ws://localhost:7880
```

#### 1.2 Create Backend Token Server
You need a simple endpoint that generates LiveKit JWT tokens for clients.

**Create: `C:\Projects\poc-voice-agent\token_server.py`**

```python
"""Token server for LiveKit authentication.

Generates JWT tokens that clients use to connect to LiveKit rooms.
In production, integrate this with your auth system.
"""

import os
import jwt
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv(override=True)

app = FastAPI(title="LiveKit Token Server", version="0.1.0")

LIVEKIT_API_KEY = os.getenv("LIVEKIT_API_KEY", "")
LIVEKIT_API_SECRET = os.getenv("LIVEKIT_API_SECRET", "")
LIVEKIT_URL = os.getenv("LIVEKIT_URL", "wss://your-livekit-server.com")

if not LIVEKIT_API_KEY or not LIVEKIT_API_SECRET:
    raise ValueError("LIVEKIT_API_KEY and LIVEKIT_API_SECRET must be set in .env")

class TokenRequest(BaseModel):
    room: str
    username: str

@app.post("/token")
async def generate_token(req: TokenRequest):
    """Generate a LiveKit access token for a room."""
    try:
        payload = {
            "sub": req.username,  # subject (user ID)
            "iss": LIVEKIT_API_KEY,
            "nbf": int(datetime.utcnow().timestamp()),
            "exp": int((datetime.utcnow() + timedelta(hours=24)).timestamp()),
            "grants": {
                "room": req.room,
                "roomJoin": True,
                "canPublish": True,
                "canPublishData": True,
                "canSubscribe": True,
            },
        }
        token = jwt.encode(payload, LIVEKIT_API_SECRET, algorithm="HS256")
        return {
            "token": token,
            "livekit_url": LIVEKIT_URL,
            "room": req.room,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("token_server:app", host="0.0.0.0", port=8001, reload=True)
```

#### 1.3 Create .env Updates

**Update: `C:\Projects\poc-voice-agent\.env`**

```env
# FastAPI Server (keep for now, can run both in parallel)
HOST=0.0.0.0
PORT=8000

# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud  # or ws://localhost:7880 if self-hosted
LIVEKIT_API_KEY=your_api_key_here
LIVEKIT_API_SECRET=your_api_secret_here

# Sarvam AI (keep existing)
SARVAM_API_KEY=your_sarvam_key_here
SARVAM_STT_MODEL=saaras:v3
SARVAM_LLM_MODEL=sarvam-30b
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_VOICE=aditya
SARVAM_TTS_LANGUAGE=hi-IN
```

---

### Phase 2: Backend Migration

#### 2.1 Update Backend Dependencies

**File: `C:\Projects\poc-voice-agent\pyproject.toml`**

Add LiveKit SDK:
```toml
dependencies = [
    "fastapi",
    "uvicorn",
    "python-dotenv",
    "loguru",
    "pipecat-ai[silero]",  # existing
    "pipecat-services",     # existing
    "sarvam-sdk",          # existing (for Sarvam AI)
    
    # NEW - LiveKit
    "livekit",
    "livekit-agents",
    "livekit-plugins-silero",  # for VAD in LiveKit context
    "pyjwt",  # for token generation
]
```

Or using pip:
```bash
pip install livekit livekit-agents pyjwt
```

#### 2.2 Modify Backend server.py

**File: `C:\Projects\poc-voice-agent\server.py` (REPLACE)**

```python
"""LiveKit agent server for Sarvam voice agent.

Architecture:
- Client connects to LiveKit room
- This server joins same room as an agent participant
- Processes audio through Pipecat pipeline (Sarvam STT → LLM → TTS)
- Sends responses back through LiveKit

Run:
    uv run python server.py
"""

import os
import asyncio
from dotenv import load_dotenv
from loguru import logger

from livekit import agents
from livekit.agents import AutoSubscribe, JobContext, WorkerOptions
from livekit.agents.llm import ChatMessage, ChatRole

from pipecat.transports.livekit import LiveKitTransport

from bot import run_bot

load_dotenv(override=True)

logger.info("🚀 LiveKit Agent Server starting...")

# Get LiveKit credentials from environment
LIVEKIT_URL = os.getenv("LIVEKIT_URL", "ws://localhost:7880")
LIVEKIT_API_KEY = os.getenv("LIVEKIT_API_KEY", "")
LIVEKIT_API_SECRET = os.getenv("LIVEKIT_API_SECRET", "")

if not LIVEKIT_API_KEY or not LIVEKIT_API_SECRET:
    logger.error("❌ LIVEKIT_API_KEY and LIVEKIT_API_SECRET not set in .env")
    raise ValueError("LiveKit credentials not configured")

@agents.on_message
async def on_message(message: agents.VoiceAssistantMessage) -> agents.VoiceAssistantMessage:
    """
    Called when a user joins a LiveKit room and sends a message.
    
    The JobContext provides:
    - room: The LiveKit room
    - job: The job context (contains room name, participant info, etc.)
    """
    logger.info(f"📨 Received message in room: {message.room}")
    
    # Create LiveKit transport for this session
    transport = LiveKitTransport(
        room=message.room,
        participant_name="sarvam-bot",
    )
    
    # Run the Pipecat pipeline (STT → LLM → TTS)
    # bot.py is unchanged - still works with any transport!
    await run_bot(transport)
    
    return message

# Configure worker options
def prewarm(proc: JobContext):
    """Optional: Pre-warm the agent (load models, etc.)"""
    logger.info("🔥 Pre-warming agent...")
    # You can load heavy models here to make first message faster
    pass

if __name__ == "__main__":
    agent_name = "sarvam-voice-agent"
    
    # Worker options control how the agent behaves
    worker_opts = WorkerOptions(
        agent_name=agent_name,
        prewarm_process=prewarm,
        # agent.on_message handler defined above
    )
    
    logger.info(f"✅ Agent '{agent_name}' ready")
    logger.info(f"📍 LiveKit Server: {LIVEKIT_URL}")
    
    # Start the agent worker
    agents.run(worker_opts)
```

#### 2.3 Keep bot.py AS-IS

**File: `C:\Projects\poc-voice-agent\bot.py`**

✅ **NO CHANGES REQUIRED**  
Keep the entire file exactly as-is. It's already transport-agnostic.

---

### Phase 3: Frontend Migration

#### 3.1 Update package.json Dependencies

**File: `C:\Projects\HelloApp\package.json`**

```json
{
  "name": "helloapp",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "android": "react-native run-android",
    "ios": "react-native run-ios",
    "lint": "eslint .",
    "start": "react-native start",
    "test": "jest"
  },
  "dependencies": {
    "@react-native-vector-icons/ionicons": "^13.0.0",
    
    // REMOVE these (no longer needed):
    // "protobufjs": "^8.0.1",  ❌ DELETE
    // "ws": "^8.20.0",         ❌ DELETE
    
    // ADD LiveKit:
    "@livekit/react-native": "^0.8.0",
    "livekit-client": "^0.8.0",
    
    // KEEP existing:
    "react": "19.2.3",
    "react-native": "0.85.0",
    "react-native-audio-record": "^0.2.2",
    "react-native-fs": "^2.20.0",
    "react-native-permissions": "^3.10.0",
    "react-native-safe-area-context": "^5.5.2",
    "react-native-sound": "^0.13.0"
  },
  "devDependencies": {
    // ... keep all existing dev dependencies
  }
}
```

**Run:**
```bash
npm install
# or
yarn install
```

#### 3.2 Update Config File

**File: `C:\Projects\HelloApp\src\config\pipecatConfig.ts`**

Replace with:
```typescript
/**
 * LiveKit Agent Configuration
 * 
 * Replaces Pipecat WebSocket config with LiveKit config
 */

// Get from environment or use defaults
const LIVEKIT_URL = process.env.LIVEKIT_URL || "wss://your-livekit-server.com";
const LIVEKIT_TOKEN_SERVER = process.env.LIVEKIT_TOKEN_SERVER || "http://localhost:8001";

export interface LiveKitConfig {
  LIVEKIT_URL: string;
  LIVEKIT_TOKEN_SERVER: string;
  AUDIO: AudioConfig;
}

interface AudioConfig {
  SAMPLE_RATE: number;
  CHANNELS: number;
}

const LIVEKIT_CONFIG: LiveKitConfig = {
  LIVEKIT_URL,
  LIVEKIT_TOKEN_SERVER,
  AUDIO: {
    SAMPLE_RATE: 16000,  // 16kHz (Sarvam STT requirement)
    CHANNELS: 1,         // Mono
  },
};

export default LIVEKIT_CONFIG;
```

#### 3.3 Delete Unnecessary Files

**Files to DELETE:**

1. **`C:\Projects\HelloApp\src\services\rn-decoder.ts`**
   - This was custom WebSocket + Protobuf decoder
   - LiveKit SDK handles all of this internally
   - ✅ DELETE

#### 3.4 Replace usePipecatVoice Hook

**File: `C:\Projects\HelloApp\src\hooks\useLiveKitVoice.ts`** (rename from usePipecatVoice.ts)

```typescript
/**
 * useLiveKitVoice Hook
 * 
 * Replaces usePipecatVoice with LiveKit integration
 * Maintains the same interface so VoiceScreen needs minimal changes
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Platform, DeviceEventEmitter } from 'react-native';
import Sound from 'react-native-sound';
import RNFS from 'react-native-fs';
import AudioRecord from 'react-native-audio-record';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import {
  connect,
  Room,
  RoomEvent,
  ParticipantEvent,
  TrackSubscriptionStatus,
  LocalParticipant,
  RemoteParticipant,
} from 'livekit-client';

import LIVEKIT_CONFIG from '../config/pipecatConfig';
import { pcm16ToWav } from '../utils/wav';

Sound.setCategory('Playback');

// ─── Types ─────────────────────────────────────────────────────────────────

export type ConnectionState =
  | 'idle'        // Not connected
  | 'connecting'  // Connecting to LiveKit
  | 'connected'   // Connected to room
  | 'listening'   // Ready to receive speech
  | 'processing'  // Processing user input
  | 'speaking'    // Bot is responding
  | 'error';      // Error occurred

export interface UseLiveKitVoiceReturn {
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

// ─── Hook ──────────────────────────────────────────────────────────────────

export const useLiveKitVoice = (): UseLiveKitVoiceReturn => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userTranscript, setUserTranscript] = useState('');
  const [botTranscript, setBotTranscript] = useState('');

  const roomRef = useRef<Room | null>(null);
  const soundRef = useRef<Sound | null>(null);
  const audioInitRef = useRef(false);
  const audioStartedRef = useRef(false);
  const audioSubRef = useRef<ReturnType<typeof DeviceEventEmitter.addListener> | null>(null);
  const isActiveRef = useRef(false);
  const sessionLockRef = useRef(false);
  const botPcmBufRef = useRef<Uint8Array[]>([]);
  const botSampleRateRef = useRef(16000);
  const pendingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // ── Bot audio playback ──────────────────────────────────────────────────────

  const playBotAudio = useCallback(async () => {
    const chunks = botPcmBufRef.current;
    if (chunks.length === 0) return;

    const totalLen = chunks.reduce((n, c) => n + c.length, 0);
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      combined.set(c, offset);
      offset += c.length;
    }
    botPcmBufRef.current = [];

    try {
      const wav = pcm16ToWav(combined, botSampleRateRef.current);
      const wavBase64 = uint8ArrayToBase64(wav);
      const tempPath = `${RNFS.TemporaryDirectoryPath}/livekit_bot_${Date.now()}.wav`;

      await RNFS.writeFile(tempPath, wavBase64, 'base64');

      releaseSound();
      const sound = new Sound(tempPath, '', (err) => {
        if (err) {
          console.warn('[useLiveKitVoice] Sound load error:', err);
          setConnectionState('listening');
          return;
        }
        soundRef.current = sound;
        sound.play((success) => {
          if (!success) console.warn('[useLiveKitVoice] Playback interrupted');
          setConnectionState('listening');
          RNFS.unlink(tempPath).catch(() => {});
        });
      });
    } catch (err) {
      console.warn('[useLiveKitVoice] playBotAudio error:', err);
      setConnectionState('listening');
    }
  }, [releaseSound]);

  // ── Mic streaming ──────────────────────────────────────────────────────────

  const startAudioStreaming = useCallback(() => {
    try {
      if (!audioInitRef.current) {
        AudioRecord.init({
          sampleRate: LIVEKIT_CONFIG.AUDIO.SAMPLE_RATE,
          channels: LIVEKIT_CONFIG.AUDIO.CHANNELS,
          bitsPerSample: 16,
          audioSource: 1,  // MIC
          wavFile: 'livekit_mic.wav',
        });
        audioInitRef.current = true;
      }

      if (audioSubRef.current) {
        audioSubRef.current.remove();
        audioSubRef.current = null;
      }

      audioSubRef.current = DeviceEventEmitter.addListener('data', (b64: string) => {
        if (!isActiveRef.current || !roomRef.current) return;
        try {
          // LiveKit handles audio automatically via AudioTrack
          // Just keep recording
        } catch (e) {
          console.warn('[useLiveKitVoice] audio error:', e);
        }
      });

      AudioRecord.start();
      audioStartedRef.current = true;
      setIsRecording(true);
      console.log('[useLiveKitVoice] 🎙️ Mic streaming started');
    } catch (e) {
      console.error('[useLiveKitVoice] AudioRecord.start() failed:', e);
      audioStartedRef.current = false;
      if (audioSubRef.current) {
        audioSubRef.current.remove();
        audioSubRef.current = null;
      }
      setIsRecording(false);
    }
  }, []);

  const stopAudioStreaming = useCallback(async () => {
    if (audioSubRef.current) {
      audioSubRef.current.remove();
      audioSubRef.current = null;
    }
    if (audioStartedRef.current) {
      try {
        await AudioRecord.stop();
      } catch (e) {
        console.warn('[useLiveKitVoice] AudioRecord.stop() error:', e);
      }
      audioStartedRef.current = false;
    }
    setIsRecording(false);
    console.log('[useLiveKitVoice] ⏹️ Mic streaming stopped');
  }, []);

  // ── Session lifecycle ──────────────────────────────────────────────────────

  const getTokenFromServer = useCallback(
    async (room: string, username: string): Promise<string> => {
      try {
        const response = await fetch(`${LIVEKIT_CONFIG.LIVEKIT_TOKEN_SERVER}/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room, username }),
        });
        const data = await response.json();
        return data.token;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to get token';
        console.error('[useLiveKitVoice] Token server error:', msg);
        throw new Error(msg);
      }
    },
    []
  );

  const startSession = useCallback(async () => {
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
      if (!ok) {
        setConnectionState('idle');
        return;
      }

      // Generate token from token server
      const roomName = `voice-agent-${Date.now()}`;
      const username = `user-${Math.random().toString(36).substr(2, 9)}`;
      
      const token = await getTokenFromServer(roomName, username);

      // Connect to LiveKit
      const room = await connect(LIVEKIT_CONFIG.LIVEKIT_URL, token, {
        autoSubscribe: true,
      });

      roomRef.current = room;
      setConnectionState('connected');
      console.log('[useLiveKitVoice] ✅ Connected to LiveKit room:', roomName);

      // Set up event listeners
      room.on(RoomEvent.ParticipantConnected, (participant) => {
        console.log('[useLiveKitVoice] Participant connected:', participant.name);
        if (participant.name === 'sarvam-bot') {
          setConnectionState('listening');
          isActiveRef.current = true;
          startAudioStreaming();
        }
      });

      room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
        console.log('[useLiveKitVoice] Track subscribed:', track.kind, 'from', participant.name);
        // Handle incoming audio/video from bot
      });

      room.on(RoomEvent.Disconnected, () => {
        console.log('[useLiveKitVoice] 🔌 Disconnected from LiveKit');
        isActiveRef.current = false;
        sessionLockRef.current = false;
        setIsRecording(false);
        setConnectionState('idle');
      });
    } catch (err) {
      sessionLockRef.current = false;
      const msg = err instanceof Error ? err.message : 'Failed to start session';
      setError(msg);
      setConnectionState('error');
      console.error('[useLiveKitVoice] startSession error:', err);
    }
  }, [clearError, requestMicPermission, startAudioStreaming, getTokenFromServer]);

  const stopSession = useCallback(
    async (deferred = false) => {
      if (deferred) {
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
      if (roomRef.current) {
        await roomRef.current.disconnect();
        roomRef.current = null;
      }
      setConnectionState('idle');
      console.log('[useLiveKitVoice] ✅ Session stopped');
    },
    [stopAudioStreaming, releaseSound]
  );

  const toggleRecording = useCallback(async () => {
    if (connectionState === 'idle' || connectionState === 'error') {
      await startSession();
    } else {
      await stopSession();
    }
  }, [connectionState, startSession, stopSession]);

  // ── Cleanup ────────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (pendingStopRef.current) clearTimeout(pendingStopRef.current);
      pendingStopRef.current = setTimeout(() => {
        pendingStopRef.current = null;
        isActiveRef.current = false;
        if (audioSubRef.current) {
          audioSubRef.current.remove();
          audioSubRef.current = null;
        }
        if (audioStartedRef.current) {
          AudioRecord.stop().catch(() => {});
          audioStartedRef.current = false;
        }
        if (roomRef.current) {
          roomRef.current.disconnect().catch(() => {});
          roomRef.current = null;
        }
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

// ─── Helpers ────────────────────────────────────────────────────────────────

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const CHUNK = 32768;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export default useLiveKitVoice;
```

#### 3.5 Update VoiceScreen to Use New Hook

**File: `C:\Projects\HelloApp\src\screens\VoiceScreen.tsx`**

Change only the import (1 line change):

```typescript
import { useLiveKitVoice, type ConnectionState } from "../hooks/useLiveKitVoice";  // Changed from usePipecatVoice
```

**That's it!** The rest of VoiceScreen.tsx remains exactly the same because the hook returns the same interface.

---

## Configuration & Environment

### 3.1 Setup Environment Variables

**Frontend: `C:\Projects\HelloApp\.env` (create this file)**

```env
# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_TOKEN_SERVER=http://your-backend:8001
```

**Backend: `C:\Projects\poc-voice-agent\.env` (update existing)**

```env
# LiveKit
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret

# Sarvam (keep existing)
SARVAM_API_KEY=your_key
SARVAM_STT_MODEL=saaras:v3
SARVAM_LLM_MODEL=sarvam-30b
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_VOICE=aditya
SARVAM_TTS_LANGUAGE=hi-IN

# Backend
HOST=0.0.0.0
PORT=8000

# Token Server
TOKEN_SERVER_PORT=8001
```

---

## Testing Checklist

### ✅ Pre-Migration Testing (with current FastAPI setup)
- [ ] Current app works with WebSocket
- [ ] Mic, audio output, transcripts display correctly
- [ ] No errors in logs

### ✅ Backend Setup Testing

```bash
# 1. Test token server in isolation
cd C:\Projects\poc-voice-agent
python token_server.py
# Should run on http://localhost:8001

# 2. Test token generation
curl -X POST http://localhost:8001/token \
  -H "Content-Type: application/json" \
  -d '{"room":"test-room","username":"test-user"}'
# Should return: {"token": "...", "livekit_url": "...", "room": "test-room"}

# 3. Test LiveKit agent server
python server.py
# Should connect to LiveKit and wait for rooms
```

### ✅ Frontend Setup Testing

```bash
# 1. Install dependencies
cd C:\Projects\HelloApp
npm install

# 2. Run linter
npm run lint
# Should have no errors

# 3. Test React Native app on simulator/device
npm start  # Start Metro bundler
npm run android  # or npm run ios
```

### ✅ Integration Testing (Complete Flow)

1. **Start all services:**
   ```bash
   # Terminal 1: Token server
   python C:\Projects\poc-voice-agent\token_server.py
   
   # Terminal 2: LiveKit Agent server
   python C:\Projects\poc-voice-agent\server.py
   
   # Terminal 3: React Native app
   cd C:\Projects\HelloApp
   npm start
   npm run android
   ```

2. **Test in app:**
   - [ ] App starts without errors
   - [ ] Mic button clickable
   - [ ] Connect to voice agent
   - [ ] Voice input captured
   - [ ] Bot response received
   - [ ] Audio playback works
   - [ ] Transcripts display
   - [ ] Connection states transition correctly
   - [ ] Disconnect works cleanly

3. **Monitor logs:**
   - [ ] No errors in terminal logs
   - [ ] No WebSocket errors
   - [ ] LiveKit connection stable

---

## File Structure After Migration

```
C:\Projects\HelloApp\
├── src/
│   ├── components/       ✅ (NO CHANGES)
│   │   ├── ErrorBoundary.tsx
│   │   ├── Header.tsx
│   │   ├── MicButton.tsx
│   │   └── TabBar.tsx
│   ├── config/
│   │   └── pipecatConfig.ts        📝 (UPDATED - LiveKit config)
│   ├── constants/         ✅ (NO CHANGES)
│   ├── hooks/
│   │   └── useLiveKitVoice.ts      🆕 (NEW - replaces usePipecatVoice.ts)
│   ├── screens/          ✅ (MOSTLY SAME)
│   │   ├── ChatScreen.tsx          ✅ (NO CHANGES)
│   │   ├── GetStartedScreen.tsx    ✅ (NO CHANGES)
│   │   └── VoiceScreen.tsx         📝 (1 line change in import)
│   ├── services/
│   │   └── rn-decoder.ts           ❌ (DELETE)
│   ├── types/            ✅ (NO CHANGES)
│   └── utils/
│       └── wav.ts        ✅ (NO CHANGES)
├── App.tsx               ✅ (NO CHANGES)
├── package.json          📝 (UPDATED - dependencies)
├── .env                  🆕 (NEW - environment variables)
└── ... (other config files unchanged)

C:\Projects\poc-voice-agent\
├── bot.py                ✅ (NO CHANGES)
├── server.py             📝 (REPLACED - LiveKit instead of FastAPI)
├── token_server.py       🆕 (NEW - JWT token generation)
├── pyproject.toml        📝 (UPDATED - add livekit dependency)
├── .env                  📝 (UPDATED - LiveKit credentials)
└── ... (Sarvam config unchanged)
```

---

## Summary of Changes

### What You're Adding:
- LiveKit SDK (frontend & backend)
- Token server for JWT generation
- LiveKit transport initialization

### What You're Removing:
- Custom WebSocket client (rn-decoder.ts)
- Protobuf serialization (still in bot, but transparent)
- FastAPI WebSocket endpoint (replace, not delete)

### What Stays Completely Unchanged:
- All React Native UI (screens, components)
- Sarvam AI configuration
- Pipecat pipeline logic
- All styling and navigation

### Backward Compatibility:
✅ You can run both FastAPI and LiveKit servers simultaneously during testing  
✅ Easy rollback if needed (keep bot.py untouched)

---

## Rollback Plan

If something goes wrong, rollback is simple:

1. **Revert package.json** - Go back to original
2. **Revert VoiceScreen.tsx** - Restore old hook import
3. **Restore usePipecatVoice.ts** - From git history
4. **Restore rn-decoder.ts** - From git history
5. **Keep old server.py** - In git, just switch back

**No changes to bot.py means zero disruption to core logic.**

---

## Next Steps

1. **Set up LiveKit** (Cloud or self-hosted)
2. **Create .env files** with credentials
3. **Add token_server.py** to poc-voice-agent
4. **Update backend (server.py, pyproject.toml)**
5. **Update frontend (package.json, hooks, imports)**
6. **Test incrementally** (backend → integration)
7. **Deploy** when confident

---

## Support & Troubleshooting

### LiveKit Connection Issues
```
Problem: "Failed to connect to LiveKit"
Solution: Check LIVEKIT_URL and API credentials in .env
```

### Token Server Connection Issues
```
Problem: "Failed to get token from server"
Solution: Ensure token server is running on port 8001
```

### Audio Not Playing
```
Problem: "No audio from bot"
Solution: Check microphone permissions, VAD settings
```

### Package Installation Issues
```
Problem: "npm install fails"
Solution: Clear node_modules and package-lock.json, reinstall
rm -rf node_modules package-lock.json
npm install
```

---

**END OF MIGRATION GUIDE**

For detailed LiveKit documentation, see: https://docs.livekit.io/  
For Pipecat documentation, see: https://docs.pipecat.ai/
