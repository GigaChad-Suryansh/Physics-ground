/**
 * Moment of Inertia
 *
 * Concepts:
 * 1. Moment of Inertia (I): Rotational inertia measuring resistance to angular acceleration.
 *    I = ∑ m_i * r_i^2 (point masses) or ∫ r^2 dm (continuous bodies).
 *
 * 2. Standard Geometric Shapes (about central axis unless specified):
 *    - Solid Disk / Cylinder: I_cm = (1/2) * M * R^2
 *    - Thin Hoop / Ring: I_cm = M * R^2
 *    - Solid Sphere: I_cm = (2/5) * M * R^2
 *    - Hollow Thin Sphere: I_cm = (2/3) * M * R^2
 *    - Thin Rod (center): I_cm = (1/12) * M * L^2
 *    - Thin Rod (end): I = (1/3) * M * L^2
 *    - Rectangular Plate (center): I_cm = (1/12) * M * (width^2 + height^2)
 *
 * 3. Parallel Axis Theorem:
 *    I = I_cm + M * d^2
 *    where d is the distance from the center of mass axis to a parallel axis.
 *
 * 4. Rotational Dynamics:
 *    Torque τ = I * α  =>  α = τ / I
 *    Angular Momentum L = I * ω
 *    Rotational Kinetic Energy K_rot = 0.5 * I * ω^2
 */

export type ShapeType =
  | 'solid_disk'
  | 'thin_hoop'
  | 'solid_sphere'
  | 'hollow_sphere'
  | 'rod_center'
  | 'rod_end'
  | 'rectangular_plate';

export interface MomentOfInertiaParams {
  shape: ShapeType;
  mass: number;           // kg
  radius: number;         // m (for disks, hoops, spheres)
  length: number;         // m (for rods)
  width: number;          // m (for rectangular plate)
  height: number;         // m (for rectangular plate)
  offsetDistance: number; // m (d for parallel axis theorem)
  appliedTorque: number;  // N*m
}

export const DEFAULT_MOMENT_OF_INERTIA_PARAMS: MomentOfInertiaParams = {
  shape: 'solid_disk',
  mass: 2,
  radius: 0.5,
  length: 1,
  width: 1,
  height: 1,
  offsetDistance: 0,
  appliedTorque: 5,
};

export interface MomentOfInertiaState {
  I_cm: number;                // kg*m^2
  I_total: number;             // kg*m^2
  angularAcceleration: number;  // rad/s^2
  angularVelocity: number;     // rad/s
  angularPosition: number;     // rad
  rotationalKineticEnergy: number; // J
  angularMomentum: number;     // kg*m^2/s
}

/**
 * Calculates moment of inertia about center of mass for given shape parameters.
 */
export function calculateIcm(params: MomentOfInertiaParams): number {
  const { shape, mass, radius, length, width, height } = params;
  const m = Math.max(0, mass);
  const r = Math.max(0, radius);
  const l = Math.max(0, length);
  const w = Math.max(0, width);
  const h = Math.max(0, height);

  switch (shape) {
    case 'solid_disk':
      return 0.5 * m * r * r;
    case 'thin_hoop':
      return m * r * r;
    case 'solid_sphere':
      return (2 / 5) * m * r * r;
    case 'hollow_sphere':
      return (2 / 3) * m * r * r;
    case 'rod_center':
      return (1 / 12) * m * l * l;
    case 'rod_end':
      return (1 / 3) * m * l * l;
    case 'rectangular_plate':
      return (1 / 12) * m * (w * w + h * h);
    default:
      return 0;
  }
}

/**
 * Calculates total moment of inertia using Parallel Axis Theorem: I = I_cm + M * d^2
 */
export function calculateParallelAxisI(I_cm: number, mass: number, offsetDistance: number): number {
  const m = Math.max(0, mass);
  return I_cm + m * offsetDistance * offsetDistance;
}

/**
 * Computes complete rotational state given current parameters, time step, and initial motion state.
 */
export function stepMomentOfInertia(
  params: MomentOfInertiaParams,
  currentState: { omega: number; theta: number },
  dt: number
): MomentOfInertiaState {
  const I_cm = calculateIcm(params);
  const I_total = calculateParallelAxisI(I_cm, params.mass, params.offsetDistance);

  const alpha = I_total > 0 ? params.appliedTorque / I_total : 0;
  const newOmega = currentState.omega + alpha * dt;
  const newTheta = currentState.theta + currentState.omega * dt + 0.5 * alpha * dt * dt;

  const K_rot = 0.5 * I_total * newOmega * newOmega;
  const L = I_total * newOmega;

  return {
    I_cm,
    I_total,
    angularAcceleration: alpha,
    angularVelocity: newOmega,
    angularPosition: newTheta,
    rotationalKineticEnergy: K_rot,
    angularMomentum: L,
  };
}
