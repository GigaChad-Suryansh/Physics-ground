/**
 * Kinetic and Potential Energy
 *
 * Concepts:
 * 1. Kinetic Energy (KE): Energy of a body due to its motion.
 *    KE = 0.5 * m * v^2
 *
 * 2. Gravitational Potential Energy (GPE): Stored energy due to position in a gravitational field.
 *    GPE = m * g * h
 *
 * 3. Elastic Potential Energy (EPE): Stored energy in a stretched or compressed spring.
 *    EPE = 0.5 * k * x^2
 *
 * 4. Conservation of Mechanical Energy:
 *    E_total = KE + GPE + EPE
 *    In an ideal conservative system, E_total remains constant over time.
 *
 * Assumptions:
 * - Constant gravitational acceleration g.
 * - Ideal spring following Hooke's Law (no damping).
 * - Rigid point mass m > 0.
 */

export interface KineticPotentialParams {
  mass: number;             // Mass in kg (m > 0)
  gravity: number;          // Acceleration due to gravity in m/s^2 (g >= 0)
  springConstant: number;   // Spring constant in N/m (k >= 0)
}

export interface EnergyState {
  height: number;             // Height h in meters
  speed: number;              // Speed v in m/s
  springDisplacement: number; // Spring extension/compression x in meters
  kineticEnergy: number;      // KE = 0.5 * m * v^2
  gravitationalPE: number;    // GPE = m * g * h
  elasticPE: number;          // EPE = 0.5 * k * x^2
  totalEnergy: number;        // Total = KE + GPE + EPE
}

export const DEFAULT_ENERGY_PARAMS: KineticPotentialParams = {
  mass: 2.0,
  gravity: 9.81,
  springConstant: 50.0,
};

/**
 * Calculates kinetic energy KE = 0.5 * m * v^2
 */
export function calculateKineticEnergy(mass: number, speed: number): number {
  return 0.5 * mass * speed * speed;
}

/**
 * Calculates gravitational potential energy GPE = m * g * h
 */
export function calculateGravitationalPE(mass: number, height: number, gravity = 9.81): number {
  return mass * gravity * height;
}

/**
 * Calculates elastic potential energy EPE = 0.5 * k * x^2
 */
export function calculateElasticPE(springConstant: number, displacement: number): number {
  return 0.5 * springConstant * displacement * displacement;
}

/**
 * Calculates state containing individual energy components and total energy.
 */
export function getEnergyState(
  height: number,
  speed: number,
  springDisplacement: number,
  params: KineticPotentialParams = DEFAULT_ENERGY_PARAMS
): EnergyState {
  const kineticEnergy = calculateKineticEnergy(params.mass, speed);
  const gravitationalPE = calculateGravitationalPE(params.mass, height, params.gravity);
  const elasticPE = calculateElasticPE(params.springConstant, springDisplacement);
  const totalEnergy = kineticEnergy + gravitationalPE + elasticPE;

  return {
    height,
    speed,
    springDisplacement,
    kineticEnergy,
    gravitationalPE,
    elasticPE,
    totalEnergy,
  };
}

/**
 * Analytical free-fall motion state under gravity (ignoring air resistance).
 */
export function calculateFreeFallEnergyState(
  t: number,
  initialHeight: number,
  initialVelocity: number,
  params: KineticPotentialParams = DEFAULT_ENERGY_PARAMS
): EnergyState {
  const g = params.gravity;
  const discriminant = initialVelocity * initialVelocity + 2 * g * initialHeight;
  const tImpact = discriminant >= 0 ? (initialVelocity + Math.sqrt(discriminant)) / g : 0;

  let height: number;
  let speed: number;

  if (t <= tImpact && tImpact > 0) {
    height = initialHeight + initialVelocity * t - 0.5 * g * t * t;
    speed = Math.abs(initialVelocity - g * t);
  } else {
    height = 0;
    speed = Math.sqrt(Math.max(0, discriminant));
  }

  return getEnergyState(height, speed, 0, params);
}

/**
 * Solves for speed given total mechanical energy, current height, and spring displacement.
 */
export function calculateSpeedFromEnergy(
  totalEnergy: number,
  height: number,
  springDisplacement: number,
  params: KineticPotentialParams = DEFAULT_ENERGY_PARAMS
): number {
  const gpe = calculateGravitationalPE(params.mass, height, params.gravity);
  const epe = calculateElasticPE(params.springConstant, springDisplacement);
  const ke = totalEnergy - gpe - epe;
  if (ke <= 0) return 0;
  return Math.sqrt((2 * ke) / params.mass);
}
