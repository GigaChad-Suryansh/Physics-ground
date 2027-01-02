/**
 * Newtonian Gravitation
 *
 * Newton's Law of Universal Gravitation states that every particle attracts every other particle
 * in the universe with a force that is proportional to the product of their masses and inversely
 * proportional to the square of the distance between their centers.
 *
 * Equations:
 * 1. Force (F): F = G * (m1 * m2) / r^2
 *    where G is the gravitational constant, m1 and m2 are masses, and r is the distance.
 *
 * 2. Acceleration (a): a = F / m
 *    a1 = G * m2 / r^2 (towards body 2)
 *    a2 = G * m1 / r^2 (towards body 1)
 *
 * 3. Circular Orbital Velocity (v_orbit):
 *    v_orbit = sqrt(G * M / r)
 *    where M is the mass of the central body.
 */

import { Vec2, sub, magnitude, normalize, scale, add, distance } from '../vector';

export const G_CONSTANT = 1; // Normalized G for simulation purposes

export interface GravitationParams {
  m1: number;
  m2: number;
  G: number;
  softening: number; // To prevent infinite force at r=0
}

export interface BodyState {
  position: Vec2;
  velocity: Vec2;
}

export interface GravitationState {
  body1: BodyState;
  body2: BodyState;
}

export const DEFAULT_GRAVITATION_PARAMS: GravitationParams = {
  m1: 100,
  m2: 1,
  G: G_CONSTANT,
  softening: 0.1,
};

/**
 * Calculates the gravitational force exerted on body 1 by body 2.
 */
export function calculateGravitationalForce(
  pos1: Vec2,
  pos2: Vec2,
  m1: number,
  m2: number,
  G: number,
  softening: number = 0
): Vec2 {
  const rVector = sub(pos2, pos1);
  const rMag = magnitude(rVector);
  
  if (rMag === 0 && softening === 0) return { x: 0, y: 0 };
  
  // F = G * m1 * m2 / (r^2 + softening^2)
  const forceMag = (G * m1 * m2) / (rMag * rMag + softening * softening);
  const direction = normalize(rVector);
  
  return scale(direction, forceMag);
}

/**
 * Calculates the orbital velocity required for body 2 to be in a circular orbit around body 1.
 * Assumes body 1 is much more massive or we are in body 1's reference frame.
 */
export function calculateOrbitalVelocity(
  pos1: Vec2,
  pos2: Vec2,
  m1: number,
  G: number
): Vec2 {
  const rVector = sub(pos2, pos1);
  const r = magnitude(rVector);
  if (r === 0) return { x: 0, y: 0 };

  const vMag = Math.sqrt((G * m1) / r);
  
  // Tangential vector (perpendicular to r)
  const unitR = normalize(rVector);
  const tangent = { x: -unitR.y, y: unitR.x };
  
  return scale(tangent, vMag);
}

/**
 * Steps the simulation forward using semi-implicit Euler integration.
 */
export function stepGravitation(
  state: GravitationState,
  params: GravitationParams,
  dt: number
): GravitationState {
  const { body1, body2 } = state;
  const { m1, m2, G, softening } = params;

  // Force on body 1 from body 2
  const f12 = calculateGravitationalForce(body1.position, body2.position, m1, m2, G, softening);
  
  // Force on body 2 from body 1 is equal and opposite
  const f21 = scale(f12, -1);

  // Accelerations
  const a1 = scale(f12, 1 / m1);
  const a2 = scale(f21, 1 / m2);

  // Update velocities
  const v1New = add(body1.velocity, scale(a1, dt));
  const v2New = add(body2.velocity, scale(a2, dt));

  // Update positions
  const p1New = add(body1.position, scale(v1New, dt));
  const p2New = add(body2.position, scale(v2New, dt));

  return {
    body1: { position: p1New, velocity: v1New },
    body2: { position: p2New, velocity: v2New },
  };
}
