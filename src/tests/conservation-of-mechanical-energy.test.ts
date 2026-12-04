import { describe, it, expect } from 'vitest';
import {
  calculateKineticEnergy,
  calculatePotentialEnergy,
  calculateTotalEnergy,
  calculateSpeedAtHeight,
  calculateHeightAtSpeed,
  calculateMaxHeight,
  getEnergyStateAtHeight,
  DEFAULT_MECHANICAL_ENERGY_PARAMS,
} from '../physics/mechanics/conservation-of-mechanical-energy';

describe('Conservation of Mechanical Energy', () => {
  it('calculates kinetic and potential energy correctly', () => {
    const mass = 2.0;
    const speed = 3.0;
    const height = 10.0;
    const gravity = 9.81;

    const kinetic = calculateKineticEnergy(mass, speed);
    const potential = calculatePotentialEnergy(mass, gravity, height);
    const total = calculateTotalEnergy(mass, speed, height, gravity);

    expect(kinetic).toBeCloseTo(9.0);
    expect(potential).toBeCloseTo(196.2);
    expect(total).toBeCloseTo(205.2);
  });

  it('calculates speed at target height using energy conservation', () => {
    const params = {
      mass: 2.0,
      gravity: 9.81,
      initialHeight: 10.0,
      initialSpeed: 0.0,
    };

    // At h = 0: v = sqrt(2 * g * h) = sqrt(2 * 9.81 * 10) = sqrt(196.2)
    const speedAtGround = calculateSpeedAtHeight(params, 0);
    expect(speedAtGround).toBeCloseTo(Math.sqrt(196.2));

    // At initial height h = 10: v = 0
    const speedAtTop = calculateSpeedAtHeight(params, 10);
    expect(speedAtTop).toBeCloseTo(0.0);

    // Beyond max height: speed should be 0
    const speedAboveTop = calculateSpeedAtHeight(params, 15);
    expect(speedAboveTop).toBe(0.0);
  });

  it('calculates maximum height reachable with initial upward velocity', () => {
    const params = {
      mass: 1.0,
      gravity: 9.8,
      initialHeight: 0.0,
      initialSpeed: 14.0,
    };

    // h_max = v^2 / (2 * g) = 196 / 19.6 = 10
    const maxHeight = calculateMaxHeight(params);
    expect(maxHeight).toBeCloseTo(10.0);
  });

  it('calculates height at a given target speed', () => {
    const params = {
      mass: 2.0,
      gravity: 9.81,
      initialHeight: 10.0,
      initialSpeed: 0.0,
    };

    const targetSpeed = Math.sqrt(98.1); // Speed corresponding to dropping 5m
    const height = calculateHeightAtSpeed(params, targetSpeed);
    expect(height).toBeCloseTo(5.0);
  });

  it('preserves total mechanical energy at various heights', () => {
    const params = DEFAULT_MECHANICAL_ENERGY_PARAMS; // mass: 2, g: 9.81, h0: 10, v0: 0
    const initialTotalEnergy = calculateTotalEnergy(
      params.mass,
      params.initialSpeed,
      params.initialHeight,
      params.gravity
    );

    const heights = [10.0, 7.5, 5.0, 2.5, 0.0];

    heights.forEach((h) => {
      const state = getEnergyStateAtHeight(params, h);
      expect(state.totalEnergy).toBeCloseTo(initialTotalEnergy);
      expect(state.kineticEnergy + state.potentialEnergy).toBeCloseTo(initialTotalEnergy);
    });
  });
});
