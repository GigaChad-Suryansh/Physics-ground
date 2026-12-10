import { describe, it, expect } from 'vitest';
import {
  calculateTotalMass,
  calculateCentreOfMass,
  calculateNetTorque,
  computeCentreOfMassState,
  DEFAULT_CENTRE_OF_MASS_PARAMS,
} from '../physics/mechanics/centre-of-mass-and-balance';

describe('Centre of Mass and Balance Physics Model', () => {
  it('calculates total mass correctly', () => {
    const objects = [
      { mass: 3, position: { x: -1, y: 0 } },
      { mass: 5, position: { x: 2, y: 1 } },
    ];
    expect(calculateTotalMass(objects)).toBeCloseTo(8);
  });

  it('calculates 1D center of mass and balance condition', () => {
    // m1 = 2 kg at x = -2, m2 = 4 kg at x = 1
    // Total mass = 6 kg
    // CoM x = (2*(-2) + 4*1) / 6 = 0 / 6 = 0
    const com = calculateCentreOfMass(DEFAULT_CENTRE_OF_MASS_PARAMS.objects);
    expect(com.x).toBeCloseTo(0);
    expect(com.y).toBeCloseTo(0);

    const state = computeCentreOfMassState(DEFAULT_CENTRE_OF_MASS_PARAMS);
    expect(state.isBalanced).toBe(true);
    expect(state.balanceStatus).toBe('balanced');
    expect(state.netTorque).toBeCloseTo(0);
  });

  it('calculates 2D center of mass correctly', () => {
    const objects = [
      { mass: 1, position: { x: 0, y: 0 } },
      { mass: 2, position: { x: 3, y: 6 } },
      { mass: 1, position: { x: 1, y: 2 } },
    ];
    // Total mass = 4
    // CoM x = (1*0 + 2*3 + 1*1) / 4 = 7 / 4 = 1.75
    // CoM y = (1*0 + 2*6 + 1*2) / 4 = 14 / 4 = 3.5
    const com = calculateCentreOfMass(objects);
    expect(com.x).toBeCloseTo(1.75);
    expect(com.y).toBeCloseTo(3.5);
  });

  it('calculates net torque and detects tipping direction', () => {
    const objects = [
      { mass: 10, position: { x: -3, y: 0 } }, // left heavy
      { mass: 2, position: { x: 2, y: 0 } },
    ];
    const pivotX = 0;
    const gravity = 9.81;

    // Torque = (-3 - 0)*10*9.81 + (2 - 0)*2*9.81 = -30*9.81 + 4*9.81 = -26 * 9.81 = -255.06
    const torque = calculateNetTorque(objects, pivotX, gravity);
    expect(torque).toBeCloseTo(-255.06);

    const state = computeCentreOfMassState({ objects, pivotX, gravity });
    expect(state.isBalanced).toBe(false);
    expect(state.balanceStatus).toBe('tipping_left');
  });

  it('evaluates stability with support base', () => {
    const objects = [
      { mass: 5, position: { x: 1.5, y: 2 } },
    ];
    const supportBase = { xMin: -1.0, xMax: 2.0 };

    // CoM is at x = 1.5, which is inside [-1.0, 2.0]
    const stateBalanced = computeCentreOfMassState({
      objects,
      pivotX: 0,
      gravity: 9.81,
      supportBase,
    });
    expect(stateBalanced.isBalanced).toBe(true);
    expect(stateBalanced.balanceStatus).toBe('balanced');

    // Move object to x = 2.5 (outside support base -> tipping right)
    const objects2 = [{ mass: 5, position: { x: 2.5, y: 2 } }];
    const stateTipping = computeCentreOfMassState({
      objects: objects2,
      pivotX: 0,
      gravity: 9.81,
      supportBase,
    });
    expect(stateTipping.isBalanced).toBe(false);
    expect(stateTipping.balanceStatus).toBe('tipping_right');
  });

  it('handles zero mass edge case gracefully', () => {
    const com = calculateCentreOfMass([]);
    expect(com.x).toBe(0);
    expect(com.y).toBe(0);

    const totalMass = calculateTotalMass([]);
    expect(totalMass).toBe(0);
  });
});
