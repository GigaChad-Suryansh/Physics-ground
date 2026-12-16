/**
 * Rotational Equilibrium
 *
 * Concepts:
 * 1. Torque (τ): Rotational effect of force about a pivot point.
 *    τ = r × F = r * F * sin(θ)
 *    Counter-clockwise (CCW) torque is defined as positive; clockwise (CW) is negative.
 *
 * 2. Rotational Equilibrium Condition:
 *    Στ = 0 (Net torque about any pivot axis equals zero).
 *
 * 3. Translational Equilibrium Condition:
 *    ΣF = 0 (Net force acting on the body equals zero).
 *
 * 4. Center of Mass & Beam Weight:
 *    Uniform beam weight acts at its center of mass (x = L / 2).
 */

export interface Load {
  id: string;
  mass: number; // Load mass in kg
  position: number; // Distance from left end of beam (m)
}

export interface RotationalEquilibriumParams {
  beamLength: number; // Beam length L (m)
  beamMass: number; // Beam mass M (kg)
  pivotPosition: number; // Pivot position x_p (m)
  loads: Load[]; // Point mass loads on the beam
  gravity: number; // Acceleration due to gravity (m/s^2)
}

export interface RotationalEquilibriumState {
  netTorque: number; // Net torque around pivot (N·m)
  isEquilibrium: boolean; // Whether net torque is virtually zero
  pivotReactionForce: number; // Upward reaction force at pivot (N)
  centerOfMass: number; // Overall center of mass position (m)
  angularAcceleration: number; // Angular acceleration α (rad/s^2)
}

export const DEFAULT_ROTATIONAL_EQUILIBRIUM_PARAMS: RotationalEquilibriumParams = {
  beamLength: 10,
  beamMass: 5,
  pivotPosition: 5,
  loads: [
    { id: 'load1', mass: 10, position: 2 },
    { id: 'load2', mass: 10, position: 8 },
  ],
  gravity: 9.81,
};

/**
 * Calculates torque for a force applied at position around pivot.
 */
export function calculateTorque(
  forcePosition: number,
  pivotPosition: number,
  forceMagnitude: number,
  angle: number = Math.PI / 2
): number {
  const r = forcePosition - pivotPosition;
  return r * forceMagnitude * Math.sin(angle);
}

/**
 * Calculates moment of inertia of uniform beam + loads about pivot.
 */
export function calculateMomentOfInertia(params: RotationalEquilibriumParams): number {
  const { beamLength, beamMass, pivotPosition, loads } = params;
  const dCom = pivotPosition - beamLength / 2;
  const I_beam = (1 / 12) * beamMass * Math.pow(beamLength, 2) + beamMass * Math.pow(dCom, 2);
  const I_loads = loads.reduce((sum, load) => {
    const r = load.position - pivotPosition;
    return sum + load.mass * Math.pow(r, 2);
  }, 0);
  return I_beam + I_loads;
}

/**
 * Calculates the current rotational equilibrium state.
 */
export function calculateEquilibriumState(
  params: RotationalEquilibriumParams,
  tolerance: number = 1e-4
): RotationalEquilibriumState {
  const { beamLength, beamMass, pivotPosition, loads, gravity } = params;

  // Downward force from loads creates torque τ = (x - pivot) * (-m * g)
  const torqueLoads = loads.reduce((sum, load) => {
    return sum + (load.position - pivotPosition) * (-load.mass * gravity);
  }, 0);

  // Torque from beam mass at L/2
  const torqueBeam = (beamLength / 2 - pivotPosition) * (-beamMass * gravity);

  const netTorque = torqueLoads + torqueBeam;
  const isEquilibrium = Math.abs(netTorque) < tolerance;

  const totalMass = beamMass + loads.reduce((sum, l) => sum + l.mass, 0);
  const pivotReactionForce = totalMass * gravity;

  const totalMoment =
    beamMass * (beamLength / 2) + loads.reduce((sum, l) => sum + l.mass * l.position, 0);
  const centerOfMass = totalMass > 0 ? totalMoment / totalMass : beamLength / 2;

  const I = calculateMomentOfInertia(params);
  const angularAcceleration = I > 0 ? netTorque / I : 0;

  return {
    netTorque,
    isEquilibrium,
    pivotReactionForce,
    centerOfMass,
    angularAcceleration,
  };
}

/**
 * Calculates mass needed at targetPosition to achieve rotational equilibrium (netTorque = 0).
 */
export function calculateBalancingMass(
  targetPosition: number,
  params: RotationalEquilibriumParams
): number | null {
  const { pivotPosition, gravity } = params;
  if (targetPosition === pivotPosition || gravity === 0) {
    return null;
  }
  const state = calculateEquilibriumState(params);
  // Required torque to balance: τ_req = -netTorque
  // τ_req = (targetPos - pivotPos) * (-m * gravity)
  // m = netTorque / ((targetPos - pivotPos) * gravity)
  const requiredMass = state.netTorque / ((targetPosition - pivotPosition) * gravity);
  return requiredMass >= 0 ? requiredMass : null;
}
