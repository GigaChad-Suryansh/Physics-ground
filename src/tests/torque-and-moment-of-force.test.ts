import { describe, it, expect } from 'vitest';
import {
  calculateTorque,
  calculateTorqueFromAngle,
  calculateLeverArm,
  calculateAngularAcceleration,
  stepTorqueSimulation,
  DEFAULT_TORQUE_PARAMS,
  DEFAULT_TORQUE_STATE,
} from '../physics/mechanics/torque-and-moment-of-force';

describe('Torque and Moment of Force Physics Module', () => {
  it('calculates 2D torque correctly using cross product', () => {
    // Perpendicular force: r = (2, 0), F = (0, 10) => torque = 2 * 10 - 0 * 0 = 20 N·m
    const r = { x: 2, y: 0 };
    const force = { x: 0, y: 10 };
    const torque = calculateTorque(r, force);
    expect(torque).toBeCloseTo(20);
  });

  it('calculates torque using magnitude and angle', () => {
    // r = 2, F = 10, angle = 90 deg (pi/2) => torque = 20 N·m
    const torque90 = calculateTorqueFromAngle(2, 10, Math.PI / 2);
    expect(torque90).toBeCloseTo(20);

    // r = 2, F = 10, angle = 30 deg (pi/6) => torque = 20 * 0.5 = 10 N·m
    const torque30 = calculateTorqueFromAngle(2, 10, Math.PI / 6);
    expect(torque30).toBeCloseTo(10);
  });

  it('calculates lever arm correctly', () => {
    // torque = 20 N·m, forceMag = 10 N => lever arm = 2 m
    const leverArm = calculateLeverArm(20, 10);
    expect(leverArm).toBeCloseTo(2);

    // zero force handling
    expect(calculateLeverArm(0, 0)).toBe(0);
  });

  it('calculates angular acceleration from torque and moment of inertia', () => {
    // torque = 20 N·m, I = 5 kg·m² => alpha = 4 rad/s²
    const alpha = calculateAngularAcceleration(20, 5);
    expect(alpha).toBeCloseTo(4);

    // zero or invalid moment of inertia
    expect(calculateAngularAcceleration(20, 0)).toBe(0);
  });

  it('steps rotational simulation accurately', () => {
    const params = { ...DEFAULT_TORQUE_PARAMS }; // r=(2,0), force=(0,10), I=5 -> tau=20, alpha=4
    const state = { ...DEFAULT_TORQUE_STATE }; // angle=0, angularVelocity=0, angularAcceleration=0
    const dt = 0.5;

    const nextState = stepTorqueSimulation(state, params, dt);

    // alpha = 4 rad/s²
    expect(nextState.angularAcceleration).toBeCloseTo(4);

    // w_1 = w_0 + alpha * dt = 0 + 4 * 0.5 = 2 rad/s
    expect(nextState.angularVelocity).toBeCloseTo(2);

    // theta_1 = theta_0 + w_0 * dt + 0.5 * alpha * dt^2 = 0 + 0 + 0.5 * 4 * 0.25 = 0.5 rad
    expect(nextState.angle).toBeCloseTo(0.5);
  });

  it('handles negative and zero torque scenarios correctly', () => {
    // Parallel force vector: r = (2, 0), F = (5, 0) => torque = 0
    const r = { x: 2, y: 0 };
    const parallelForce = { x: 5, y: 0 };
    expect(calculateTorque(r, parallelForce)).toBeCloseTo(0);

    // Clockwise torque: r = (2, 0), F = (0, -10) => torque = -20
    const cwForce = { x: 0, y: -10 };
    expect(calculateTorque(r, cwForce)).toBeCloseTo(-20);
  });
});
