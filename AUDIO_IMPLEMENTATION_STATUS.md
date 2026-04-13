# Audio Implementation Status & How to Add Real Audio

## Current Status (What Works vs What Doesn't)

### ✅ What's Working Now:
1. WebSocket connection to backend
2. Microphone permissions
3. UI state changes (Listening, Processing, Speaking, etc.)
4. Mock audio response simulation
5. Button interactions

### ❌ What's NOT Implemented Yet:
1. **Real audio recording** - Mic button doesn't actually record
2. **Sending audio to backend** - No actual audio being transmitted
3. **Receiving audio playback** - Mock responses only
4. **Real-time processing** - Simulated delays

---

## What You Need to Add

### Step 1: Install Audio Recording Library

```bash
cd C:\Projects\HelloApp
npm install react-native-audio-record
```

### Step 2: Update `src/hooks/usePipecatVoice.ts`

Replace the `toggleRecording` function with:

```typescript
import AudioRecord from 'react-native-audio-record';
import RNFS from 'react-native-fs';

// Configure audio recording
AudioRecord.init({
  sampleRate: PIPECAT_CONFIG.AUDIO.SAMPLE_RATE,  // 16000
  channels: PIPECAT_CONFIG.AUDIO.CHANNELS,        // 1
  bitsPerSample: 16,
  audioSource: 6, // MIC
  wavFile: 'audio.wav'
});

// In toggleRecording function:
const toggleRecording = useCallback(async () => {
  try {
    if (!isRecording) {
      // START RECORDING
      setIsRecording(true);
      setConnectionState('listening');
      console.log('🎙️ Recording started');

      try {
        // Start recording to file
        AudioRecord.start();
        console.log('✅ Audio recording to file');
      } catch (err) {
        setIsRecording(false);
        setError('Failed to start recording');
        console.warn('❌ Error:', err);
      }
    } else {
      // STOP RECORDING
      setIsRecording(false);
      setConnectionState('processing');
      console.log('⏹️ Recording stopped');

      try {
        // Stop recording and get file path
        const audioFile = await AudioRecord.stop();
        console.log('✅ Recording saved:', audioFile);

        // Read audio file
        const audioData = await RNFS.readFile(audioFile, 'base64');
        const audioBytes = Buffer.from(audioData, 'base64');

        // Send to backend in chunks
        const chunkSize = PIPECAT_CONFIG.AUDIO.CHUNK_SIZE;
        for (let i = 0; i < audioBytes.length; i += chunkSize) {
          const chunk = audioBytes.slice(i, i + chunkSize);
          sendAudioChunk(new Uint8Array(chunk));
          
          // Small delay between chunks for real-time processing
          await new Promise(resolve => setTimeout(resolve, 10));
        }

        console.log('✅ Audio sent to backend');
        setConnectionState('listening');
      } catch (err) {
        setError('Failed to process recording');
        console.warn('❌ Error:', err);
        setConnectionState('listening');
      }
    }
  } catch (err) {
    setError('Failed to toggle recording');
    console.warn('❌ Error:', err);
    setIsRecording(false);
  }
}, [isRecording]);
```

### Step 3: Update Backend to Process Audio

Replace the echo logic in `server.py` with actual processing:

```python
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import asyncio

logger = logging.getLogger(__name__)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("✅ Client connected")
    
    audio_buffer = bytearray()
    
    try:
        while True:
            # Receive audio chunks
            data = await websocket.receive_bytes()
            logger.info(f"📨 Received {len(data)} bytes")
            
            audio_buffer.extend(data)
            
            # Process when we have enough audio for STT
            if len(audio_buffer) > 16000:  # 1 second at 16kHz
                # TODO: Add speech-to-text processing here
                # TODO: Send to LLM
                # TODO: Convert response to speech
                
                # For now, echo back the audio
                response_audio = bytes(audio_buffer[:1000])
                await websocket.send_bytes(response_audio)
                logger.info("📤 Sent response")
                
                audio_buffer.clear()
                
    except WebSocketDisconnect:
        logger.info("❌ Client disconnected")
    except Exception as e:
        logger.error(f"Error: {e}")
```

### Step 4: Add Audio Playback

Update `playAudioResponse` function:

```typescript
const playAudioResponse = useCallback(async (audioData: ArrayBuffer) => {
  try {
    setConnectionState('speaking');
    console.log('🔊 Playing audio response...');

    try {
      // Convert audio to base64
      const audioBase64 = Buffer.from(audioData).toString('base64');
      
      // Save to temporary file
      const tempPath = `${DocumentDir}/response_audio.wav`;
      await RNFS.writeFile(tempPath, audioBase64, 'base64');
      
      // Create Sound instance and play
      const sound = new Sound(tempPath, '', (error) => {
        if (error) {
          console.warn('❌ Failed to load sound:', error);
          setConnectionState('listening');
          return;
        }
        
        // Play the audio
        sound.play((success) => {
          if (success) {
            console.log('✅ Audio playback complete');
          } else {
            console.warn('⚠️ Playback failed');
          }
          setConnectionState('listening');
        });
      });
      
      soundRef.current = sound;
    } catch (err) {
      console.warn('❌ Error playing audio:', err);
      setConnectionState('listening');
    }
  } catch (err) {
    console.warn('❌ Error:', err);
    setConnectionState('listening');
  }
}, []);
```

---

## Testing the Full Flow

### Terminal 1: Start Backend
```bash
cd pipecat-backend
python server.py
```

### Terminal 2: Start App
```bash
cd C:\Projects\HelloApp
npm run android
```

### In Android Emulator:
1. Grant microphone permission
2. Tap mic button (status: "Listening... Speak now")
3. **Speak** (your voice is being recorded)
4. Tap mic button again to stop
5. **Status changes to "Processing"**
6. Backend receives and processes audio
7. **Audio response plays back**
8. Status returns to "Listening"

---

## Current vs Real Implementation

### Current (Simulated):
```
User clicks mic
↓ (simulated)
"Listening..." (no actual audio)
↓ (simulated)
Mock response received
↓ (simulated)
Status back to "Listening"
```

### Real (What You Need):
```
User clicks mic
↓ (real)
Microphone recording starts
↓ (real)
"Listening... Speak now"
↓ (real)
User speaks, audio recorded
↓ (real)
Audio sent to backend in real-time chunks
↓ (real)
Backend processes with STT/LLM/TTS
↓ (real)
Response audio received
↓ (real)
Audio played back
↓ (real)
Status returns to "Listening"
```

---

## Implementation Timeline

1. **Phase 1 (Current)**: ✅ Complete - WebSocket & state management
2. **Phase 2 (Next)**: Add real audio recording
3. **Phase 3**: Add audio sending to backend
4. **Phase 4**: Add audio playback from response
5. **Phase 5**: Add STT/LLM/TTS processing in backend

---

## Libraries Needed

```bash
npm install react-native-audio-record react-native-fs
npm install react-native-sound  # Already installed
```

---

## Security Note

Currently, the mock server echoes back whatever is sent. For production:
1. Validate audio format
2. Check audio size limits
3. Implement rate limiting
4. Add authentication
5. Encrypt sensitive data

---

**Ready to implement real audio?** Follow the steps above and you'll have a fully functional voice AI app! 🎤🔊
