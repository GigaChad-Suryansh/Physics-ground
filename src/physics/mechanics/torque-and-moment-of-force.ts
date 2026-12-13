/**
 * Torque and Moment of Force
 *
 * Concepts:
 * 1. Torque (Moment of Force, τ):
 *    The rotational equivalent of linear force.
 *    τ = r × F = |r| |F| sin(θ)
 *    In 2D, τ_z = r_x * F_y - r_y * F_x
 *
 * 2. Lever Arm (Perpendicular Distance, d):
 *    d = |r| sin(θ)
 *    τ = F * d
 *
 * 3. Rotational Dynamics (Newton's Second Law for Rotation):
 *    τ_net = I * α
 *    α = τ_net / I
 *    where I is the moment of inertia and α is angular acceleration.
 *
 * 4. Rotational Kinematics:
 *    ω(t) = ω_0 + α * t
 *    θ(t) = θ_0 + ω_0 * t + 0.5 * α * t^2
 */

import { Vec2, cross2D } from '../vector';

export interface TorqueParams {
  /** Force application point relative to pivot (m) */
  r: Vec2;
  /** Applied force vector (N) */
  force: Vec2;
  /** Moment of inertia around pivot (kg·m²) */
  momentOfInertia: number;
}

export interface TorqueState {
  angle: number;           // θ (rad)
  angularVelocity: number; // ω (rad/s)
  angularAcceleration: number; // α (rad/s²)
}

export const DEFAULT_TORQUE_PARAMS: TorqueParams = {
  r: { x: 2, y: 0 },
  force: { x: 0, y: 10 },
  momentOfInertia: 5,
};

export const DEFAULT_TORQUE_STATE: TorqueState = {
  angle: 0,
  angularVelocity: 0,
  angularAcceleration: 0,
};

/**
 * Calculates torque in 2D given position vector r relative to pivot and force vector F.
 * τ = r_x * F_y - r_y * F_x
 */
export function calculateTorque(r: Vec2, force: Vec2): number {
  return cross2D(r, force);
}

/**
 * Calculates magnitude of torque from magnitudes and angle between r and F.
 * τ = r * F * sin(θ)
 */
export function calculateTorqueFromAngle(rMag: number, forceMag: number, angleRad: number): number {
  return rMag * forceMag * Math.sin(angleRad);
}

/**
 * Calculates the lever arm (perpendicular distance d = r * sin(θ)) from torque and force magnitude.
 */
export function calculateLeverArm(torque: number, forceMag: number): number {
  if (forceMag === 0) return 0;
  return Math.abs(torque) / forceMag;
}

/**
 * Calculates angular acceleration given net torque and moment of inertia I.
 * α = τ / I
 */
export function calculateAngularAcceleration(torque: number, momentOfInertia: number): number {
  if (momentOfInertia <= 0) return 0;
  return torque / momentOfInertia;
}

/**
 * Performs numerical integration step for rotational motion over time interval dt.
 */
export function stepTorqueSimulation(
  state: TorqueState,
  params: TorqueParams,
  dt: number
): TorqueState {
  const torque = calculateTorque(params.r, params.force);
  const alpha = calculateAngularAcceleration(torque, params.momentOfInertia);
  const newAngularVelocity = state.angularVelocity + alpha * dt;
  const newAngle = state.angle + state.angularVelocity * dt + 0.5 * alpha * dt * dt;

  return {
    angle: newAngle,
    angularVelocity: newAngularVelocity,
    angularAcceleration: alpha,
  };
}
