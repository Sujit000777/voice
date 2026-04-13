/**
 * Mock Pipecat WebSocket Server for Testing
 * 
 * Run this with: node mock-websocket-server.js
 * Then update src/config/pipecatConfig.ts to use:
 * BACKEND_URL: 'ws://your-computer-ip:8000'
 * 
 * For local testing on Android emulator, use: ws://10.0.2.2:8000
 */

const WebSocket = require('ws');
const http = require('http');

const server = http.createServer();
const wss = new WebSocket.Server({ server });

console.log('🚀 Mock Pipecat WebSocket Server starting...');

wss.on('connection', (ws) => {
  console.log('✅ Client connected');
  
  // Send initial connection message
  ws.send(JSON.stringify({
    type: 'connected',
    message: 'Connected to mock Pipecat server'
  }));

  ws.on('message', (message) => {
    console.log('📨 Received from client:', message.length, 'bytes');
    
    // Try to parse if it's text
    try {
      const data = JSON.parse(message);
      console.log('  Parsed JSON:', data.type || 'unknown message');
    } catch (e) {
      console.log('  Binary audio data received');
    }

    // Send a response after 1 second to simulate processing
    setTimeout(() => {
      // Send audio response (mock audio data)
      const mockAudioData = Buffer.from([
        0xFF, 0xFB, 0x10, 0x00, // MP3 header start
        ...Array(1000).fill(0) // Mock audio payload
      ]);
      
      ws.send(mockAudioData);
      console.log('📤 Sent mock audio response');
    }, 1000);
  });

  ws.on('close', () => {
    console.log('❌ Client disconnected');
  });

  ws.on('error', (error) => {
    console.error('⚠️  WebSocket error:', error.message);
  });
});

const PORT = process.env.PORT || 8000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Mock server running on ws://localhost:${PORT}`);
  console.log(`   For Android emulator, use: ws://10.0.2.2:${PORT}`);
  console.log(`   For Android device, use: ws://[your-computer-ip]:${PORT}`);
  console.log('\n   To find your IP, run: ipconfig (Windows) or ifconfig (Mac/Linux)\n');
});
