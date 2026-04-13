# Voice Assistant - Implementation Options for React Native

## ❌ Current Problem
The installed Pipecat libraries (`@pipecat-ai/client-js`, `@pipecat-ai/client-react`) are **WEB ONLY** and won't work in React Native because:
- They expect browser APIs (AudioContext, etc.)
- React Native doesn't have native access to browser APIs
- The libraries use web-specific audio handling

---

## ✅ Recommended Solutions

### **Option 1: Use REST API + Native Audio (RECOMMENDED)**
**Best for React Native**

Instead of using Pipecat's JS client, communicate via REST API and handle audio natively:

```typescript
// Flow:
1. User clicks mic
2. Record audio using native library (react-native-audio-recorder-player)
3. Send audio file to Pipecat backend via REST API / HTTP
4. Backend returns audio response
5. Play response using native audio library

// Advantages:
✅ Works perfectly in React Native
✅ Better native performance
✅ No browser API dependencies
✅ Simpler debugging
```

**Recommended Packages:**
- `react-native-audio-recorder-player` - Record and play audio
- `@react-native-picker/picker` - For any UI selections
- Standard React Native fetch API for HTTP calls

---

### **Option 2: Use WebSocket + Native Audio**
**Good if Pipecat backend supports WebSocket**

Keep WebSocket for streaming but handle audio natively:

```typescript
// Flow:
1. Connect to Pipecat WebSocket
2. Capture audio with native library
3. Stream audio chunks via WebSocket
4. Receive audio response chunks via WebSocket
5. Play audio chunks immediately as they arrive

// Advantages:
✅ Real-time bidirectional streaming
✅ Low latency
✅ Works in React Native
✅ Can use native libraries
```

**Recommended Packages:**
- `react-native-audio-recorder-player` - For audio I/O
- Built-in React Native WebSocket API

---

### **Option 3: Use Pipecat's Native Mobile SDK** (If Available)
**Future option if Pipecat releases native SDKs**

Contact Pipecat team to see if they offer:
- Native iOS SDK
- Native Android SDK
- React Native native module

---

## 🔄 Migration Path

### Current Setup (Won't Work):
```
App ❌ → @pipecat-ai/client-js ❌ → Browser APIs ❌ (Not in RN)
```

### Correct Setup (Option 1 - REST API):
```
App ✅ 
  ├── MicButton click
  ├── Record audio (react-native-audio-recorder-player) ✅
  ├── Send to backend via REST API ✅
  ├── Receive audio response ✅
  └── Play audio (react-native-audio-recorder-player) ✅
```

### Correct Setup (Option 2 - WebSocket):
```
App ✅
  ├── WebSocket connection ✅
  ├── Record audio (native library) ✅
  ├── Stream chunks via WebSocket ✅
  ├── Receive audio chunks ✅
  └── Play audio chunks immediately ✅
```

---

## 📝 What Needs to Change

**Remove these (web-only):**
```json
{
  "@pipecat-ai/client-react": "^1.2.1",  ❌ Web React only
  "@pipecat-ai/voice-ui-kit": "^0.8.2"   ❌ Web UI components
}
```

**Keep these (core Pipecat):**
```json
{
  "@pipecat-ai/client-js": "^1.7.0"     ✅ (May work with polyfills)
}
```

**Add these (for React Native):**
```json
{
  "react-native-audio-recorder-player": "^3.6.8"  ✅ Native audio
}
```

---

## 🎯 Recommended: Option 1 (REST API Approach)

This is the **cleanest and most compatible** approach for React Native:

### Backend Expectations:
Your Pipecat backend should expose:
```
POST /api/voice/process
Content-Type: audio/wav (or audio/pcm)
Body: <audio file binary data>

Response:
{
  "status": "success",
  "audio": {
    "data": "<base64 encoded audio>",
    "format": "audio/wav"
  },
  "transcript": "what the user said",
  "response": "what the assistant said"
}
```

### Frontend Implementation:
```typescript
// 1. Record audio
const audioUri = await recordAudio();

// 2. Read as FormData
const formData = new FormData();
formData.append('audio', {
  uri: audioUri,
  type: 'audio/wav',
  name: 'voice.wav',
});

// 3. Send to backend
const response = await fetch('https://your-backend.com/api/voice/process', {
  method: 'POST',
  body: formData,
});

// 4. Get response and play
const data = await response.json();
const audioBase64 = data.audio.data;
await playAudioFromBase64(audioBase64);
```

---

## ⚠️ Current Status

**Your app framework is set up for web, NOT React Native.**

To make it work in React Native, you need to:

1. ✅ Keep your hook structure (it's good)
2. ❌ Remove web-only Pipecat libraries
3. ✅ Add native audio library (`react-native-audio-recorder-player`)
4. ✅ Update implementation to use native audio APIs
5. ✅ Use REST API or raw WebSocket (not Pipecat's JS client)

---

## 📋 Action Items

Choose your approach:

### If choosing **Option 1 (REST API)**:
- [ ] Ask backend team for REST API endpoint format
- [ ] Install `react-native-audio-recorder-player`
- [ ] Update hook to use FormData and fetch
- [ ] Implement audio file reading
- [ ] Test with actual backend

### If choosing **Option 2 (WebSocket)**:
- [ ] Confirm backend supports WebSocket binary frames
- [ ] Install `react-native-audio-recorder-player`
- [ ] Keep WebSocket in hook as-is
- [ ] Implement native audio recording/playback
- [ ] Test with actual backend

---

**Recommendation**: Go with **Option 1 (REST API)** - it's simpler, more reliable, and doesn't require binary WebSocket handling.
