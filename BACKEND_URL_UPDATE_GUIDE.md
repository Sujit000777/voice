# How to Update Backend URL When Ready

When your colleague provides the Pipecat backend URL, follow these steps:

## Step 1: Get the Backend URL

Your colleague will provide a URL that looks like one of these:

**Local Development:**
```
ws://localhost:8000
ws://127.0.0.1:8000
```

**Network (same WiFi):**
```
ws://192.168.x.x:8000
ws://10.0.x.x:8000
```

**Cloud/Remote:**
```
ws://yourdomain.com:8000
wss://yourdomain.com:8000  (secure WebSocket)
```

## Step 2: Update the Config File

Open `src/config/pipecatConfig.ts` and update the URL:

### For Android Emulator (localhost):
```typescript
export const PIPECAT_CONFIG = {
  BACKEND_URL: 'ws://10.0.2.2:8000',  // 10.0.2.2 is host's localhost on emulator
  // ... rest of config
};
```

### For Android Device on Same Network:
First, find your computer's IP:
```bash
# Windows
ipconfig

# Mac/Linux  
ifconfig
```

Look for IPv4 address (usually 192.168.x.x)

Then update config:
```typescript
export const PIPECAT_CONFIG = {
  BACKEND_URL: 'ws://192.168.1.100:8000',  // Replace with your IP
  // ... rest of config
};
```

### For Cloud/Remote Backend:
```typescript
export const PIPECAT_CONFIG = {
  BACKEND_URL: 'wss://yourdomain.com:8000',  // Use wss:// for secure
  // ... rest of config
};
```

## Step 3: Rebuild the App

```bash
# Stop the current app if running
# (Close the Android emulator or device)

# Rebuild the app
npm run android

# Or if you want to see detailed logs:
npm run android -- --verbose
```

## Step 4: Test Connection

1. **Open app on emulator/device**
2. **Grant microphone permission** when prompted
3. **Check the logs** for connection messages:
   - Should see: ✅ WebSocket connected to Pipecat
   - Status should change from "Connecting..." to "Connected"
4. **Tap mic button** to test voice features

## Common Backend URL Formats

### Pipecat Default
```typescript
BACKEND_URL: 'ws://10.0.2.2:8000/ws'
```

### With Path
```typescript
BACKEND_URL: 'ws://10.0.2.2:8000/voice/ws'
```

### Secure Connection (HTTPS)
```typescript
BACKEND_URL: 'wss://api.example.com:443/ws'
```

## Troubleshooting Connection Issues

### "WebSocket error" message

**Issue: localhost doesn't work**
- ❌ Don't use: `ws://localhost:8000`
- ✅ Use: `ws://10.0.2.2:8000` (for emulator)

**Issue: Network timeout**
- Check backend is running: `python server.py`
- Verify IP address correct: `ipconfig`
- Check firewall isn't blocking port 8000

**Issue: Connection refused**
- Backend not started
- Wrong IP address
- Wrong port number (should be 8000)

**Issue: Secure connection (wss://) fails**
- Backend needs SSL certificate
- Or use regular `ws://` for local testing

## Example: Complete Update Process

```bash
# 1. Your colleague sends URL
# "Run backend with: python server.py"
# "Backend URL is: ws://192.168.1.105:8000"

# 2. Update config file in editor
# src/config/pipecatConfig.ts
# BACKEND_URL: 'ws://192.168.1.105:8000'

# 3. Rebuild app
npm run android

# 4. Test on emulator
# Grant microphone permission
# Tap mic button
# Should see "Listening... Speak now"

# 5. Check server logs
# Terminal running server should show:
# "✅ Client connected"
# "📨 Received from client: XXX bytes"
```

## Quick Copy-Paste Templates

**For Emulator (local):**
```typescript
BACKEND_URL: 'ws://10.0.2.2:8000',
```

**For Device (replace IP):**
```typescript
BACKEND_URL: 'ws://[YOUR-IP-ADDRESS]:8000',
```

**For Cloud:**
```typescript
BACKEND_URL: 'wss://[DOMAIN]:8000',
```

## What Happens After Update

Your app will:
1. ✅ Connect to the real Pipecat backend
2. ✅ Send microphone audio when recording
3. ✅ Receive processed audio responses
4. ✅ Show connection status and state changes
5. ✅ Handle STT (speech-to-text) processing
6. ✅ Handle LLM (language model) responses
7. ✅ Handle TTS (text-to-speech) audio generation

---

## Need Help?

Check these files for reference:
- `PIPECAT_SETUP_GUIDE.md` - Setting up backend
- `src/hooks/usePipecatVoice.ts` - How connection works
- `src/config/pipecatConfig.ts` - All configuration options

**You're all set to integrate the real backend!** 🚀
