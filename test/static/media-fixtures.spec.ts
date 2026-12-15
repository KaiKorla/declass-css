import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { synthesizeTone } from '../../tools/synthesize-tone.mts';
import { repository } from '../helpers/shell.js';

test('the local audio fixture reproduces its recorded synthesis', () => {
  expect(readFileSync(join(repository, 'examples/media/tone.wav'))).toEqual(synthesizeTone());
});

test('the synthesized WAV retains native PCM metadata, duration and a quiet nonempty signal', () => {
  const wav = readFileSync(join(repository, 'examples/media/tone.wav'));
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
  expect(wav.readUInt32LE(4)).toBe(wav.length - 8);
  expect(wav.toString('ascii', 8, 16)).toBe('WAVEfmt ');
  expect(wav.readUInt32LE(16)).toBe(16);
  expect(wav.readUInt16LE(20)).toBe(1); // PCM.
  expect(wav.readUInt16LE(22)).toBe(1); // Mono.
  const rate = wav.readUInt32LE(24);
  const alignment = wav.readUInt16LE(32);
  expect(rate).toBe(8000);
  expect(wav.readUInt16LE(34)).toBe(16);
  expect(alignment).toBe(2);
  expect(wav.readUInt32LE(28)).toBe(rate * alignment);
  expect(wav.toString('ascii', 36, 40)).toBe('data');
  const size = wav.readUInt32LE(40);
  expect(size).toBe(wav.length - 44);
  expect(size / alignment / rate).toBe(.25);
  const samples = Array.from({ length: size / alignment }, (_, index) => wav.readInt16LE(44 + index * alignment));
  expect(samples[0]).toBe(0);
  expect(samples.at(-1)).toBe(0);
  expect(Math.max(...samples)).toBeGreaterThan(0);
  expect(Math.min(...samples)).toBeLessThan(0);
  expect(Math.max(...samples.map(Math.abs))).toBeLessThan(4096);
  // Away from the fades, 40 samples at 8 kHz form a repeating 200 Hz waveform.
  expect(samples.slice(120, 160)).toEqual(samples.slice(160, 200));
  expect(samples.slice(120, 140)).not.toEqual(samples.slice(140, 160));
});
