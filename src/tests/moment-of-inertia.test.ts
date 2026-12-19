import { describe, it, expect } from 'vitest';
import {
  calculateIcm,
  calculateParallelAxisI,
  stepMomentOfInertia,
  DEFAULT_MOMENT_OF_INERTIA_PARAMS,
} from '../physics/mechanics/moment-of-inertia';

describe('Moment of Inertia Physics Module', () => {
  it('calculates analytical I_cm correctly for geometric shapes', () => {
    // Solid disk: 0.5 * m * r^2 = 0.5 * 4 * (2^2) = 8
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'solid_disk', mass: 4, radius: 2 })
    ).toBeCloseTo(8);

    // Thin hoop: m * r^2 = 4 * (2^2) = 16
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'thin_hoop', mass: 4, radius: 2 })
    ).toBeCloseTo(16);

    // Solid sphere: (2/5) * m * r^2 = 0.4 * 5 * (3^2) = 18
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'solid_sphere', mass: 5, radius: 3 })
    ).toBeCloseTo(18);

    // Hollow sphere: (2/3) * m * r^2 = (2/3) * 6 * (3^2) = 36
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'hollow_sphere', mass: 6, radius: 3 })
    ).toBeCloseTo(36);

    // Rod at center: (1/12) * m * L^2 = (1/12) * 12 * (4^2) = 16
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'rod_center', mass: 12, length: 4 })
    ).toBeCloseTo(16);

    // Rod at end: (1/3) * m * L^2 = (1/3) * 12 * (4^2) = 64
    expect(
      calculateIcm({ ...DEFAULT_MOMENT_OF_INERTIA_PARAMS, shape: 'rod_end', mass: 12, length: 4 })
    ).toBeCloseTo(64);

    // Rectangular plate: (1/12) * m * (w^2 + h^2) = (1/12) * 12 * (3^2 + 4^2) = 25
    expect(
      calculateIcm({
        ...DEFAULT_MOMENT_OF_INERTIA_PARAMS,
        shape: 'rectangular_plate',
        mass: 12,
        width: 3,
        height: 4,
      })
    ).toBeCloseTo(25);
  });

  it('applies parallel axis theorem correctly: I = I_cm + M * d^2', () => {
    const I_cm = 10;
    const mass = 5;
    const distance = 3;
    // Expected I = 10 + 5 * (3^2) = 10 + 45 = 55
    const I_total = calculateParallelAxisI(I_cm, mass, distance);
    expect(I_total).toBeCloseTo(55);
  });

  it('computes angular acceleration from torque and moment of inertia', () => {
    const params = {
      ...DEFAULT_MOMENT_OF_INERTIA_PARAMS,
      shape: 'solid_disk' as const,
      mass: 4,
      radius: 2, // I_cm = 8
      offsetDistance: 0,
      appliedTorque: 16,
    };
    const state = stepMomentOfInertia(params, { omega: 0, theta: 0 }, 1.0);
    expect(state.I_total).toBeCloseTo(8);
    // alpha = torque / I_total = 16 / 8 = 2 rad/s^2
    expect(state.angularAcceleration).toBeCloseTo(2);
  });

  it('updates rotational kinematics (omega and theta) over time step', () => {
    const params = {
      ...DEFAULT_MOMENT_OF_INERTIA_PARAMS,
      shape: 'thin_hoop' as const,
      mass: 2,
      radius: 1, // I = 2
      offsetDistance: 0,
      appliedTorque: 4, // alpha = 2 rad/s^2
    };
    const dt = 0.5;
    const initial = { omega: 1.0, theta: 0.5 };
    const state = stepMomentOfInertia(params, initial, dt);

    // omega_new = omega_0 + alpha * dt = 1.0 + 2 * 0.5 = 2.0
    expect(state.angularVelocity).toBeCloseTo(2.0);
    // theta_new = theta_0 + omega_0 * dt + 0.5 * alpha * dt^2 = 0.5 + 1.0 * 0.5 + 0.5 * 2 * 0.25 = 1.25
    expect(state.angularPosition).toBeCloseTo(1.25);
  });

  it('calculates rotational kinetic energy and angular momentum accurately', () => {
    const params = {
      ...DEFAULT_MOMENT_OF_INERTIA_PARAMS,
      shape: 'solid_disk' as const,
      mass: 2,
      radius: 2, // I_cm = 0.5 * 2 * 4 = 4
      offsetDistance: 1, // I_total = 4 + 2 * 1^2 = 6
      appliedTorque: 0, // alpha = 0
    };
    const state = stepMomentOfInertia(params, { omega: 3, theta: 0 }, 1.0);

    expect(state.I_total).toBeCloseTo(6);
    expect(state.angularVelocity).toBeCloseTo(3);
    // L = I * omega = 6 * 3 = 18
    expect(state.angularMomentum).toBeCloseTo(18);
    // K_rot = 0.5 * I * omega^2 = 0.5 * 6 * 9 = 27
    expect(state.rotationalKineticEnergy).toBeCloseTo(27);
  });
});
