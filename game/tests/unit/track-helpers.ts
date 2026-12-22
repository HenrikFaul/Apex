/** Kozos palya-gyartok a W05 tesztekhez: oval, kor, nyolcas. */
import { bakeTrack } from '../../src/sim/track/bake';
import { F } from '../../src/sim/track/bake';
import type { ControlPoint, TrackData } from '../../src/sim/track/types';
import { windingOf } from '../../src/sim/track/validate';

export function cp(
  x: number,
  z: number,
  y = 0,
  widthLeftM = 7,
  widthRightM = 7,
  bankDeg = 0,
): ControlPoint {
  return { x, y, z, widthLeftM, widthRightM, bankDeg };
}

export function circlePoints(
  radiusM: number,
  count: number,
  yOf: (theta: number) => number = () => 0,
  bankDeg = 0,
): ControlPoint[] {
  const points: ControlPoint[] = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    points.push(
      cp(Math.cos(theta) * radiusM, Math.sin(theta) * radiusM, yOf(theta), 7, 7, bankDeg),
    );
  }
  return points;
}

/** Stadion: ket egyenes + ket felkor; a kezdopont az also egyenes kozepe. */
export function stadiumPoints(halfStraightM: number, radiusM: number): ControlPoint[] {
  const points: ControlPoint[] = [];
  const a = halfStraightM;
  const r = radiusM;
  const straightSteps = Math.max(4, Math.round((2 * a) / 25));
  const arcSteps = Math.max(6, Math.round((Math.PI * r) / 25));
  for (let i = 0; i < straightSteps; i++) {
    points.push(cp(-a + (2 * a * i) / straightSteps, -r));
  }
  for (let i = 0; i < arcSteps; i++) {
    const theta = -Math.PI / 2 + (Math.PI * i) / arcSteps;
    points.push(cp(a + Math.cos(theta) * r, Math.sin(theta) * r));
  }
  for (let i = 0; i < straightSteps; i++) {
    points.push(cp(a - (2 * a * i) / straightSteps, r));
  }
  for (let i = 0; i < arcSteps; i++) {
    const theta = Math.PI / 2 + (Math.PI * i) / arcSteps;
    points.push(cp(-a + Math.cos(theta) * r, Math.sin(theta) * r));
  }
  return points;
}

/** Nyolcas (lemniszkata) szintkulonbseggel a keresztezodesben. */
export function figureEightPoints(scaleM = 150, count = 72): ControlPoint[] {
  const points: ControlPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    points.push(cp(scaleM * Math.sin(t), scaleM * Math.sin(t) * Math.cos(t), 3 + 3 * Math.cos(t)));
  }
  return points;
}

export interface TrackOverrides {
  id?: string;
  boundaries?: TrackData['boundaries'];
  kerbs?: TrackData['kerbs'];
  surfaces?: TrackData['surfaces'];
  runoff?: TrackData['runoff'];
  crossings?: TrackData['crossings'];
  pitLane?: TrackData['pitLane'];
  safetyMarginM?: number;
  direction?: 'clockwise' | 'counterclockwise';
  nominalLengthM?: number;
  gates?: TrackData['timing']['gates'];
  sectorBoundariesSM?: number[];
  grid?: TrackData['grid'];
}

/** Teljes TrackData alapertelmezett kapukkal/rajtraccsal a sutott hosszbol. */
export function makeTrack(points: ControlPoint[], overrides: TrackOverrides = {}): TrackData {
  const draft = baseTrack(points, overrides, 1000, [], []);
  const length = bakeTrack(draft).lengthM;
  const gateCount = Math.max(3, Math.round(length / 200));
  const gates =
    overrides.gates ??
    Array.from({ length: gateCount }, (_, i) => ({
      sM: (i * length) / gateCount,
      kind: i === 0 ? ('start-finish' as const) : ('checkpoint' as const),
    }));
  const grid =
    overrides.grid ??
    Array.from({ length: 24 }, (_, i) => ({
      sM: length - 12 - Math.floor(i / 2) * 8,
      lateralM: i % 2 === 0 ? 3 : -3,
      headingOffsetDeg: 0,
    }));
  const track = baseTrack(points, overrides, overrides.nominalLengthM ?? length, gates, grid);
  return track;
}

function baseTrack(
  points: ControlPoint[],
  overrides: TrackOverrides,
  nominalLengthM: number,
  gates: TrackData['timing']['gates'],
  grid: TrackData['grid'],
): TrackData {
  const track: TrackData = {
    meta: {
      schemaVersion: 1,
      id: overrides.id ?? 'test-track',
      displayName: 'Test Track',
      direction: 'clockwise',
      nominalLengthM,
    },
    centerline: {
      interpolation: 'centripetal-catmull-rom',
      closed: true,
      controlPoints: points,
    },
    surfaces: overrides.surfaces ?? [],
    kerbs: overrides.kerbs ?? [],
    boundaries: overrides.boundaries ?? [],
    runoff: overrides.runoff ?? [],
    ...(overrides.pitLane ? { pitLane: overrides.pitLane } : {}),
    grid,
    timing: {
      gates,
      sectorBoundariesSM: overrides.sectorBoundariesSM ?? (gates[1] ? [gates[1].sM] : []),
    },
    cameras: [],
    occupancy: { safetyMarginM: overrides.safetyMarginM ?? 2 },
    crossings: overrides.crossings ?? [],
  };
  const direction = overrides.direction ?? windingOf(track);
  return { ...track, meta: { ...track.meta, direction } };
}

/** Fal-polilinek a kozepvonaltol eltolt mintakbol, mindket oldalon. */
export function wallsAround(track: TrackData, offsetM = 13): TrackData['boundaries'] {
  const baked = bakeTrack(track);
  const make = (side: 'left' | 'right', sign: number) => {
    const points = [];
    for (let i = 0; i < baked.count; i += 10) {
      points.push({
        x: baked.at(i, F.posX) + sign * offsetM * baked.at(i, F.leftX),
        y: baked.at(i, F.posY),
        z: baked.at(i, F.posZ) + sign * offsetM * baked.at(i, F.leftZ),
      });
    }
    points.push(points[0] as (typeof points)[number]);
    return {
      id: `wall-${side}`,
      side,
      type: 'concrete' as const,
      restitution: 0.25,
      friction: 0.6,
      heightM: 1,
      points,
    };
  };
  return [make('left', 1), make('right', -1)];
}
