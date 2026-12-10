/**
 * Centre of Mass and Balance
 *
 * Concepts:
 * 1. Center of Mass (CoM) for a system of point masses:
 *    R_cm = (1 / M) * sum(m_i * r_i)
 *    where M = sum(m_i) is the total mass.
 *
 * 2. Net Torque about a pivot point x_pivot along the horizontal axis:
 *    tau_net = sum( (x_i - x_pivot) * m_i * g )
 *
 * 3. Static Equilibrium / Balance Condition:
 *    System is in balance if x_cm == x_pivot (net torque = 0),
 *    or for a support base [xMin, xMax], if xMin <= x_cm <= xMax.
 */

import { Vec2 } from '../vector';

export interface MassObject {
  id?: string;
  mass: number; // in kg (must be >= 0)
  position: Vec2; // in meters
}

export interface SupportBase {
  xMin: number; // Left boundary of support base (m)
  xMax: number; // Right boundary of support base (m)
}

export interface CentreOfMassParams {
  objects: MassObject[];
  pivotX: number; // Pivot position along X axis (m)
  gravity: number; // Gravitational acceleration (m/s^2), default 9.81
  supportBase?: SupportBase;
}

export interface CentreOfMassState {
  totalMass: number;
  centerOfMass: Vec2;
  netTorque: number; // Net torque about pivotX (N*m)
  isBalanced: boolean;
  balanceStatus: 'balanced' | 'tipping_left' | 'tipping_right';
}

export const DEFAULT_CENTRE_OF_MASS_PARAMS: CentreOfMassParams = {
  objects: [
    { mass: 2, position: { x: -2, y: 0 } },
    { mass: 4, position: { x: 1, y: 0 } },
  ],
  pivotX: 0,
  gravity: 9.81,
};

/**
 * Calculates total mass of the system.
 */
export function calculateTotalMass(objects: MassObject[]): number {
  return objects.reduce((sum, obj) => sum + Math.max(0, obj.mass), 0);
}

/**
 * Calculates the center of mass vector for a set of point masses.
 * Returns (0, 0) if total mass is 0.
 */
export function calculateCentreOfMass(objects: MassObject[]): Vec2 {
  const totalMass = calculateTotalMass(objects);
  if (totalMass === 0) {
    return { x: 0, y: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  for (const obj of objects) {
    const m = Math.max(0, obj.mass);
    sumX += m * obj.position.x;
    sumY += m * obj.position.y;
  }

  return {
    x: sumX / totalMass,
    y: sumY / totalMass,
  };
}

/**
 * Calculates net torque around a pivot point x_pivot on the x-axis.
 * tau_net = sum((x_i - x_pivot) * m_i * g).
 * Positive value indicates right-heavy torque, negative indicates left-heavy torque.
 */
export function calculateNetTorque(
  objects: MassObject[],
  pivotX: number,
  gravity: number = 9.81
): number {
  return objects.reduce((torque, obj) => {
    const m = Math.max(0, obj.mass);
    return torque + (obj.position.x - pivotX) * m * gravity;
  }, 0);
}

/**
 * Computes full state of the system including center of mass, net torque, and balance status.
 */
export function computeCentreOfMassState(params: CentreOfMassParams): CentreOfMassState {
  const { objects, pivotX, gravity, supportBase } = params;
  const totalMass = calculateTotalMass(objects);
  const com = calculateCentreOfMass(objects);
  const netTorque = calculateNetTorque(objects, pivotX, gravity);

  let isBalanced = false;
  let balanceStatus: 'balanced' | 'tipping_left' | 'tipping_right' = 'balanced';

  if (supportBase) {
    if (com.x >= supportBase.xMin && com.x <= supportBase.xMax) {
      isBalanced = true;
      balanceStatus = 'balanced';
    } else if (com.x < supportBase.xMin) {
      isBalanced = false;
      balanceStatus = 'tipping_left';
    } else {
      isBalanced = false;
      balanceStatus = 'tipping_right';
    }
  } else {
    const tolerance = 1e-6;
    if (Math.abs(com.x - pivotX) <= tolerance) {
      isBalanced = true;
      balanceStatus = 'balanced';
    } else if (com.x < pivotX) {
      isBalanced = false;
      balanceStatus = 'tipping_left';
    } else {
      isBalanced = false;
      balanceStatus = 'tipping_right';
    }
  }

  return {
    totalMass,
    centerOfMass: com,
    netTorque,
    isBalanced,
    balanceStatus,
  };
}
