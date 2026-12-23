/**
 * Angular Velocity and Angular Acceleration
 *
 * Concepts:
 * 1. Angular Position (θ): The orientation of an object relative to a reference direction, measured in radians.
 *
 * 2. Angular Velocity (ω): The rate of change of angular position with respect to time.
 *    ω = dθ / dt
 *    Units: rad/s
 *
 * 3. Angular Acceleration (α): The rate of change of angular velocity with respect to time.
 *    α = dω / dt = d²θ / dt²
 *    Units: rad/s²
 *
 * 4. Kinematic Equations for Constant Angular Acceleration:
 *    θ(t) = θ₀ + ω₀t + ½αt²
 *    ω(t) = ω₀ + αt
 *    ω² = ω₀² + 2αΔθ
 *
 * 5. Relation to Linear Kinematics (at radius r):
 *    v_tangential = r * ω
 *    a_tangential = r * α
 *    a_centripetal = v²/r = ω²r
 */

export interface AngularParams {
  initialTheta: number;      // rad
  initialOmega: number;      // rad/s
  angularAcceleration: number; // rad/s²
}

export interface AngularState {
  theta: number; // rad
  omega: number; // rad/s
  alpha: number; // rad/s²
}

/**
 * Calculates the angular state at time t given initial conditions and constant acceleration.
 */
export function getAngularState(t: number, params: AngularParams): AngularState {
  const { initialTheta, initialOmega, angularAcceleration } = params;

  // θ(t) = θ₀ + ω₀t + ½αt²
  const theta = initialTheta + initialOmega * t + 0.5 * angularAcceleration * t * t;

  // ω(t) = ω₀ + αt
  const omega = initialOmega + angularAcceleration * t;

  return {
    theta: normalizeAngle(theta),
    omega,
    alpha: angularAcceleration,
  };
}

/**
 * Normalizes an angle to the range [0, 2π).
 */
export function normalizeAngle(angle: number): number {
  const twoPi = 2 * Math.PI;
  let normalized = angle % twoPi;
  if (normalized < 0) {
    normalized += twoPi;
  }
  return normalized;
}

/**
 * Calculates the total angular displacement (not normalized) over time t.
 */
export function getAngularDisplacement(t: number, params: AngularParams): number {
  const { initialOmega, angularAcceleration } = params;
  return initialOmega * t + 0.5 * angularAcceleration * t * t;
}

export const DEFAULT_ANGULAR_PARAMS: AngularParams = {
  initialTheta: 0,
  initialOmega: 1, // 1 rad/s
  angularAcceleration: 0.5, // 0.5 rad/s²
};
