import { describe, it, expect } from 'vitest';
import { getRollingState, getInertiaFactor, DEFAULT_ROLLING_PARAMS } from '../physics/mechanics/rolling-without-slipping';
import { g_EARTH } from '../physics/constants';

describe('Rolling without slipping physics module', () => {
  it('returns correct inertia factors', () => {
    expect(getInertiaFactor('disk')).toBe(0.5);
    expect(getInertiaFactor('ring')).toBe(1.0);
    expect(getInertiaFactor('solid-sphere')).toBe(0.4);
    expect(getInertiaFactor('hollow-sphere')).toBeCloseTo(0.666667, 5);
  });

  it('computes accurate acceleration for a disk on 30 degree incline', () => {
    const params = { ...DEFAULT_ROLLING_PARAMS, angle: 30, objectType: 'disk' as const };
    const state = getRollingState(0, params);
    
    // a = g * sin(30) / (1 + 0.5) = 9.81 * 0.5 / 1.5 = 3.27
    const expectedA = (g_EARTH * 0.5) / 1.5;
    expect(state.acceleration.x).toBeCloseTo(expectedA * Math.cos(30 * Math.PI / 180), 5);
    expect(state.acceleration.y).toBeCloseTo(-expectedA * Math.sin(30 * Math.PI / 180), 5);
  });

  it('computes accurate rolling state over time', () => {
    const params = {
      ...DEFAULT_ROLLING_PARAMS,
      angle: 30,
      objectType: 'disk' as const,
      radius: 0.5,
      initialVelocity: 0
    };
    const t = 2.0;
    const state = getRollingState(t, params);

    const a_mag = (g_EARTH * 0.5) / 1.5; // 3.27
    const v_mag = a_mag * t; // 6.54
    const s = 0.5 * a_mag * t * t; // 6.54

    expect(state.time).toBe(t);
    expect(state.angularAcceleration).toBeCloseTo(a_mag / 0.5, 5);
    expect(state.angularVelocity).toBeCloseTo(v_mag / 0.5, 5);
    expect(state.rotationAngle).toBeCloseTo(s / 0.5, 5);
    
    const cos30 = Math.cos(30 * Math.PI / 180);
    const sin30 = Math.sin(30 * Math.PI / 180);
    
    expect(state.position.x).toBeCloseTo(s * cos30, 5);
    expect(state.position.y).toBeCloseTo(-s * sin30, 5);
    expect(state.velocity.x).toBeCloseTo(v_mag * cos30, 5);
    expect(state.velocity.y).toBeCloseTo(-v_mag * sin30, 5);
  });

  it('handles initial velocity correctly', () => {
    const params = {
      ...DEFAULT_ROLLING_PARAMS,
      angle: 0, // Horizontal
      objectType: 'disk' as const,
      initialVelocity: 10.0,
      radius: 2.0
    };
    const t = 1.0;
    const state = getRollingState(t, params);

    // If angle is 0, a = 0.
    expect(state.acceleration.x).toBeCloseTo(0, 5);
    expect(state.acceleration.y).toBeCloseTo(0, 5);
    expect(state.velocity.x).toBeCloseTo(10.0, 5);
    expect(state.position.x).toBeCloseTo(10.0, 5);
    expect(state.angularVelocity).toBeCloseTo(10.0 / 2.0, 5);
  });

  it('compares different object types', () => {
    const common = { ...DEFAULT_ROLLING_PARAMS, angle: 30, initialVelocity: 0 };
    const t = 1.0;
    
    const disk = getRollingState(t, { ...common, objectType: 'disk' });
    const ring = getRollingState(t, { ...common, objectType: 'ring' });
    const solidSphere = getRollingState(t, { ...common, objectType: 'solid-sphere' });

    // a_disk = g sin 30 / 1.5 = 0.333g
    // a_ring = g sin 30 / 2.0 = 0.25g
    // a_sphere = g sin 30 / 1.4 = 0.357g
    // So a_sphere > a_disk > a_ring
    
    expect(solidSphere.acceleration.x).toBeGreaterThan(disk.acceleration.x);
    expect(disk.acceleration.x).toBeGreaterThan(ring.acceleration.x);
  });
});
