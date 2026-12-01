import { describe, it, expect } from 'vitest';
import {
  calculateKineticEnergy,
  calculateGravitationalPE,
  calculateElasticPE,
  getEnergyState,
  calculateFreeFallEnergyState,
  calculateSpeedFromEnergy,
  DEFAULT_ENERGY_PARAMS,
} from '../physics/mechanics/kinetic-and-potential-energy';

describe('Kinetic and Potential Energy Physics Module', () => {
  it('calculates kinetic energy correctly', () => {
    // KE = 0.5 * 2.0 * 3.0^2 = 9.0 J
    const ke = calculateKineticEnergy(2.0, 3.0);
    expect(ke).toBeCloseTo(9.0, 5);
  });

  it('calculates gravitational potential energy correctly', () => {
    // GPE = 2.0 * 9.81 * 10.0 = 196.2 J
    const gpe = calculateGravitationalPE(2.0, 10.0, 9.81);
    expect(gpe).toBeCloseTo(196.2, 5);
  });

  it('calculates elastic potential energy correctly', () => {
    // EPE = 0.5 * 50.0 * (0.4)^2 = 4.0 J
    const epe = calculateElasticPE(50.0, 0.4);
    expect(epe).toBeCloseTo(4.0, 5);
  });

  it('verifies mechanical energy conservation in free fall', () => {
    const params = { mass: 2.0, gravity: 9.81, springConstant: 0 };
    const h0 = 20;
    const v0 = 0;

    const stateAt0 = calculateFreeFallEnergyState(0, h0, v0, params);
    const stateAt1 = calculateFreeFallEnergyState(1, h0, v0, params);
    const stateAt1_5 = calculateFreeFallEnergyState(1.5, h0, v0, params);

    // Initial total energy is purely GPE = 2 * 9.81 * 20 = 392.4 J
    expect(stateAt0.totalEnergy).toBeCloseTo(392.4, 4);
    expect(stateAt1.totalEnergy).toBeCloseTo(392.4, 4);
    expect(stateAt1_5.totalEnergy).toBeCloseTo(392.4, 4);

    // Check trade-off between GPE and KE
    expect(stateAt1.gravitationalPE).toBeLessThan(stateAt0.gravitationalPE);
    expect(stateAt1.kineticEnergy).toBeGreaterThan(stateAt0.kineticEnergy);
  });

  it('calculates speed from total mechanical energy correctly', () => {
    const params = { mass: 2.0, gravity: 9.81, springConstant: 50.0 };
    const totalEnergy = 200.0;
    const height = 5.0; // GPE = 2 * 9.81 * 5 = 98.1 J
    const springDisplacement = 0; // EPE = 0

    // Remainder for KE = 200 - 98.1 = 101.9 J
    // v = sqrt(2 * 101.9 / 2) = sqrt(101.9) ≈ 10.09455
    const speed = calculateSpeedFromEnergy(totalEnergy, height, springDisplacement, params);
    const expectedSpeed = Math.sqrt((2 * (200.0 - 2.0 * 9.81 * 5.0)) / 2.0);
    expect(speed).toBeCloseTo(expectedSpeed, 5);
  });

  it('uses default parameters when getEnergyState is called with default fallback', () => {
    const state = getEnergyState(10, 5, 0.2);
    expect(state.kineticEnergy).toBeCloseTo(0.5 * DEFAULT_ENERGY_PARAMS.mass * 25, 5);
    expect(state.gravitationalPE).toBeCloseTo(DEFAULT_ENERGY_PARAMS.mass * DEFAULT_ENERGY_PARAMS.gravity * 10, 5);
    expect(state.elasticPE).toBeCloseTo(0.5 * DEFAULT_ENERGY_PARAMS.springConstant * 0.04, 5);
  });
});
