import { describe, expect, it } from 'vitest';
import { bakeTrack, F } from '../../src/sim/track/bake';
import { CenterlineCurve, blankPoint } from '../../src/sim/track/curve';
import { circlePoints, cp, makeTrack, stadiumPoints } from './track-helpers';

describe('centripetalis Catmull-Rom + ivhossz (W05 4.2)', () => {
  it('100 m sugaru kor kerulete 0,1%-on belul', () => {
    const curve = new CenterlineCurve(circlePoints(100, 72));
    const expected = 2 * Math.PI * 100;
    expect(Math.abs(curve.lengthM - expected) / expected).toBeLessThan(0.001);
  });

  it('a gorbe atimegy a kontrollpontokon', () => {
    const points = stadiumPoints(200, 100);
    const curve = new CenterlineCurve(points);
    const out = blankPoint();
    for (let i = 0; i < points.length; i++) {
      curve.evaluateSegment(i, 0, out);
      expect(out.x).toBeCloseTo(points[i]?.x as number, 9);
      expect(out.z).toBeCloseTo(points[i]?.z as number, 9);
    }
  });

  it('ivhossz szerinti kiertekeles egyenletes sebesseget ad koron', () => {
    const curve = new CenterlineCurve(circlePoints(100, 72));
    const a = blankPoint();
    const b = blankPoint();
    for (let k = 0; k < 20; k++) {
      curve.evaluateAtS(k * 25, a);
      curve.evaluateAtS(k * 25 + 25, b);
      const chord = Math.hypot(b.x - a.x, b.z - a.z);
      // 25 m iv R=100-on: hur = 2*R*sin(25/(2R)) = 24,935 m
      expect(chord).toBeCloseTo(2 * 100 * Math.sin(25 / 200), 1);
    }
  });

  it('egyenetlen kontrollpont-tavolsagnal sem keletkezik hurok', () => {
    const points = [
      cp(0, -100),
      cp(30, -100),
      cp(200, -60),
      cp(260, 0),
      cp(200, 60),
      cp(30, 100),
      cp(-30, 100),
      cp(-200, 60),
      cp(-260, 0),
      cp(-200, -60),
    ];
    const curve = new CenterlineCurve(points);
    const out = blankPoint();
    curve.evaluateAtS(0, out);
    let prevAngle = Math.atan2(out.tz, out.tx);
    let maxTurn = 0;
    for (let s = 2; s < curve.lengthM; s += 2) {
      curve.evaluateAtS(s, out);
      const angle = Math.atan2(out.tz, out.tx);
      let turn = Math.abs(angle - prevAngle);
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      maxTurn = Math.max(maxTurn, turn);
      prevAngle = angle;
    }
    // 2 m-enkent a legnagyobb iranyvaltas messze a visszafordulastol.
    expect(maxTurn).toBeLessThan(0.35);
  });

  it('keves kontrollpont hibat dob', () => {
    expect(() => new CenterlineCurve([cp(0, 0), cp(10, 0), cp(10, 10)])).toThrow();
  });
});

describe('sutott mintasor es keretek (W05 4.1, 4.2)', () => {
  it('1 m-es lepes, memoria a koltsegvetesen belul', () => {
    const baked = bakeTrack(makeTrack(stadiumPoints(400, 180)));
    expect(baked.stepM).toBeGreaterThan(0.99);
    expect(baked.stepM).toBeLessThan(1.01);
    expect(baked.memoryBytes).toBeLessThan(5 * 1024 * 1024);
    expect(baked.lengthM).toBeCloseTo(1600 + 2 * Math.PI * 180, -1);
  });

  it('sikgorben nincs csavarodas: a fel vektor fuggoleges marad', () => {
    const baked = bakeTrack(makeTrack(stadiumPoints(200, 100)));
    for (let i = 0; i < baked.count; i++) {
      expect(baked.at(i, F.upY)).toBeCloseTo(1, 6);
      expect(Math.abs(baked.at(i, F.leftY))).toBeLessThan(1e-6);
    }
  });

  it('keret-zarodas <= 0,5 fok emelkedos palyan is', () => {
    const points = circlePoints(150, 72, (theta) => 10 * Math.sin(theta) + 5 * Math.sin(2 * theta));
    const baked = bakeTrack(makeTrack(points));
    // A zaro keret az utolso mintabol transzportalva a kezdo erintore:
    // a korrekcio utan a szomszedos keretek kozti csavarodas kicsi es
    // egyenletes, ugras nincs a kor vegen.
    const twistAt = (i: number): number => {
      const j = (i + 1) % baked.count;
      const dot =
        baked.at(i, F.leftX) * baked.at(j, F.leftX) +
        baked.at(i, F.leftY) * baked.at(j, F.leftY) +
        baked.at(i, F.leftZ) * baked.at(j, F.leftZ);
      return Math.acos(Math.min(1, Math.max(-1, dot)));
    };
    let maxStep = 0;
    for (let i = 0; i < baked.count; i++) maxStep = Math.max(maxStep, twistAt(i));
    const closing = twistAt(baked.count - 1);
    expect(closing).toBeLessThanOrEqual(maxStep * 1.5 + 1e-9);
    expect((closing * 180) / Math.PI).toBeLessThan(0.5 + (maxStep * 180) / Math.PI);
  });

  it('doles alkalmazasa: 9 fokos dontott koron a bal oldal magasabb', () => {
    const baked = bakeTrack(makeTrack(circlePoints(180, 72, () => 0, 9)));
    for (let i = 0; i < baked.count; i += 37) {
      // leftY = sin(bank), upY = cos(bank)
      expect(baked.at(i, F.leftY)).toBeCloseTo(Math.sin((9 * Math.PI) / 180), 3);
      expect(baked.at(i, F.upY)).toBeCloseTo(Math.cos((9 * Math.PI) / 180), 3);
    }
  });

  it('gorbulet koron 1/R, elojellel', () => {
    const baked = bakeTrack(makeTrack(circlePoints(100, 72)));
    for (let i = 0; i < baked.count; i += 53) {
      expect(Math.abs(baked.at(i, F.curvature))).toBeCloseTo(0.01, 3);
    }
    const signs = new Set<number>();
    for (let i = 0; i < baked.count; i++) signs.add(Math.sign(baked.at(i, F.curvature)));
    expect(signs.size).toBe(1);
  });

  it('sample() nezet es sampleField korbefordul', () => {
    const baked = bakeTrack(makeTrack(circlePoints(100, 48)));
    const sample = baked.sample(0);
    expect(sample.sM).toBe(0);
    expect(sample.widthLeftM).toBe(7);
    expect(baked.sampleField(baked.lengthM + 10, F.posX)).toBeCloseTo(
      baked.sampleField(10, F.posX),
      9,
    );
    expect(baked.sample(-1).sM).toBeCloseTo(baked.lengthM - baked.stepM, 6);
  });
});
