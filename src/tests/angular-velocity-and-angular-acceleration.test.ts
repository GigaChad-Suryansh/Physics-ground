import { describe, it, expect } from 'vitest';
import {
  getAngularState,
  getAngularDisplacement,
  normalizeAngle,
  AngularParams
} from '../physics/mechanics/angular-velocity-and-angular-acceleration';

describe('Angular Velocity and Angular Acceleration', () => {
  const defaultParams: AngularParams = {
    initialTheta: 0,
    initialOmega: 1, // 1 rad/s
    angularAcceleration: 0, // No acceleration
  };

  it('calculates constant angular velocity correctly', () => {
    const t = 2; // seconds
    const state = getAngularState(t, defaultParams);

    expect(state.omega).toBe(1);
    expect(state.theta).toBeCloseTo(2);
    expect(state.alpha).toBe(0);
  });

  it('calculates constant angular acceleration correctly', () => {
    const params: AngularParams = {
      initialTheta: 0,
      initialOmega: 1,
      angularAcceleration: 0.5,
    };
    const t = 2;
    const state = getAngularState(t, params);

    // ω = ω₀ + αt = 1 + 0.5 * 2 = 2 rad/s
    expect(state.omega).toBe(2);
    // θ = θ₀ + ω₀t + ½αt² = 0 + 1 * 2 + 0.5 * 0.5 * 2² = 2 + 0.5 * 2 = 3 rad
    expect(state.theta).toBeCloseTo(3);
    expect(state.alpha).toBe(0.5);
  });

  it('normalizes angles correctly', () => {
    expect(normalizeAngle(2 * Math.PI)).toBeCloseTo(0);
    expect(normalizeAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(normalizeAngle(-Math.PI / 2)).toBeCloseTo(1.5 * Math.PI);
  });

  it('calculates angular displacement correctly', () => {
    const params: AngularParams = {
      initialTheta: 1,
      initialOmega: 2,
      angularAcceleration: 1,
    };
    const t = 3;
    // Δθ = ω₀t + ½αt² = 2 * 3 + 0.5 * 1 * 3² = 6 + 4.5 = 10.5
    const displacement = getAngularDisplacement(t, params);
    expect(displacement).toBeCloseTo(10.5);

    const state = getAngularState(t, params);
    // θ = θ₀ + Δθ = 1 + 10.5 = 11.5
    // 11.5 % (2π) ≈ 11.5 % 6.283 ≈ 5.216
    expect(state.theta).toBeCloseTo(normalizeAngle(11.5));
  });

  it('handles negative angular velocity and acceleration', () => {
    const params: AngularParams = {
      initialTheta: 0,
      initialOmega: -1,
      angularAcceleration: -0.5,
    };
    const t = 2;
    const state = getAngularState(t, params);

    // ω = -1 + (-0.5) * 2 = -2 rad/s
    expect(state.omega).toBe(-2);
    // θ = 0 + (-1) * 2 + 0.5 * (-0.5) * 2² = -2 - 1 = -3 rad
    // -3 + 2π ≈ -3 + 6.283 = 3.283
    expect(state.theta).toBeCloseTo(normalizeAngle(-3));
  });
});
