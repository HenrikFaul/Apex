/**
 * Érintő-eszköz (W07 4.4): mutató-események, többujjas kezelés
 * azonosítóval. Kormányzás bal oldali csúszkával, analóg pedálok
 * függőleges húzással. A gombok mérete/elrendezése W17; itt a
 * leképezés és a zónák normalizált koordinátákban (0..1).
 */

import { clearRawDeviceFrame, type RawDeviceFrame } from '../../sim/input/types';
import type { EventTargetLike, PointerEventLike } from './types';

export interface TouchZone {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

export interface TouchLayout {
  readonly steerSlider: TouchZone;
  readonly throttlePedal: TouchZone;
  readonly brakePedal: TouchZone;
  readonly handbrakeButton: TouchZone;
}

export const DEFAULT_TOUCH_LAYOUT: TouchLayout = {
  steerSlider: { xMin: 0.02, xMax: 0.42, yMin: 0.55, yMax: 0.95 },
  throttlePedal: { xMin: 0.86, xMax: 0.98, yMin: 0.35, yMax: 0.95 },
  brakePedal: { xMin: 0.7, xMax: 0.84, yMin: 0.35, yMax: 0.95 },
  handbrakeButton: { xMin: 0.7, xMax: 0.84, yMin: 0.1, yMax: 0.3 },
};

type ZoneId = 'steer' | 'throttle' | 'brake' | 'handbrake';

interface ActivePointer {
  zone: ZoneId;
  x01: number;
  y01: number;
}

function inZone(zone: TouchZone, x01: number, y01: number): boolean {
  return x01 >= zone.xMin && x01 <= zone.xMax && y01 >= zone.yMin && y01 <= zone.yMax;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export class TouchDevice {
  private readonly layout: TouchLayout;
  private readonly viewport: () => { width: number; height: number };
  private readonly pointers = new Map<number, ActivePointer>();
  private target: EventTargetLike | null = null;
  /** Döntés (gamma fok) az eszközorientációból, ha tiltSteering aktív. */
  tiltGammaDeg = 0;

  constructor(
    layout: TouchLayout = DEFAULT_TOUCH_LAYOUT,
    viewport: () => { width: number; height: number } = () => ({ width: 1, height: 1 }),
  ) {
    this.layout = layout;
    this.viewport = viewport;
  }

  attach(target: EventTargetLike): void {
    this.target = target;
    target.addEventListener('pointerdown', this.handleDown as (event: never) => void);
    target.addEventListener('pointermove', this.handleMove as (event: never) => void);
    target.addEventListener('pointerup', this.handleUp as (event: never) => void);
    target.addEventListener('pointercancel', this.handleUp as (event: never) => void);
  }

  detach(): void {
    if (this.target === null) return;
    this.target.removeEventListener('pointerdown', this.handleDown as (event: never) => void);
    this.target.removeEventListener('pointermove', this.handleMove as (event: never) => void);
    this.target.removeEventListener('pointerup', this.handleUp as (event: never) => void);
    this.target.removeEventListener('pointercancel', this.handleUp as (event: never) => void);
    this.target = null;
    this.pointers.clear();
  }

  private normalized(event: PointerEventLike): { x01: number; y01: number } {
    const { width, height } = this.viewport();
    return {
      x01: width > 0 ? event.clientX / width : 0,
      y01: height > 0 ? event.clientY / height : 0,
    };
  }

  private zoneAt(x01: number, y01: number): ZoneId | null {
    if (inZone(this.layout.steerSlider, x01, y01)) return 'steer';
    if (inZone(this.layout.throttlePedal, x01, y01)) return 'throttle';
    if (inZone(this.layout.brakePedal, x01, y01)) return 'brake';
    if (inZone(this.layout.handbrakeButton, x01, y01)) return 'handbrake';
    return null;
  }

  private readonly handleDown = (event: PointerEventLike): void => {
    const { x01, y01 } = this.normalized(event);
    const zone = this.zoneAt(x01, y01);
    if (zone === null) return;
    event.preventDefault();
    this.pointers.set(event.pointerId, { zone, x01, y01 });
  };

  private readonly handleMove = (event: PointerEventLike): void => {
    const pointer = this.pointers.get(event.pointerId);
    if (pointer === undefined) return;
    const { x01, y01 } = this.normalized(event);
    pointer.x01 = x01;
    pointer.y01 = y01;
  };

  private readonly handleUp = (event: PointerEventLike): void => {
    this.pointers.delete(event.pointerId);
  };

  get activePointerCount(): number {
    return this.pointers.size;
  }

  /** Pillanatnyi nyers állapot a zónákból. */
  snapshot(out: RawDeviceFrame): void {
    clearRawDeviceFrame(out);
    for (const pointer of this.pointers.values()) {
      switch (pointer.zone) {
        case 'steer': {
          const zone = this.layout.steerSlider;
          const t = clamp01((pointer.x01 - zone.xMin) / (zone.xMax - zone.xMin));
          out.steerAxis = t * 2 - 1;
          break;
        }
        case 'throttle': {
          const zone = this.layout.throttlePedal;
          out.throttleAxis = clamp01(1 - (pointer.y01 - zone.yMin) / (zone.yMax - zone.yMin));
          break;
        }
        case 'brake': {
          const zone = this.layout.brakePedal;
          out.brakeAxis = clamp01(1 - (pointer.y01 - zone.yMin) / (zone.yMax - zone.yMin));
          break;
        }
        case 'handbrake':
          out.handbrakeButton = true;
          break;
      }
    }
  }
}
