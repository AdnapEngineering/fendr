import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let running: { src: string; finish: () => void; fail: () => void }[];
let preload: typeof import('./preload').preload;
let isPreloading: typeof import('./preload').isPreloading;

beforeEach(async () => {
  running = [];
  vi.resetModules();
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode() {
        return new Promise<void>((resolve, reject) => {
          const entry = {
            src: this.src,
            finish: () => end(resolve),
            fail: () => end(() => reject(new Error('failed'))),
          };
          const end = (settle: () => void) => {
            running = running.filter(other => other !== entry);
            settle();
          };
          running.push(entry);
        });
      }
    }
  );
  ({ preload, isPreloading } = await import('./preload'));
});
afterEach(() => vi.unstubAllGlobals());

const settle = () => new Promise(resolve => setTimeout(resolve));
const urls = () => running.map(image => image.src);

it('fetches two at a time, in order', async () => {
  preload(['a', 'b', 'c']);
  expect(urls()).toEqual(['a', 'b']);
  running[0]!.finish();
  await settle();
  expect(urls()).toEqual(['b', 'c']);
});

it('keeps to the limit when asked again and again', () => {
  for (const next of ['a', 'b', 'c', 'd', 'e']) preload([next, `${next}2`]);
  expect(running).toHaveLength(2);
});

it('knows whether any are on their way, even after one failed', async () => {
  expect(isPreloading()).toBe(false);
  preload(['a']);
  expect(isPreloading()).toBe(true);
  running[0]!.fail();
  await settle();
  expect(isPreloading()).toBe(false);
});

it('drops photos no longer wanted', async () => {
  preload(['a', 'b', 'old']);
  preload(['new']);
  running[0]!.finish();
  await settle();
  expect(urls()).toEqual(['b', 'new']);
});

it('tries a failed photo again', async () => {
  preload(['a']);
  running[0]!.fail();
  await settle();
  preload(['a']);
  expect(urls()).toEqual(['a']);
});
