/**
 * Fal-utkozes a W05 sweepWalls API-n (W06 4.8): a hatarolo doboz
 * sarok- es elkepontjai soporve, helyzetkorrekcio es impulzus.
 * Allepesenkent fut, nagy sebessegnel sincs atjutas.
 */

import { wallImpulse } from './collision';
import { S_FWD, S_RIGHT, wallHit } from './scratch';
import { forwardVector, rightVector } from './state';
import type { GroundQuery, VehicleParams, VehicleState } from './types';

const WALL_SWEEP_RADIUS_M = 0.08;
// Sarok- es elkepontok elojel-tablazata (x: jobb, z: hatra pozitiv).
const CORNER_X = new Float64Array([-1, 1, -1, 1, 0, 0, -1, 1]);
const CORNER_Z = new Float64Array([-1, -1, 1, 1, -1, 1, 0, 0]);

interface BestHit {
  fraction: number;
  normalX: number;
  normalZ: number;
  pointX: number;
  pointZ: number;
  restitution: number;
  friction: number;
  offsetX: number;
  offsetZ: number;
}

const bestHit: BestHit = {
  fraction: Infinity,
  normalX: 0,
  normalZ: 0,
  pointX: 0,
  pointZ: 0,
  restitution: 0,
  friction: 0,
  offsetX: 0,
  offsetZ: 0,
};

function sweepCorners(
  state: VehicleState,
  p: VehicleParams,
  ground: GroundQuery,
  prevX: number,
  prevY: number,
  prevZ: number,
): void {
  const scratch = state.scratch;
  forwardVector(state, scratch, S_FWD);
  rightVector(state, scratch, S_RIGHT);
  const hl = p.collisionHalfLengthM;
  const hw = p.collisionHalfWidthM;
  bestHit.fraction = Infinity;
  bestHit.normalX = 0;
  bestHit.normalZ = 0;
  bestHit.pointX = 0;
  bestHit.pointZ = 0;
  bestHit.restitution = 0;
  bestHit.friction = 0;
  bestHit.offsetX = 0;
  bestHit.offsetZ = 0;
  for (let i = 0; i < 8; i++) {
    const lx = (CORNER_X[i] as number) * hw;
    const lz = (CORNER_Z[i] as number) * hl;
    const offsetX = (scratch[S_RIGHT] as number) * lx - (scratch[S_FWD] as number) * lz;
    const offsetZ = (scratch[S_RIGHT + 2] as number) * lx - (scratch[S_FWD + 2] as number) * lz;
    const hit = ground.sweepWalls(
      prevX + offsetX,
      prevY,
      prevZ + offsetZ,
      state.posXM + offsetX,
      state.posYM,
      state.posZM + offsetZ,
      WALL_SWEEP_RADIUS_M,
      wallHit,
    );
    if (hit && wallHit.fraction < bestHit.fraction) {
      bestHit.fraction = wallHit.fraction;
      bestHit.normalX = wallHit.normalX;
      bestHit.normalZ = wallHit.normalZ;
      bestHit.pointX = wallHit.pointX;
      bestHit.pointZ = wallHit.pointZ;
      bestHit.restitution = wallHit.restitution;
      bestHit.friction = wallHit.friction;
      bestHit.offsetX = offsetX;
      bestHit.offsetZ = offsetZ;
    }
  }
}

export function collideWalls(
  state: VehicleState,
  p: VehicleParams,
  ground: GroundQuery,
  prevX: number,
  prevY: number,
  prevZ: number,
): void {
  const scratch = state.scratch;
  sweepCorners(state, p, ground, prevX, prevY, prevZ);
  const bestFraction = bestHit.fraction;
  const hitNormalX = bestHit.normalX;
  const hitNormalZ = bestHit.normalZ;
  const hitPointX = bestHit.pointX;
  const hitPointZ = bestHit.pointZ;
  const hitRestitution = bestHit.restitution;
  const hitFriction = bestHit.friction;
  const hitOffsetX = bestHit.offsetX;
  const hitOffsetZ = bestHit.offsetZ;
  if (bestFraction === Infinity) return;
  const deltaX = state.posXM - prevX;
  const deltaZ = state.posZM - prevZ;
  const intoM = -(deltaX * hitNormalX + deltaZ * hitNormalZ);
  // Helyzetkorrekcio: a sarok a sopresi sugar tavolsagara kerul vissza
  // a faltol, akkor is, ha a lepes elejen mar a sugaron belul volt.
  const centerAtHitX = prevX + hitOffsetX + deltaX * bestFraction;
  const centerAtHitZ = prevZ + hitOffsetZ + deltaZ * bestFraction;
  const distAtHitM = Math.sqrt((centerAtHitX - hitPointX) ** 2 + (centerAtHitZ - hitPointZ) ** 2);
  const pushM =
    Math.max(0, intoM) * (1 - bestFraction) + Math.max(0, WALL_SWEEP_RADIUS_M - distAtHitM) + 0.001;
  state.posXM += hitNormalX * pushM;
  state.posZM += hitNormalZ * pushM;
  wallImpulse(
    state,
    p,
    hitPointX,
    state.posYM,
    hitPointZ,
    hitNormalX,
    0,
    hitNormalZ,
    hitRestitution,
    hitFriction,
    scratch,
  );
}
