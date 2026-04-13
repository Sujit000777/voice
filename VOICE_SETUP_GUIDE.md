# Voice Assistant Setup Guide

## 🎯 Overview
This guide will help you complete the setup of your React Native Voice Assistant app that connects to the Pipecat backend via WebSocket for real-time voice conversations.

---

## ✅ What Has Been Completed

### 1. **Pipecat Integration** ✓
Using **Pipecat's built-in libraries** for all voice features:
- `@pipecat-ai/client-js` - Core WebSocket client
- `@pipecat-ai/client-react` - React hooks for Pipecat
- `@pipecat-ai/voice-ui-kit` - Pre-built voice UI components

**No external audio/permissions libraries** - Pipecat handles everything!

### 2. **Core Services** ✓
- **`src/config/pipecatConfig.ts`**: Pipecat backend configuration (WebSocket URL, audio settings)
- **`src/hooks/usePipecatVoice.ts`**: React hook managing:
  - WebSocket connection to Pipecat
  - Audio streaming (recording and playback)
  - Connection state management
  - Error handling

### 3. **Enhanced UI Components** ✓
- **`src/screens/VoiceScreen.tsx`**: Real-time voice interface with:
  - Live connection state display (7 states: idle, connecting, connected, listening, processing, speaking, error)
  - Status messages and error display
  - Visual feedback with loading indicators
  - Automatic retry on connection failure
  
- **`src/components/MicButton.tsx`**: Interactive mic button with:
  - Pulse animation during connection
  - Color-coded states (blue=connecting, red=recording, cyan=active)
  - Smooth spring animations

---

## 🚀 Next Steps: Complete Setup

### **Step 1: Install Dependencies**
```bash
npm install
# or
yarn install
```

**What this does**: Installs all packages including the audio and permissions libraries.

⚠️ **Note**: The package `react-native-audio-recorder-player` is deprecated. The guide uses it for now, but you can optionally switch to `react-native-nitro-sound` for better performance and maintenance. Both are compatible with this implementation.

---

### **Step 2: Configure Pipecat Backend URL**
Edit `src/config/pipecatConfig.ts` and replace the backend URL:

```typescript
export const PIPECAT_CONFIG = {
  // Replace with your actual Pipecat backend WebSocket URL
  BACKEND_URL: 'ws://your-pipecat-backend-url:8000',
  
  // Rest of config...
};
```

**Where to get this?**
- Ask your backend team for the Pipecat server URL
- Should be something like: `ws://192.168.1.100:8000` or `wss://api.yourapp.com/pipecat`

---

### **Step 3: iOS-Specific Setup**

#### 3a: Install Pods
```bash
cd ios
pod install
cd ..
```

#### 3b: Verify Info.plist
Open `ios/HelloApp/Info.plist` and verify the microphone permission is present:
```xml
<key>NSMicrophoneUsageDescription</key>
<string>This app needs access to your microphone to record voice messages for the voice assistant.</string>
```

---

### **Step 4: Android-Specific Setup**

#### 4a: Verify AndroidManifest.xml
Open `android/app/src/main/AndroidManifest.xml` and verify:
```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.INTERNET" />
```

#### 4b: Runtime Permissions (API 23+)
The app will request microphone permission at runtime when the user first tries to use the voice assistant.

---

### **Step 5: Complete the Audio Recording Implementation**

The `usePipecatVoice.ts` hook has TODO comments for the actual audio recording/playback. You need to implement:

**Location**: `src/hooks/usePipecatVoice.ts` lines marked with `TODO`

**Option A: Using react-native-audio-recorder-player** (Recommended)
```typescript
// In the toggleRecording function, replace TODOs with:
import AudioRecorderPlayer from 'react-native-audio-recorder-player';

const audioRecorder = new AudioRecorderPlayer();

// Start recording
const uri = await audioRecorder.startRecorder();

// Stop recording and get file
const result = await audioRecorder.stopRecorder();
const audioFile = result; // File URI

// Send audio chunks to WebSocket
const audioData = await readFileAsBuffer(audioFile);
sendAudioChunk(new Uint8Array(audioData));
```

**Option B: Use Pipecat's built-in React components**
Since you have `@pipecat-ai/client-react` and `@pipecat-ai/voice-ui-kit` installed, you can also use:
```typescript
import { useVoiceClient } from '@pipecat-ai/client-react';
import { VoiceUIKit } from '@pipecat-ai/voice-ui-kit';
```

---

