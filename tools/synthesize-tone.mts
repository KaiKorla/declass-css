// Original R08.1 fixture synthesis using only Node's standard library; no sampled audio.
import { writeFileSync } from 'node:fs';
import { basename } from 'node:path';

export function synthesizeTone(): Buffer {
  const sampleRate = 8000;
  const frames = sampleRate / 4;
  const pcmBytes = frames * 2;
  const wav = Buffer.alloc(44 + pcmBytes);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + pcmBytes, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // Uncompressed PCM.
  wav.writeUInt16LE(1, 22); // Mono.
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(pcmBytes, 40);
  for (let frame = 0; frame < frames; frame++) {
    // A 40-sample triangle gives 200 Hz; integer arithmetic avoids libm variation.
    const phase = frame % 40;
    const triangle = phase < 10 ? phase : phase < 30 ? 20 - phase : phase - 40;
    const fade = Math.min(frame, frames - 1 - frame, 80);
    wav.writeInt16LE(Math.trunc(triangle * 180 * fade / 80), 44 + frame * 2);
  }
  return wav;
}

if (basename(process.argv[1] ?? '') === 'synthesize-tone.mts') {
  writeFileSync('examples/media/tone.wav', synthesizeTone());
}
