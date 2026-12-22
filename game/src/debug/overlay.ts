/**
 * Mérő-overlay (W03 4.8): DOM-alapú, legfeljebb 4 Hz-es frissítéssel
 * (képkockánkénti DOM-írás tilos, KOZOS_ALAP 8/7), csak `textContent`
 * írással. Fejlesztői buildben billentyűvel kapcsolható; a kapcsolást a
 * kompozíciós gyökér köti be.
 */

import { toDisposable } from '../core/disposable';
import type { Disposable } from '../core/disposable';
import type { StatsSnapshot } from './stats';

const OVERLAY_UPDATE_INTERVAL_MS = 250; // 4 Hz

export class StatsOverlay implements Disposable {
  private readonly element: HTMLElement;
  private lastUpdateMs = 0;
  visible = false;

  constructor(parent: HTMLElement) {
    this.element = document.createElement('pre');
    this.element.setAttribute('aria-label', 'Render statisztika');
    this.element.style.cssText = [
      'position:absolute',
      'top:8px',
      'left:8px',
      'margin:0',
      'padding:8px 10px',
      'background:rgba(0,0,0,0.65)',
      'color:#e8f0e8',
      'font:12px/1.5 ui-monospace,monospace',
      'pointer-events:none',
      'display:none',
      'z-index:10',
    ].join(';');
    parent.appendChild(this.element);
  }

  toggle(): boolean {
    this.visible = !this.visible;
    this.element.style.display = this.visible ? 'block' : 'none';
    return this.visible;
  }

  /** Legfeljebb 4 Hz-en ír DOM-ot; a mérés maga nem itt történik. */
  update(snapshot: StatsSnapshot, nowMs: number): void {
    if (!this.visible) return;
    if (nowMs - this.lastUpdateMs < OVERLAY_UPDATE_INTERVAL_MS) return;
    this.lastUpdateMs = nowMs;
    const f = snapshot.frameMs;
    const lines = [
      `frame p50 ${f.p50.toFixed(2)} ms  p95 ${f.p95.toFixed(2)}  p99 ${f.p99.toFixed(2)}  max ${f.max.toFixed(2)}`,
      `cpu sim ${snapshot.cpuMs.sim.toFixed(2)}  prep ${snapshot.cpuMs.renderPrep.toFixed(2)}  ui ${snapshot.cpuMs.ui.toFixed(2)} ms`,
      `gpu ${snapshot.gpuMs === 'n/a' ? 'n/a' : `${snapshot.gpuMs.toFixed(2)} ms`}`,
      `draw ${snapshot.drawCalls}  tri ${snapshot.triangles}  geo ${snapshot.geometries}  tex ${snapshot.textures}  prog ${snapshot.programs}`,
      `target ${(snapshot.targetBytesEstimate / 1048576).toFixed(1)} MB  heap ${
        snapshot.jsHeapBytes === 'n/a' ? 'n/a' : `${(snapshot.jsHeapBytes / 1048576).toFixed(1)} MB`
      }`,
      `timeDebt ${snapshot.timeDebtSec.toFixed(3)} s  prewarm ${
        snapshot.prewarmMs === null ? 'n/a' : `${snapshot.prewarmMs.toFixed(0)} ms`
      }`,
    ];
    this.element.textContent = lines.join('\n');
  }

  dispose(): void {
    this.element.remove();
  }
}

export function toOverlayDisposable(overlay: StatsOverlay): Disposable {
  return toDisposable(() => overlay.dispose());
}
