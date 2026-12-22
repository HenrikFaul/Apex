import { describe, expect, it } from 'vitest';
import { bakeTrack } from '../../src/sim/track/bake';
import { TrackQuery } from '../../src/sim/track/query';
import {
  bakeOccupancyGrid,
  envItemAt,
  occupancyCellKey,
  validateEnvItem,
  validateEnvItems,
} from '../../src/sim/track/zone';
import type { EnvItem } from '../../src/sim/track/zone';
import { makeTrack, stadiumPoints } from './track-helpers';

const track = makeTrack(stadiumPoints(400, 180), {
  runoff: [
    { sStartM: 0, sEndM: 1000, side: 'left', extentM: 8, surfaceId: 3 },
    { sStartM: 0, sEndM: 1000, side: 'right', extentM: 8, surfaceId: 3 },
  ],
});
const baked = bakeTrack(track);
const query = new TrackQuery(track, baked);

function itemAt(sM: number, lateralM: number, sizeM = 4, extra: Partial<EnvItem> = {}): EnvItem {
  const pos = { x: 0, y: 0, z: 0 };
  query.positionAt(sM, lateralM, pos);
  return { ...envItemAt('item', pos, sizeM, sizeM, 5), ...extra };
}

describe('zona-validator (W05 4.6, T-W05-09)', () => {
  it('targy a kozepvonalon: legacy hiba megfogva, s ertekkel', () => {
    const violations = validateEnvItem(track, baked, itemAt(300, 0, 6));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toBe('zone-occupied');
    expect(Math.abs((violations[0]?.sM as number) - 300)).toBeLessThan(10);
    expect(violations[0]?.clearanceM).toBeLessThan(0);
  });

  it('targy a biztonsagi savban is sert', () => {
    // Szel 7 m + kifuto 8 m + biztonsagi sav 2 m = 17 m; a targy kozepe 16 m-en.
    const violations = validateEnvItem(track, baked, itemAt(300, 16, 2));
    expect(violations.map((v) => v.rule)).toContain('zone-occupied');
  });

  it('targy a foglalt zonan kivul rendben van', () => {
    expect(validateEnvItem(track, baked, itemAt(300, 30, 4))).toEqual([]);
    expect(validateEnvItem(track, baked, itemAt(300, -30, 4))).toEqual([]);
  });

  it('alacsony hid overTrack jelolessel is sert (szabad magassag)', () => {
    const low = itemAt(300, 0, 30, {
      id: 'low-bridge',
      overTrack: true,
      hasCollisionProxy: true,
      baseYM: 4,
    });
    const violations = validateEnvItem(track, baked, low);
    expect(violations.map((v) => v.rule)).toContain('zone-overtrack-clearance');
  });

  it('magas hid proxy nelkul sert, proxyval atimegy', () => {
    const noProxy = itemAt(300, 0, 30, { id: 'gantry', overTrack: true, baseYM: 7 });
    expect(validateEnvItem(track, baked, noProxy).map((v) => v.rule)).toContain(
      'zone-overtrack-proxy',
    );
    const withProxy = itemAt(300, 0, 30, {
      id: 'gantry',
      overTrack: true,
      hasCollisionProxy: true,
      baseYM: 7,
    });
    expect(validateEnvItem(track, baked, withProxy)).toEqual([]);
  });

  it('targy egy tavoli, visszakanyarodo szakaszon is megfogva', () => {
    // A stadion szemkozti egyenese: az s=300 ponttol messze, de a palya
    // masik szakasza. A targyt az oda eso kozepvonalra tesszuk; a
    // validatornak a teljes nyomvonalra merve kell megfognia.
    const farS = 300 + 800 + Math.PI * 180;
    const violations = validateEnvItem(track, baked, itemAt(farS, 0, 5));
    expect(violations).toHaveLength(1);
    expect(Math.abs((violations[0]?.sM as number) - farS)).toBeLessThan(10);
  });

  it('nagy elem, amely teljesen fedi a palyat', () => {
    const huge = itemAt(300, 0, 80, { id: 'hall' });
    expect(validateEnvItem(track, baked, huge).map((v) => v.rule)).toContain('zone-occupied');
  });

  it('forgatott alaprajz sarka a savba er', () => {
    const pos = { x: 0, y: 0, z: 0 };
    query.positionAt(300, 19, pos);
    const rotated: EnvItem = {
      ...envItemAt('rotated', pos, 6, 6, 3, 45),
    };
    expect(validateEnvItem(track, baked, rotated).map((v) => v.rule)).toContain('zone-occupied');
  });

  it('tobb elem egyszerre, csak a sertok jelolve', () => {
    const items = [itemAt(300, 40, 4), itemAt(500, 0, 4), itemAt(700, -40, 4)];
    items[1] = { ...(items[1] as EnvItem), id: 'on-track' };
    const violations = validateEnvItems(track, baked, items);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.itemId).toBe('on-track');
  });

  it('foglalt zona racsra sutve: a kozepvonal cella foglalt, a messzi nem', () => {
    const grid = bakeOccupancyGrid(track, baked);
    expect(grid.size).toBeGreaterThan(10000);
    const pos = { x: 0, y: 0, z: 0 };
    query.positionAt(300, 0, pos);
    expect(grid.has(occupancyCellKey(pos.x, pos.z))).toBe(true);
    query.positionAt(300, 60, pos);
    expect(grid.has(occupancyCellKey(pos.x, pos.z))).toBe(false);
  });
});
