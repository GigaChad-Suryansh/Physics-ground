import { describe, it, expect } from 'vitest';
import {
  calculateMomentum,
  calculateImpulse,
  resolveCollision1D,
  simulateCollision,
  DEFAULT_COLLISION_PARAMS,
} from '../physics/mechanics/momentum-impulse-and-collisions';

describe('Momentum, Impulse, and Collisions Physics Module', () => {
  it('calculates momentum correctly', () => {
    const p = calculateMomentum(3.0, { x: 4.0, y: -2.0 });
    expect(p.x).toBeCloseTo(12.0);
    expect(p.y).toBeCloseTo(-6.0);
  });

  it('calculates impulse correctly', () => {
    const J = calculateImpulse({ x: 10.0, y: -5.0 }, 0.5);
    expect(J.x).toBeCloseTo(5.0);
    expect(J.y).toBeCloseTo(-2.5);
  });

  it('resolves 1D elastic collision correctly', () => {
    // m1 = 2, v1 = 5; m2 = 3, v2 = -2; e = 1
    // p_initial = 2*5 + 3*(-2) = 10 - 6 = 4
    // v1' = (4 + 3*1*(-2 - 5)) / 5 = (4 - 21) / 5 = -17 / 5 = -3.4
    // v2' = (4 + 2*1*(5 - (-2))) / 5 = (4 + 14) / 5 = 18 / 5 = 3.6
    const res = resolveCollision1D(2, 5, 3, -2, 1.0);
    expect(res.v1Final).toBeCloseTo(-3.4);
    expect(res.v2Final).toBeCloseTo(3.6);
  });

  it('resolves 1D perfectly inelastic collision correctly', () => {
    // e = 0 -> v1' = v2' = (m1v1 + m2v2)/(m1+m2) = 4 / 5 = 0.8
    const res = resolveCollision1D(2, 5, 3, -2, 0.0);
    expect(res.v1Final).toBeCloseTo(0.8);
    expect(res.v2Final).toBeCloseTo(0.8);
  });

  it('conserves momentum in simulated 2D collision', () => {
    const result = simulateCollision(DEFAULT_COLLISION_PARAMS);
    expect(result.momentumFinal.x).toBeCloseTo(result.momentumInitial.x);
    expect(result.momentumFinal.y).toBeCloseTo(result.momentumInitial.y);
  });

  it('conserves kinetic energy in elastic collision (restitution = 1)', () => {
    const result = simulateCollision({
      mass1: 2.0,
      mass2: 2.0,
      velocity1: { x: 4.0, y: 0 },
      velocity2: { x: 0.0, y: 0 },
      restitution: 1.0,
    });
    expect(result.kineticEnergyFinal).toBeCloseTo(result.kineticEnergyInitial);
  });
});
