# Quick Start: Run Pipecat Backend Locally

## Prerequisites
- Python 3.9+ installed
- Your React Native app running on Android emulator

## Step-by-Step Instructions

### 1. Create Backend Project Directory
```bash
# Create a new folder (NOT in HelloApp)
mkdir pipecat-backend
cd pipecat-backend
```

### 2. Create Python Virtual Environment
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# For Mac/Linux:
python3 -m venv venv
source venv/bin/activate
```

You should see `(venv)` in your terminal prompt when activated.

### 3. Install Dependencies
```bash
pip install fastapi uvicorn
```

### 4. Create Backend Server File
Create a file named `server.py` in the pipecat-backend folder:

```python
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# Allow CORS for all origins (development only)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("✅ Client connected")
    
    try:
        while True:
            # Receive audio data from client
            data = await websocket.receive_bytes()
            logger.info(f"📨 Received {len(data)} bytes from client")
            
            # Echo the audio back for testing
            # (Replace with actual Pipecat processing later)
            await websocket.send_bytes(data[:1000])
            logger.info("📤 Sent response back to client")
            
    except WebSocketDisconnect:
        logger.info("❌ Client disconnected")
    except Exception as e:
        logger.error(f"Error: {e}")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    print("\n🚀 Starting Pipecat Backend Server...")
    print("📍 WebSocket: ws://localhost:8000/ws")
    print("📍 For Android emulator: ws://10.0.2.2:8000/ws")
    print("\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

### 5. Run the Backend Server
```bash
python server.py
```

You should see:
```
🚀 Starting Pipecat Backend Server...
📍 WebSocket: ws://localhost:8000/ws
📍 For Android emulator: ws://10.0.2.2:8000/ws

INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

### 6. Update React Native App Config

Open `src/config/pipecatConfig.ts` and set:

```typescript
// For Android emulator (when running locally)
BACKEND_URL: 'ws://10.0.2.2:8000/ws',
```

### 7. Rebuild React Native App

In a **new terminal** (keep backend running):
```bash
cd C:\Projects\HelloApp
npm run android
```

### 8. Test the Connection

1. Grant microphone permission when prompted
2. Tap the mic button
3. Check backend terminal - should show:
```
✅ Client connected
📨 Received XXX bytes from client
📤 Sent response back to client
```

---

## Troubleshooting

### Backend won't start
```bash
# Check Python version
python --version  # Should be 3.9+

# Check if port 8000 is already in use
netstat -ano | findstr :8000  # Windows
lsof -i :8000  # Mac/Linux
```

### App shows "WebSocket error"
- Make sure backend is running
- Verify URL is: `ws://10.0.2.2:8000/ws`
- Check both `/ws` is included in URL

### No connection from app
- Check backend terminal for connection logs
- Verify firewall isn't blocking port 8000
- Make sure emulator is running

---

## Next: Add Real Pipecat Processing

Once this basic server works, add actual Pipecat features:

```bash
pip install pipecat-ai openai
```

Then replace the echo logic with:
1. Speech-to-Text (Whisper API)
2. Language Model processing (ChatGPT)
3. Text-to-Speech (TTS service)

See `PIPECAT_SETUP_GUIDE.md` for full examples.

---

## Keep It Running

Leave the backend terminal open while you develop. Your app will connect to it automatically whenever you tap the mic.

**Happy coding!** 🎉
