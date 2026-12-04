/**
 * Conservation of Mechanical Energy
 *
 * Concepts:
 * 1. Total Mechanical Energy (E): The sum of kinetic energy (K) and potential energy (U) in a system.
 *    E = K + U
 *
 * 2. Kinetic Energy (K): Energy associated with motion.
 *    K = (1/2) * m * v^2
 *
 * 3. Gravitational Potential Energy (U_g): Energy associated with height in a gravitational field.
 *    U_g = m * g * h
 *
 * 4. Principle of Conservation of Mechanical Energy:
 *    In an isolated system with only conservative forces:
 *    E_initial = E_final  =>  K_i + U_i = K_f + U_f
 *    (1/2)*m*v_i^2 + m*g*h_i = (1/2)*m*v_f^2 + m*g*h_f
 */

export interface MechanicalEnergyParams {
  mass: number; // kg
  gravity: number; // m/s^2
  initialHeight: number; // m
  initialSpeed: number; // m/s
}

export interface EnergyBreakdown {
  kineticEnergy: number;
  potentialEnergy: number;
  totalEnergy: number;
}

export interface MechanicalEnergyState extends EnergyBreakdown {
  height: number;
  speed: number;
}

export const DEFAULT_MECHANICAL_ENERGY_PARAMS: MechanicalEnergyParams = {
  mass: 2.0,
  gravity: 9.81,
  initialHeight: 10.0,
  initialSpeed: 0.0,
};

/**
 * Calculates kinetic energy K = (1/2) * m * v^2
 */
export function calculateKineticEnergy(mass: number, speed: number): number {
  return 0.5 * mass * speed * speed;
}

/**
 * Calculates gravitational potential energy U = m * g * h
 */
export function calculatePotentialEnergy(mass: number, gravity: number, height: number): number {
  return mass * gravity * height;
}

/**
 * Calculates total mechanical energy E = K + U
 */
export function calculateTotalEnergy(
  mass: number,
  speed: number,
  height: number,
  gravity: number
): number {
  return calculateKineticEnergy(mass, speed) + calculatePotentialEnergy(mass, gravity, height);
}

/**
 * Solves for speed at a given height using conservation of mechanical energy:
 * v_f = sqrt(v_i^2 + 2 * g * (h_i - h_f))
 * Returns 0 if target height exceeds maximum achievable height (where K < 0).
 */
export function calculateSpeedAtHeight(
  params: MechanicalEnergyParams,
  targetHeight: number
): number {
  const { mass, gravity, initialHeight, initialSpeed } = params;
  const initialEnergy = calculateTotalEnergy(mass, initialSpeed, initialHeight, gravity);
  const targetPotentialEnergy = calculatePotentialEnergy(mass, gravity, targetHeight);
  const remainingKinetic = initialEnergy - targetPotentialEnergy;

  if (remainingKinetic <= 0) {
    return 0;
  }

  return Math.sqrt((2 * remainingKinetic) / mass);
}

/**
 * Solves for height at a given speed using conservation of mechanical energy:
 * h_f = h_i + (v_i^2 - v_f^2) / (2 * g)
 */
export function calculateHeightAtSpeed(
  params: MechanicalEnergyParams,
  targetSpeed: number
): number {
  const { mass, gravity, initialHeight, initialSpeed } = params;
  const initialEnergy = calculateTotalEnergy(mass, initialSpeed, initialHeight, gravity);
  const targetKinetic = calculateKineticEnergy(mass, targetSpeed);
  const remainingPotential = initialEnergy - targetKinetic;

  if (remainingPotential <= 0) {
    return 0;
  }

  return remainingPotential / (mass * gravity);
}

/**
 * Solves for maximum height reachable by the object (where speed v = 0).
 * h_max = h_i + v_i^2 / (2 * g)
 */
export function calculateMaxHeight(params: MechanicalEnergyParams): number {
  const { mass, gravity, initialHeight, initialSpeed } = params;
  const initialEnergy = calculateTotalEnergy(mass, initialSpeed, initialHeight, gravity);
  return initialEnergy / (mass * gravity);
}

/**
 * Returns complete mechanical energy state for given height.
 */
export function getEnergyStateAtHeight(
  params: MechanicalEnergyParams,
  height: number
): MechanicalEnergyState {
  const { mass, gravity } = params;
  const speed = calculateSpeedAtHeight(params, height);
  const kineticEnergy = calculateKineticEnergy(mass, speed);
  const potentialEnergy = calculatePotentialEnergy(mass, gravity, height);

  return {
    height,
    speed,
    kineticEnergy,
    potentialEnergy,
    totalEnergy: kineticEnergy + potentialEnergy,
  };
}
