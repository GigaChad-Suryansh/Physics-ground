/**
 * Rotational Kinetic Energy
 *
 * Concepts:
 * 1. Pure Rotational Kinetic Energy (K_rot):
 *    K_rot = 0.5 * I * ω^2
 *    where I is moment of inertia (kg·m²) and ω is angular velocity (rad/s).
 *
 * 2. Rolling Motion (Kinetic Energy Partitioning):
 *    For a rigid body rolling without slipping (v = ω * R):
 *    K_trans = 0.5 * m * v^2
 *    K_rot   = 0.5 * I * ω^2 = 0.5 * c * m * v^2   (where c = I / (m * R^2) is shape factor)
 *    K_total = K_trans + K_rot = 0.5 * m * v^2 * (1 + c)
 *
 * 3. Rotational Energy Fraction:
 *    f_rot = K_rot / K_total = c / (1 + c)
 *    f_trans = K_trans / K_total = 1 / (1 + c)
 *
 * 4. Rolling Down an Incline (Height h, gravity g):
 *    Potential Energy m*g*h converted to kinetic energy:
 *    v_final = sqrt( 2 * g * h / (1 + c) )
 *    ω_final = v_final / R
 */

export type RollingBodyType = 'solid_disk' | 'thin_hoop' | 'solid_sphere' | 'hollow_sphere';

export interface RotationalEnergyParams {
  mass: number;           // kg
  radius: number;         // m
  omega: number;          // rad/s
  vLinear: number;        // m/s (translational velocity)
  shape: RollingBodyType;
}

export const DEFAULT_ROTATIONAL_ENERGY_PARAMS: RotationalEnergyParams = {
  mass: 2,
  radius: 0.5,
  omega: 10,
  vLinear: 5,
  shape: 'solid_disk',
};

export interface RotationalEnergyState {
  I: number;                      // Moment of inertia (kg*m^2)
  c: number;                      // Shape factor ratio I / (m * R^2)
  kRot: number;                   // Rotational kinetic energy (J)
  kTrans: number;                 // Translational kinetic energy (J)
  kTotal: number;                 // Total kinetic energy (J)
  rotationalFraction: number;     // Ratio K_rot / K_total
  translationalFraction: number;  // Ratio K_trans / K_total
}

export interface InclineRollState {
  distance: number;               // Distance down the incline (m)
  linearVelocity: number;         // m/s
  angularVelocity: number;        // rad/s
  kRot: number;                   // J
  kTrans: number;                 // J
  potentialEnergy: number;        // J
  totalEnergy: number;            // J
}

/**
 * Returns the dimensionless shape factor ratio c = I / (m * R^2) for standard geometry.
 */
export function getShapeFactor(shape: RollingBodyType): number {
  switch (shape) {
    case 'solid_disk':
      return 0.5;
    case 'thin_hoop':
      return 1.0;
    case 'solid_sphere':
      return 0.4;
    case 'hollow_sphere':
      return 2 / 3;
  }
}

/**
 * Calculates moment of inertia I = c * m * R^2.
 */
export function calculateMomentOfInertia(mass: number, radius: number, shape: RollingBodyType): number {
  const m = Math.max(0, mass);
  const r = Math.max(0, radius);
  return getShapeFactor(shape) * m * r * r;
}

/**
 * Calculates rotational kinetic energy K_rot = 0.5 * I * ω^2.
 */
export function calculateKRot(I: number, omega: number): number {
  return 0.5 * Math.max(0, I) * omega * omega;
}

/**
 * Calculates translational kinetic energy K_trans = 0.5 * m * v^2.
 */
export function calculateKTrans(mass: number, v: number): number {
  return 0.5 * Math.max(0, mass) * v * v;
}

/**
 * Calculates complete rotational and translational energy state.
 */
export function calculateRotationalEnergy(params: RotationalEnergyParams): RotationalEnergyState {
  const m = Math.max(0, params.mass);
  const r = Math.max(0, params.radius);
  const c = getShapeFactor(params.shape);
  const I = c * m * r * r;

  const kRot = calculateKRot(I, params.omega);
  const kTrans = calculateKTrans(m, params.vLinear);
  const kTotal = kRot + kTrans;

  const rotationalFraction = kTotal > 0 ? kRot / kTotal : 0;
  const translationalFraction = kTotal > 0 ? kTrans / kTotal : 0;

  return {
    I,
    c,
    kRot,
    kTrans,
    kTotal,
    rotationalFraction,
    translationalFraction,
  };
}

/**
 * Calculates speed at the bottom of an incline of height h for rolling without slipping.
 * v = sqrt(2 * g * h / (1 + c))
 */
export function calculateInclineSpeed(h: number, shape: RollingBodyType, g = 9.81): number {
  if (h <= 0) return 0;
  const c = getShapeFactor(shape);
  return Math.sqrt((2 * g * h) / (1 + c));
}

/**
 * Advances a rolling object down an incline of angle (in radians) over step dt.
 */
export function stepInclineRoll(
  params: { mass: number; radius: number; shape: RollingBodyType; inclineAngleRad: number; height: number },
  currentState: { distance: number; velocity: number },
  dt: number,
  g = 9.81
): InclineRollState {
  const m = Math.max(0, params.mass);
  const r = Math.max(0, params.radius);
  const c = getShapeFactor(params.shape);
  const I = c * m * r * r;

  const sinTheta = Math.sin(params.inclineAngleRad);
  const acceleration = (g * sinTheta) / (1 + c);

  const newVel = currentState.velocity + acceleration * dt;
  const newDist = currentState.distance + currentState.velocity * dt + 0.5 * acceleration * dt * dt;
  const omega = r > 0 ? newVel / r : 0;

  const kTrans = 0.5 * m * newVel * newVel;
  const kRot = 0.5 * I * omega * omega;

  const currentHeight = Math.max(0, params.height - newDist * sinTheta);
  const pe = m * g * currentHeight;

  return {
    distance: newDist,
    linearVelocity: newVel,
    angularVelocity: omega,
    kRot,
    kTrans,
    potentialEnergy: pe,
    totalEnergy: kRot + kTrans + pe,
  };
}
