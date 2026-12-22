/**
 * A szimuláció megjelenítése (W03 4.6): a `RenderWorld` két pillanatképet
 * és az interpolációs alfát kapja; az entitás–objektum megfeleltetés
 * táblázatos és előre lefoglalt. Képkockánként nincs jelenetgráf-bejárás,
 * név szerinti keresés és allokáció a frissítési úton.
 *
 * A megjelenítő a pillanatképet csak olvassa; a render réteg a sim-ből
 * kizárólag típusokat importál.
 */

import * as THREE from 'three';
import { ApexError, ErrorCode } from '../core/result';
import { clamp01 } from '../core/interpolation';
import type { Quat, Vec3 } from '../core/math';
import type { SimSnapshot } from '../sim/index';
import { assertFiniteTransform } from './nan-guard';

export interface EntityTransform {
  readonly id: string;
  readonly position: Vec3;
  readonly rotation: Quat;
}

/** Pillanatkép entitás-transzformációkkal (a sim állapot csak olvasott). */
export interface RenderSnapshot extends SimSnapshot {
  readonly entities: readonly EntityTransform[];
}

interface Binding {
  readonly object: THREE.Object3D;
  readonly previous: { position: Vec3; rotation: Quat };
  readonly current: { position: Vec3; rotation: Quat };
  seenTick: number;
}

const IDENTITY_QUAT: Quat = { x: 0, y: 0, z: 0, w: 1 };

export class RenderWorld {
  private readonly bindings = new Map<string, Binding>();
  private readonly order: Binding[] = [];
  private readonly tempQuat = new THREE.Quaternion();
  private readonly tempQuatB = new THREE.Quaternion();
  /** Utoljára alkalmazott alfa (diagnosztika/teszt). */
  lastAlpha = 0;

  get entityCount(): number {
    return this.order.length;
  }

  /** Entitás bekötése megjelenítő objektumhoz (előre lefoglalt tábla). */
  bind(id: string, object: THREE.Object3D): void {
    if (this.bindings.has(id)) {
      throw new ApexError({
        code: ErrorCode.Internal,
        category: 'internal',
        message: `RenderWorld: az entitás már be van kötve: ${id}.`,
        context: { entityId: id },
      });
    }
    const zero: Vec3 = { x: 0, y: 0, z: 0 };
    const binding: Binding = {
      object,
      previous: { position: zero, rotation: IDENTITY_QUAT },
      current: { position: zero, rotation: IDENTITY_QUAT },
      seenTick: -1,
    };
    this.bindings.set(id, binding);
    this.order.push(binding);
  }

  unbind(id: string): void {
    const binding = this.bindings.get(id);
    if (binding === undefined) return;
    this.bindings.delete(id);
    const index = this.order.indexOf(binding);
    if (index >= 0) this.order.splice(index, 1);
  }

  /**
   * Új szimulációs pillanatkép fogadása: a current previous-szá válik.
   * Teleportnál (nagy ugrás) a hívó `snap` jelzéssel átúsztatás nélkül
   * állítja mindkettőt.
   */
  pushSnapshot(snapshot: RenderSnapshot, snap = false): void {
    for (const entity of snapshot.entities) {
      const binding = this.bindings.get(entity.id);
      if (binding === undefined) continue; // ismeretlen entitás: nem megjelenített
      assertFiniteTransform(entity.id, entity.position, entity.rotation);
      if (snap || binding.seenTick < 0) {
        binding.previous.position = entity.position;
        binding.previous.rotation = entity.rotation;
      } else {
        binding.previous.position = binding.current.position;
        binding.previous.rotation = binding.current.rotation;
      }
      binding.current.position = entity.position;
      binding.current.rotation = entity.rotation;
      binding.seenTick = snapshot.tick;
    }
  }

  /**
   * Interpolált transzformációk kiírása az objektumokra a FixedLoop
   * alfájával. Az alfa [0, 1]-re szorítva, sosem extrapolál.
   */
  applyInterpolation(alpha: number): void {
    const t = clamp01(alpha);
    this.lastAlpha = t;
    for (const binding of this.order) {
      const p = binding.previous.position;
      const c = binding.current.position;
      binding.object.position.set(
        p.x + (c.x - p.x) * t,
        p.y + (c.y - p.y) * t,
        p.z + (c.z - p.z) * t,
      );
      const pr = binding.previous.rotation;
      const cr = binding.current.rotation;
      this.tempQuat.set(pr.x, pr.y, pr.z, pr.w);
      this.tempQuatB.set(cr.x, cr.y, cr.z, cr.w);
      this.tempQuat.slerp(this.tempQuatB, t);
      binding.object.quaternion.copy(this.tempQuat);
    }
  }
}
