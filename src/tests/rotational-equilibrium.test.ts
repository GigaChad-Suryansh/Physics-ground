import { describe, it, expect } from 'vitest';
import {
  calculateTorque,
  calculateMomentOfInertia,
  calculateEquilibriumState,
  calculateBalancingMass,
  DEFAULT_ROTATIONAL_EQUILIBRIUM_PARAMS,
  RotationalEquilibriumParams,
} from '../physics/mechanics/rotational-equilibrium';

describe('Rotational Equilibrium Physics Module', () => {
  it('calculates single force torque correctly given distance and angle', () => {
    // r = 3 - 1 = 2 m, F = 50 N, θ = 30 deg (π/6 rad) -> τ = 2 * 50 * 0.5 = 50 N·m
    const torque = calculateTorque(3, 1, 50, Math.PI / 6);
    expect(torque).toBeCloseTo(50, 4);
  });

  it('evaluates a perfectly balanced symmetric lever in rotational equilibrium', () => {
    const params: RotationalEquilibriumParams = {
      beamLength: 10,
      beamMass: 5,
      pivotPosition: 5,
      loads: [
        { id: '1', mass: 10, position: 2 },
        { id: '2', mass: 10, position: 8 },
      ],
      gravity: 9.81,
    };

    const state = calculateEquilibriumState(params);
    expect(state.netTorque).toBeCloseTo(0, 4);
    expect(state.isEquilibrium).toBe(true);
    expect(state.pivotReactionForce).toBeCloseTo(245.25, 2);
    expect(state.centerOfMass).toBeCloseTo(5.0, 4);
    expect(state.angularAcceleration).toBeCloseTo(0, 4);
  });

  it('calculates net torque, moment of inertia, and angular acceleration for unbalanced system', () => {
    const params: RotationalEquilibriumParams = {
      beamLength: 4,
      beamMass: 2,
      pivotPosition: 2,
      loads: [
        { id: '1', mass: 5, position: 0 },
        { id: '2', mass: 1, position: 4 },
      ],
      gravity: 9.81,
    };

    // I_beam = (1/12)*2*16 = 8/3; I_loads = 5*(-2)^2 + 1*(2)^2 = 20 + 4 = 24 -> I_total = 80/3 = 26.6667
    const I = calculateMomentOfInertia(params);
    expect(I).toBeCloseTo(80 / 3, 4);

    // netTorque = (-2)*(-5*9.81) + (2)*(-1*9.81) = 98.1 - 19.62 = 78.48 N·m
    const state = calculateEquilibriumState(params);
    expect(state.netTorque).toBeCloseTo(78.48, 2);
    expect(state.isEquilibrium).toBe(false);
    // α = τ / I = 78.48 / (80/3) = 2.943 rad/s^2
    expect(state.angularAcceleration).toBeCloseTo(2.943, 3);
  });

  it('accounts for beam weight torque when pivot is off-center', () => {
    const params: RotationalEquilibriumParams = {
      beamLength: 6,
      beamMass: 4,
      pivotPosition: 2,
      loads: [{ id: '1', mass: 2, position: 0 }],
      gravity: 10.0,
    };

    // Beam COM = 3 m, pivot = 2 m -> r_beam = 1 m, weight = 40 N downward -> τ_beam = 1 * -40 = -40 N·m
    // Load 1 at 0 m -> r_load = -2 m, weight = 20 N downward -> τ_load = -2 * -20 = +40 N·m
    // Net torque = 0 N·m
    const state = calculateEquilibriumState(params);
    expect(state.netTorque).toBeCloseTo(0, 4);
    expect(state.isEquilibrium).toBe(true);
  });

  it('determines the exact mass needed to balance an unbalanced beam', () => {
    const params: RotationalEquilibriumParams = {
      beamLength: 10,
      beamMass: 0,
      pivotPosition: 5,
      loads: [{ id: '1', mass: 15, position: 2 }],
      gravity: 9.81,
    };

    // Unbalanced torque = +441.45 N·m
    // Target position = 8 m (r = +3 m). Need 15 kg mass to produce τ = -441.45 N·m
    const balancingMass = calculateBalancingMass(8, params);
    expect(balancingMass).not.toBeNull();
    expect(balancingMass!).toBeCloseTo(15.0, 4);
  });

  it('uses default parameters fallback properly', () => {
    const state = calculateEquilibriumState(DEFAULT_ROTATIONAL_EQUILIBRIUM_PARAMS);
    expect(state.isEquilibrium).toBe(true);
    expect(state.centerOfMass).toBeCloseTo(5.0, 4);
  });
});
