/**
 * Minimal ambient types for react-native-audio-record.
 * The library ships without TypeScript declarations.
 */
declare module 'react-native-audio-record' {
  interface AudioRecordOptions {
    sampleRate: number;
    channels: number;
    bitsPerSample: 8 | 16;
    audioSource?: number;
    wavFile?: string;
    frameSize?: number;
  }

  interface AudioRecordSubscription {
    remove(): void;
  }

  function init(options: AudioRecordOptions): void;
  function start(): void;
  function stop(): Promise<string>;
  function on(event: 'data', callback: (data: string) => void): AudioRecordSubscription;
}
