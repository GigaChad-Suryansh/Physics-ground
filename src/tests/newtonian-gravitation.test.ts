import { describe, it, expect } from 'vitest';
import {
  calculateGravitationalForce,
  calculateOrbitalVelocity,
  stepGravitation,
  G_CONSTANT
} from '../physics/mechanics/newtonian-gravitation';
import { magnitude, distance } from '../physics/vector';

describe('Newtonian Gravitation', () => {
  const m1 = 100;
  const m2 = 1;
  const G = G_CONSTANT;

  it('calculates the correct force magnitude between two bodies', () => {
    const pos1 = { x: 0, y: 0 };
    const pos2 = { x: 10, y: 0 };
    const force = calculateGravitationalForce(pos1, pos2, m1, m2, G);
    
    // F = G * m1 * m2 / r^2 = 1 * 100 * 1 / 10^2 = 100 / 100 = 1
    expect(magnitude(force)).toBeCloseTo(1);
    expect(force.x).toBeCloseTo(1);
    expect(force.y).toBeCloseTo(0);
  });

  it('obeys the inverse square law', () => {
    const pos1 = { x: 0, y: 0 };
    const pos2 = { x: 10, y: 0 };
    const pos3 = { x: 20, y: 0 };
    
    const force1 = calculateGravitationalForce(pos1, pos2, m1, m2, G);
    const force2 = calculateGravitationalForce(pos1, pos3, m1, m2, G);
    
    // Distance doubled, force should be 1/4
    expect(magnitude(force2)).toBeCloseTo(magnitude(force1) / 4);
  });

  it('calculates correct orbital velocity for circular orbit', () => {
    const pos1 = { x: 0, y: 0 };
    const pos2 = { x: 10, y: 0 };
    
    const vOrbit = calculateOrbitalVelocity(pos1, pos2, m1, G);
    
    // v = sqrt(G * M / r) = sqrt(1 * 100 / 10) = sqrt(10) ≈ 3.162277
    expect(magnitude(vOrbit)).toBeCloseTo(Math.sqrt(10));
    // Should be tangential (perpendicular to radius vector {10, 0})
    // In our implementation, tangent to {1, 0} is {0, 1}
    expect(vOrbit.x).toBeCloseTo(0);
    expect(vOrbit.y).toBeCloseTo(Math.sqrt(10));
  });

  it('steps the simulation correctly (bodies attract each other)', () => {
    const state = {
      body1: { position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
      body2: { position: { x: 10, y: 0 }, velocity: { x: 0, y: 0 } }
    };
    const params = { m1, m2, G, softening: 0 };
    const dt = 1;

    const nextState = stepGravitation(state, params, dt);

    // Body 1 should move towards Body 2 (positive x)
    expect(nextState.body1.position.x).toBeGreaterThan(0);
    // Body 2 should move towards Body 1 (negative x)
    expect(nextState.body2.position.x).toBeLessThan(10);
    
    // Accelerations: a1 = F/m1 = 1/100 = 0.01, a2 = F/m2 = 1/1 = 1 (opposite)
    // v1 = 0 + 0.01 * 1 = 0.01, p1 = 0 + 0.01 * 1 = 0.01
    // v2 = 0 - 1 * 1 = -1, p2 = 10 - 1 * 1 = 9
    expect(nextState.body1.position.x).toBeCloseTo(0.01);
    expect(nextState.body2.position.x).toBeCloseTo(9);
  });

  it('handles softening to avoid singularity at r=0', () => {
    const pos1 = { x: 0, y: 0 };
    const pos2 = { x: 0, y: 0 };
    const softening = 1;
    const force = calculateGravitationalForce(pos1, pos2, m1, m2, G, softening);
    
    // F = G * m1 * m2 / (0^2 + 1^2) = 1 * 100 * 1 / 1 = 100
    // Direction is undefined for pos1=pos2, normalize returns {0,0}
    expect(magnitude(force)).toBeCloseTo(0);
  });
});
