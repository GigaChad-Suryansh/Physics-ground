import { describe, it, expect } from 'vitest';
import {
  getShapeFactor,
  calculateMomentOfInertia,
  calculateKRot,
  calculateKTrans,
  calculateRotationalEnergy,
  calculateInclineSpeed,
  stepInclineRoll,
} from '../physics/mechanics/rotational-kinetic-energy';

describe('Rotational Kinetic Energy Physics Module', () => {
  it('calculates pure rotational kinetic energy correctly', () => {
    const I = 4.0;
    const omega = 5.0;
    // K_rot = 0.5 * I * omega^2 = 0.5 * 4 * 25 = 50 J
    const kRot = calculateKRot(I, omega);
    expect(kRot).toBeCloseTo(50.0);
  });

  it('computes shape factor and moment of inertia for standard shapes', () => {
    expect(getShapeFactor('solid_disk')).toBeCloseTo(0.5);
    expect(getShapeFactor('thin_hoop')).toBeCloseTo(1.0);
    expect(getShapeFactor('solid_sphere')).toBeCloseTo(0.4);
    expect(getShapeFactor('hollow_sphere')).toBeCloseTo(2 / 3);

    // Solid disk: m=2, r=3 => I = 0.5 * 2 * 9 = 9
    const diskI = calculateMomentOfInertia(2, 3, 'solid_disk');
    expect(diskI).toBeCloseTo(9.0);

    // Solid sphere: m=5, r=2 => I = 0.4 * 5 * 4 = 8
    const sphereI = calculateMomentOfInertia(5, 2, 'solid_sphere');
    expect(sphereI).toBeCloseTo(8.0);
  });

  it('calculates energy fractions for rolling without slipping', () => {
    // For rolling without slipping v = w * r.
    // Let r = 0.5, v = 5 => w = 10.
    // Solid disk: c = 0.5. K_rot fraction = c / (1 + c) = 0.5 / 1.5 = 1/3 ~ 0.3333
    const diskState = calculateRotationalEnergy({
      mass: 2,
      radius: 0.5,
      vLinear: 5,
      omega: 10,
      shape: 'solid_disk',
    });

    expect(diskState.kTrans).toBeCloseTo(25.0); // 0.5 * 2 * 25
    expect(diskState.kRot).toBeCloseTo(12.5);   // 0.5 * (0.5 * 2 * 0.25) * 100 = 0.5 * 0.25 * 100 = 12.5
    expect(diskState.kTotal).toBeCloseTo(37.5);
    expect(diskState.rotationalFraction).toBeCloseTo(1 / 3);
    expect(diskState.translationalFraction).toBeCloseTo(2 / 3);
  });

  it('calculates analytical incline final speed', () => {
    const h = 10;
    const g = 9.81;

    // Solid sphere c = 0.4: v = sqrt(2 * 9.81 * 10 / 1.4) = sqrt(196.2 / 1.4) = sqrt(140.142857) ~ 11.83819
    const sphereSpeed = calculateInclineSpeed(h, 'solid_sphere', g);
    expect(sphereSpeed).toBeCloseTo(11.83819, 4);

    // Thin hoop c = 1.0: v = sqrt(2 * 9.81 * 10 / 2.0) = sqrt(98.1) ~ 9.90454
    const hoopSpeed = calculateInclineSpeed(h, 'thin_hoop', g);
    expect(hoopSpeed).toBeCloseTo(9.90454, 4);

    // Sphere should be faster than hoop down the incline
    expect(sphereSpeed).toBeGreaterThan(hoopSpeed);
  });

  it('preserves mechanical energy during step numerical integration', () => {
    const params = {
      mass: 3,
      radius: 0.4,
      shape: 'solid_disk' as const,
      inclineAngleRad: Math.PI / 6, // 30 degrees
      height: 10,
    };
    const dt = 0.05;
    let state = { distance: 0, velocity: 0 };
    const initialPE = params.mass * 9.81 * params.height;

    // Step a few times
    for (let i = 0; i < 10; i++) {
      const nextState = stepInclineRoll(params, state, dt);
      state = { distance: nextState.distance, velocity: nextState.linearVelocity };
      // Kinematic stepping should conserve energy E = PE + K_trans + K_rot
      expect(nextState.totalEnergy).toBeCloseTo(initialPE, 2);
    }
  });
});
