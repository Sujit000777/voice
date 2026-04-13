// Pipecat backend configuration
export const PIPECAT_CONFIG = {
  // Base HTTP URL — used for health checks and other REST calls.
  // On an Android emulator, 10.0.2.2 maps to the host machine's localhost.
  // For a physical device, replace with your LAN IP (e.g. http://192.168.1.42:8000).
  BACKEND_URL: 'http://10.0.2.2:8000',

  // WebSocket endpoint for the Pipecat voice agent (RTVI + Protobuf protocol).
  WS_URL: 'ws://10.0.2.2:8000/ws',

  // Microphone audio sent to the server
  AUDIO: {
    SAMPLE_RATE: 16000,   // Hz — required by Sarvam STT
    CHANNELS: 1,          // mono
    BIT_DEPTH: 16,        // PCM16
    FRAME_SIZE: 640,      // bytes = 20 ms @ 16 kHz × 2 bytes/sample
  },

  // WebSocket connection timeout (ms)
  CONNECTION_TIMEOUT: 10000,
};

export default PIPECAT_CONFIG;
