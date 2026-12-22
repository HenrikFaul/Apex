import { describe, expect, it } from 'vitest';
import {
  analyzeBlackFrame,
  judgeBlackFrame,
  judgeBlackFrameRun,
  largestBlackRectArea,
} from '../../src/debug/black-frame';
import { DETECTOR_HEIGHT, DETECTOR_WIDTH } from '../../src/render/types';

function image(fill: [number, number, number]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(DETECTOR_WIDTH * DETECTOR_HEIGHT * 4);
  for (let i = 0; i < DETECTOR_WIDTH * DETECTOR_HEIGHT; i += 1) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = 255;
  }
  return data;
}

function paintRect(
  data: Uint8ClampedArray,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: [number, number, number],
): void {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const o = (y * DETECTOR_WIDTH + x) * 4;
      data[o] = color[0];
      data[o + 1] = color[1];
      data[o + 2] = color[2];
    }
  }
}

describe('fekete-kép detektor (W03 4.9, QG-STAB-02)', () => {
  it('hibátlan világos kép átmegy', () => {
    const sample = analyzeBlackFrame(image([135, 165, 196]), DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.nearBlackRatioCenter).toBe(0);
    expect(sample.clearColorRatio).toBe(0);
    expect(judgeBlackFrame(sample).pass).toBe(true);
  });

  it('teljesen fekete kép bukik', () => {
    const sample = analyzeBlackFrame(image([0, 0, 0]), DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.nearBlackRatioCenter).toBe(1);
    expect(sample.largestBlackRectRatio).toBe(1);
    expect(sample.meanLuma).toBe(0);
    expect(judgeBlackFrame(sample).pass).toBe(false);
  });

  it('önpróba: a kép 30%-át fedő fekete négyzet bukik, nélküle átmegy (W03-G6 magja)', () => {
    const clean = image([150, 160, 170]);
    expect(judgeBlackFrame(analyzeBlackFrame(clean, DETECTOR_WIDTH, DETECTOR_HEIGHT)).pass).toBe(
      true,
    );
    const withQuad = image([150, 160, 170]);
    // Középre helyezett téglalap, területaránya ~30%.
    paintRect(withQuad, 40, 20, 120, 74, [0, 0, 0]);
    const sample = analyzeBlackFrame(withQuad, DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.largestBlackRectRatio).toBeGreaterThan(0.25);
    expect(sample.nearBlackRatioCenter).toBeGreaterThan(0.1);
    expect(judgeBlackFrame(sample).pass).toBe(false);
  });

  it('50%-os fekete téglalap mérőszámai ismertek', () => {
    const data = image([200, 200, 200]);
    paintRect(data, 0, 0, DETECTOR_WIDTH / 2, DETECTOR_HEIGHT, [0, 0, 0]);
    const sample = analyzeBlackFrame(data, DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.largestBlackRectRatio).toBeCloseTo(0.5, 5);
    // Középső mező x ∈ [32,128): ebből [32,80) fekete → 48/96 = 50%.
    expect(sample.nearBlackRatioCenter).toBeCloseTo(0.5, 5);
  });

  it('L-alak legnagyobb fekete téglalapja helyes', () => {
    const w = 10;
    const h = 10;
    const black = new Uint8Array(w * h);
    // L: bal oszlop 3 széles teljes magasság + alsó sor 4 magas teljes szélesség.
    for (let y = 0; y < h; y += 1) for (let x = 0; x < 3; x += 1) black[y * w + x] = 1;
    for (let y = 6; y < h; y += 1) for (let x = 0; x < w; x += 1) black[y * w + x] = 1;
    // Legnagyobb téglalap: alsó sáv 10×4 = 40 (a bal oszlop 3×10 = 30).
    expect(largestBlackRectArea(black, w, h)).toBe(40);
  });

  it('jelző-magenta folt azonnal bukik (törlési szín látszik)', () => {
    const data = image([150, 160, 170]);
    paintRect(data, 0, 0, 16, 9, [255, 0, 255]);
    const sample = analyzeBlackFrame(data, DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.clearColorRatio).toBeGreaterThan(0);
    const verdict = judgeBlackFrame(sample);
    expect(verdict.pass).toBe(false);
    expect(verdict.reasons.join(' ')).toMatch(/magenta/);
  });

  it('zaj: kevés elszórt fekete pixel a küszöb alatt átmegy', () => {
    const data = image([180, 180, 180]);
    let seed = 7;
    for (let i = 0; i < 100; i += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const x = seed % DETECTOR_WIDTH;
      const y = Math.floor(seed / DETECTOR_WIDTH) % DETECTOR_HEIGHT;
      paintRect(data, x, y, x + 1, y + 1, [0, 0, 0]);
    }
    const sample = analyzeBlackFrame(data, DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(sample.nearBlackRatioCenter).toBeLessThan(0.02);
    expect(judgeBlackFrame(sample).pass).toBe(true);
  });

  it('körbejáró összesítés: a legrosszabb képkocka dönt', () => {
    const good = analyzeBlackFrame(image([160, 160, 160]), DETECTOR_WIDTH, DETECTOR_HEIGHT);
    const badData = image([160, 160, 160]);
    paintRect(badData, 60, 30, 100, 60, [0, 0, 0]);
    const bad = analyzeBlackFrame(badData, DETECTOR_WIDTH, DETECTOR_HEIGHT);
    expect(judgeBlackFrameRun([good, good]).pass).toBe(true);
    expect(judgeBlackFrameRun([good, bad]).pass).toBe(false);
    expect(judgeBlackFrameRun([]).pass).toBe(false);
  });
});
