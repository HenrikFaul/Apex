/**
 * APEX debug (W03): mérő-overlay, statisztika, fekete-kép detektor.
 * A NaN-őr a render rétegben él (a RenderWorld használja), innen is elérhető.
 */
export * from './black-frame';
export * from './stats';
export * from './overlay';
export {
  assertFiniteTransform,
  isFiniteMatrix4,
  isFiniteQuat,
  isFiniteVec3,
} from '../render/nan-guard';
