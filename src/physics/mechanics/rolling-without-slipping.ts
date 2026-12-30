/**
 * Rolling without Slipping
 *
 * Concepts:
 * 1. Rolling Condition: v = ωR and a = αR, where v is center of mass velocity,
 *    ω is angular velocity, R is radius, a is center of mass acceleration,
 *    and α is angular acceleration.
 *
 * 2. Acceleration on an Inclined Plane:
 *    a = (g * sin(θ)) / (1 + I / (m * R^2))
 *    where I is the moment of inertia, m is mass, and θ is the incline angle.
 *
 * 3. Moment of Inertia Factors (I = β * m * R^2):
 *    - Solid Cylinder/Disk: β = 1/2
 *    - Hollow Cylinder/Ring: β = 1
 *    - Solid Sphere: β = 2/5
 *    - Hollow Sphere: β = 2/3
 *
 * Assumptions:
 * - The object is a perfectly rigid round body.
 * - No energy loss due to air resistance or rolling resistance.
 * - Static friction is sufficient to prevent slipping.
 */

import { Vec2, scale, add } from '../vector';
import { g_EARTH, DEG_TO_RAD } from '../constants';

export type RollingObjectType = 'disk' | 'ring' | 'solid-sphere' | 'hollow-sphere';

export interface RollingParams {
  radius: number;
  mass: number;
  angle: number; // Incline angle in degrees
  objectType: RollingObjectType;
  initialPosition: Vec2;
  initialVelocity: number; // Scalar initial velocity along the incline
}

export interface RollingState {
  position: Vec2;
  velocity: Vec2;
  acceleration: Vec2;
  rotationAngle: number;
  angularVelocity: number;
  angularAcceleration: number;
  time: number;
}

export const DEFAULT_ROLLING_PARAMS: RollingParams = {
  radius: 0.5,
  mass: 1.0,
  angle: 30,
  objectType: 'disk',
  initialPosition: { x: 0, y: 0 },
  initialVelocity: 0,
};

/**
 * Returns the β factor for I = β * m * R^2
 */
export function getInertiaFactor(type: RollingObjectType): number {
  switch (type) {
    case 'disk': return 0.5;
    case 'ring': return 1.0;
    case 'solid-sphere': return 0.4;
    case 'hollow-sphere': return 2 / 3;
    default: return 0.5;
  }
}

/**
 * Calculates the rolling state at time t using analytical solutions.
 * The coordinate system assumes the incline starts at initialPosition and goes down at 'angle'.
 */
export function getRollingState(t: number, params: RollingParams): RollingState {
  const { radius, angle, objectType, initialPosition, initialVelocity } = params;
  const theta = angle * DEG_TO_RAD;
  const beta = getInertiaFactor(objectType);

  // Acceleration along the incline: a = g sin(θ) / (1 + β)
  const a_mag = (g_EARTH * Math.sin(theta)) / (1 + beta);

  // Displacement along the incline: s = v0*t + 0.5*a*t^2
  const s = initialVelocity * t + 0.5 * a_mag * t * t;
  
  // Velocity along the incline: v = v0 + a*t
  const v_mag = initialVelocity + a_mag * t;

  // Direction vector along the incline (standard Cartesian: x-axis is horizontal)
  // Moving down an incline at angle theta means direction is (cos θ, -sin θ)
  const dir = { x: Math.cos(theta), y: -Math.sin(theta) };

  const acceleration = scale(dir, a_mag);
  const velocity = scale(dir, v_mag);
  const position = add(initialPosition, scale(dir, s));

  // Angular components (Rolling without slipping condition: v = ωR, a = αR, s = θR)
  const angularAcceleration = a_mag / radius;
  const angularVelocity = v_mag / radius;
  const rotationAngle = s / radius;

  return {
    position,
    velocity,
    acceleration,
    rotationAngle,
    angularVelocity,
    angularAcceleration,
    time: t,
  };
}
