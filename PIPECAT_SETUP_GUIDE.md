# Pipecat Backend Setup Guide

## Overview
Pipecat is an open-source framework for building voice AI services. This guide will help you set up a basic Pipecat backend to work with your React Native app.

## Prerequisites
- Python 3.9+
- pip (Python package manager)
- Virtual environment (recommended)

## Installation Steps

### 1. Create a Python Virtual Environment
```bash
# Navigate to a project directory (not in HelloApp)
mkdir pipecat-backend
cd pipecat-backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate
```

### 2. Install Pipecat
```bash
pip install pipecat-ai
```

### 3. Install Additional Dependencies
```bash
pip install python-dotenv
pip install aiohttp
```

## Basic Pipecat Backend Server

Create `server.py`:

```python
import asyncio
import logging
from fastapi import FastAPI, WebSocketException
from fastapi.websockets import WebSocket
from pipecat.frames.frames import AudioRawFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.services.stable_audio import StableAudioService
from pipecat.vad.silero import SileroVADAnalyzer
from pipecat.audio.vad_analyzer import VADAnalyzer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    try:
        await websocket.accept()
        logger.info("Client connected")
        
        # Send connection confirmation
        await websocket.send_text("Connected to Pipecat")
        
        while True:
            # Receive audio data from client
            try:
                data = await websocket.receive_bytes()
                logger.info(f"Received {len(data)} bytes from client")
                
                # TODO: Process audio with Pipecat
                # 1. Send to speech-to-text (STT)
                # 2. Send transcript to LLM
                # 3. Generate response with text-to-speech (TTS)
                # 4. Send audio back to client
                
                # For now, send echo response
                logger.info("Sending response back to client")
                await websocket.send_bytes(data[:1000])  # Echo first 1000 bytes
                
            except Exception as e:
                logger.error(f"Error processing message: {e}")
                break
                
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        raise WebSocketException(code=1000, reason=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

## Run the Backend

```bash
python server.py
```

You should see:
```
INFO:     Application startup complete
```

## Update React Native App Config

Update `src/config/pipecatConfig.ts`:

```typescript
// For local development on emulator:
BACKEND_URL: 'ws://10.0.2.2:8000/ws',

// For physical device on same network:
BACKEND_URL: 'ws://[YOUR-COMPUTER-IP]:8000/ws',
```

## Production Pipecat Setup

For a more complete Pipecat backend with AI:

### Install Additional Services
```bash
pip install openai  # For GPT models
pip install pipecat-ai[extra]  # Full Pipecat features
```

### Example with OpenAI Integration

Create `server_with_ai.py`:

```python
import asyncio
from fastapi import FastAPI, WebSocketException
from fastapi.websockets import WebSocket
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("Client connected")
    
    try:
        while True:
            # Receive audio from client
            data = await websocket.receive_bytes()
            logger.info(f"Received audio chunk: {len(data)} bytes")
            
            # TODO: Implement these steps:
            # 1. Convert audio bytes to WAV format
            # 2. Send to OpenAI Whisper for transcription
            # 3. Send transcript to ChatGPT for response
            # 4. Convert response to audio with text-to-speech
            # 5. Send audio back to client
            
            # For now, echo the audio back
            await websocket.send_bytes(data)
            logger.info("Sent response back to client")
            
    except Exception as e:
        logger.error(f"Error: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

## Environment Variables (.env)

Create `.env` file in pipecat-backend directory:

```
OPENAI_API_KEY=your_openai_api_key_here
PIPECAT_LOG_LEVEL=INFO
```

## Pipecat Documentation

For detailed information, visit:
- **Official Docs**: https://docs.pipecat.ai
- **GitHub**: https://github.com/pipecat-ai/pipecat
- **Examples**: https://github.com/pipecat-ai/pipecat/tree/main/examples

## Testing Backend

You can test with:
1. Your React Native app (via mock server first)
2. WebSocket client libraries
3. curl/websocket tools

## Common Issues

### Connection Refused
- Ensure backend server is running
- Check port 8000 is not blocked
- Verify correct IP address in app config

### Timeout
- Backend processing taking too long
- Increase `CONNECTION_TIMEOUT` in app config
- Check backend logs for errors

### Audio Quality
- Verify sample rate (16kHz recommended)
- Check audio format (PCM16 or WAV)
- Monitor bandwidth for streaming

## Next Steps

1. **Start simple** - Use echo/mock responses first
2. **Add STT** - Integrate speech-to-text service
3. **Add LLM** - Add ChatGPT or similar
4. **Add TTS** - Generate audio responses
5. **Optimize** - Add caching, streaming, etc.

---

**Ready to connect your React Native app to Pipecat!**
