/**
 * Momentum, Impulse, and Collisions
 *
 * Concepts:
 * 1. Momentum (p): The product of an object's mass and velocity.
 *    p = m * v
 *
 * 2. Impulse (J): The change in momentum caused by a force acting over a time interval.
 *    J = F * Δt = Δp = p_final - p_initial
 *
 * 3. Conservation of Linear Momentum: In a closed system with no external forces,
 *    total momentum is conserved: Σp_initial = Σp_final.
 *
 * 4. Elastic Collisions: Both momentum and kinetic energy are conserved.
 *    v1' = ((m1 - m2)v1 + 2m2 v2) / (m1 + m2)
 *    v2' = ((m2 - m1)v2 + 2m1 v1) / (m1 + m2)
 *
 * 5. Perfectly Inelastic Collisions: Objects stick together after collision.
 *    v_final = (m1 v1 + m2 v2) / (m1 + m2)
 */

import { Vec2, scale, add } from '../vector';

export interface CollisionParams {
  mass1: number;
  mass2: number;
  velocity1: Vec2;
  velocity2: Vec2;
  restitution: number; // e = 1 for elastic, e = 0 for perfectly inelastic
}

export const DEFAULT_COLLISION_PARAMS: CollisionParams = {
  mass1: 2.0,
  mass2: 3.0,
  velocity1: { x: 5.0, y: 0 },
  velocity2: { x: -2.0, y: 0 },
  restitution: 1.0,
};

export interface CollisionResult {
  velocity1Final: Vec2;
  velocity2Final: Vec2;
  momentumInitial: Vec2;
  momentumFinal: Vec2;
  kineticEnergyInitial: number;
  kineticEnergyFinal: number;
}

/**
 * Calculates momentum vector given mass and velocity vector.
 */
export function calculateMomentum(mass: number, velocity: Vec2): Vec2 {
  return scale(velocity, mass);
}

/**
 * Calculates impulse vector given force vector and time interval Δt.
 */
export function calculateImpulse(force: Vec2, dt: number): Vec2 {
  return scale(force, dt);
}

/**
 * Calculates final velocities for a 1D collision with a given coefficient of restitution (e).
 */
export function resolveCollision1D(
  m1: number,
  v1: number,
  m2: number,
  v2: number,
  restitution: number = 1.0
): { v1Final: number; v2Final: number } {
  const totalMomentum = m1 * v1 + m2 * v2;
  const v1Final = (totalMomentum + m2 * restitution * (v2 - v1)) / (m1 + m2);
  const v2Final = (totalMomentum + m1 * restitution * (v1 - v2)) / (m1 + m2);
  return { v1Final, v2Final };
}

/**
 * Calculates collision results for 2D objects along axes.
 */
export function simulateCollision(params: CollisionParams): CollisionResult {
  const { mass1, mass2, velocity1, velocity2, restitution } = params;

  const p1Init = calculateMomentum(mass1, velocity1);
  const p2Init = calculateMomentum(mass2, velocity2);
  const momentumInitial = add(p1Init, p2Init);

  const ke1Init = 0.5 * mass1 * (velocity1.x ** 2 + velocity1.y ** 2);
  const ke2Init = 0.5 * mass2 * (velocity2.x ** 2 + velocity2.y ** 2);
  const kineticEnergyInitial = ke1Init + ke2Init;

  const resX = resolveCollision1D(mass1, velocity1.x, mass2, velocity2.x, restitution);
  const resY = resolveCollision1D(mass1, velocity1.y, mass2, velocity2.y, restitution);

  const velocity1Final: Vec2 = { x: resX.v1Final, y: resY.v1Final };
  const velocity2Final: Vec2 = { x: resX.v2Final, y: resY.v2Final };

  const p1Final = calculateMomentum(mass1, velocity1Final);
  const p2Final = calculateMomentum(mass2, velocity2Final);
  const momentumFinal = add(p1Final, p2Final);

  const ke1Final = 0.5 * mass1 * (velocity1Final.x ** 2 + velocity1Final.y ** 2);
  const ke2Final = 0.5 * mass2 * (velocity2Final.x ** 2 + velocity2Final.y ** 2);
  const kineticEnergyFinal = ke1Final + ke2Final;

  return {
    velocity1Final,
    velocity2Final,
    momentumInitial,
    momentumFinal,
    kineticEnergyInitial,
    kineticEnergyFinal,
  };
}
