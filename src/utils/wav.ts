/**
 * Builds a PCM16 WAV file (44-byte header + raw PCM data) from a Uint8Array.
 * react-native-sound requires a real audio file, not raw PCM, so we wrap
 * the bot's PCM16 bytes with the standard RIFF/WAVE header before writing
 * to a temp path.
 */
export function pcm16ToWav(
  pcm: Uint8Array,
  sampleRate: number,
  numChannels = 1,
): Uint8Array {
  const byteRate = sampleRate * numChannels * 2; // 16-bit = 2 bytes/sample
  const blockAlign = numChannels * 2;
  const dataSize = pcm.length;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF chunk
  setStr(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  setStr(view, 8, 'WAVE');

  // fmt sub-chunk
  setStr(view, 12, 'fmt ');
  view.setUint32(16, 16, true);         // sub-chunk size (PCM = 16)
  view.setUint16(20, 1, true);          // AudioFormat: PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);         // BitsPerSample

  // data sub-chunk
  setStr(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // PCM payload
  new Uint8Array(buffer, 44).set(pcm);

  return new Uint8Array(buffer);
}

function setStr(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