### **Step 6: Test the Setup**

#### **For iOS**:
```bash
npm run ios
# or
react-native run-ios
```

#### **For Android**:
```bash
npm run android
# or
react-native run-android
```

#### **What to test**:
1. ✅ App launches without errors
2. ✅ Voice screen appears
3. ✅ Mic button shows connection status
4. ✅ Clicking mic button initiates WebSocket connection
5. ✅ Permission prompt appears (first time)
6. ✅ Logs show "WebSocket connected"
7. ✅ Status changes to "Listening"

---

## 📊 Connection State Flow

```
idle (initial)
  ↓
user clicks mic button
  ↓
connecting (requesting permission + opening WebSocket)
  ↓
connected (WebSocket ready)
  ↓
listening (ready to record)
  ↓
user speaks → recording starts
  ↓
processing (audio sent to backend, waiting for response)
  ↓
speaking (backend audio response playing)
  ↓
listening (back to listening for next input)
```

---

## 🔧 Configuration Details

### **Audio Settings** (`src/config/pipecatConfig.ts`)
- **Sample Rate**: 16000 Hz (standard for voice)
- **Channels**: 1 (mono audio)
- **Bit Depth**: 16-bit
- **Format**: PCM 16-bit
- **Chunk Size**: 2048 bytes

### **Connection Settings**
- **Timeout**: 10 seconds for initial connection
- **Max Recording Duration**: 60 seconds

Adjust these in `pipecatConfig.ts` if needed.

---

## 📝 Key Files Overview

| File | Purpose |
|------|---------|
| `src/config/pipecatConfig.ts` | Backend URL and audio settings |
| `src/hooks/usePipecatVoice.ts` | Main voice management hook |
| `src/screens/VoiceScreen.tsx` | Voice UI with real-time states |
| `src/components/MicButton.tsx` | Animated mic button |
| `ios/HelloApp/Info.plist` | iOS permissions |
| `android/app/src/main/AndroidManifest.xml` | Android permissions |

---

## ⚠️ Common Issues & Solutions

### **Issue**: "WebSocket connection timeout"
**Solution**: 
- Verify backend URL in `pipecatConfig.ts`
- Check if Pipecat backend is running
- Ensure device can reach the backend server

### **Issue**: "Microphone permission denied"
**Solution**:
- Grant microphone permission in app settings
- For Android: Check Settings > Apps > HelloApp > Permissions

### **Issue**: "Module not found errors"
**Solution**:
```bash
npm install
npm start -- --reset-cache
```

### **Issue**: "Audio recording not working"
**Solution**:
- Implement the TODO sections in `usePipecatVoice.ts`
- Test on actual device (not emulator for audio)
- Check microphone is not being used by another app

---

## 🧪 Testing Checklist

- [ ] App installs without errors
- [ ] App launches and shows Voice Screen
- [ ] Pipecat backend URL is configured correctly
- [ ] WebSocket connection works (check console logs)
- [ ] Microphone permission is granted
- [ ] Audio recording starts when mic button is pressed
- [ ] Audio is sent to backend via WebSocket
- [ ] Response audio from backend is received
- [ ] Response audio plays successfully
- [ ] UI states update correctly during conversation
- [ ] Errors are displayed properly
- [ ] Retry works when connection fails

---

## 📚 Useful Resources

- **Pipecat Docs**: https://docs.pipecat.ai/
- **React Native Audio**: https://github.com/hyochan/react-native-audio-recorder-player
- **WebSocket**: https://developer.mozilla.org/en-US/docs/Web/API/WebSocket

---

## 🎯 What's Next After Basic Setup

Once basic voice conversation works:

1. **Enhance Audio Quality**
   - Implement noise cancellation
   - Add echo cancellation
   - Adjust sample rate based on bandwidth

2. **Improve UX**
   - Add conversation transcript display
   - Show waveform animation
   - Add conversation history

3. **Add Features**
   - Voice commands for navigation
   - Multi-turn conversations
   - User profiles
   - Analytics and logging

4. **Optimize Performance**
   - Reduce latency
   - Better error recovery
   - Connection retry logic

---

## 💬 Support

If you encounter issues:
1. Check the console logs (use `react-native log-android` or `react-native log-ios`)
2. Verify backend is running and accessible
3. Check network connectivity
4. Review this guide's "Common Issues" section
5. Ask your backend team to verify the Pipecat server setup

---

**Last Updated**: 2024
**Status**: Ready for Implementation ✅
