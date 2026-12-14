import React, { useCallback, useRef, useState } from 'react';
import { Sliders, Gauge, Info } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { drawArrow, drawTag, fillGradient, glowDot, niceTicks } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  calculateTorque,
  calculateAngularAcceleration,
  stepTorqueSimulation,
  DEFAULT_TORQUE_PARAMS,
  DEFAULT_TORQUE_STATE,
  type TorqueParams,
  type TorqueState,
} from '../../physics/mechanics/torque-and-moment-of-force';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 80;
const DT = 1 / 60;

export const TorqueAndMomentOfForcePage: React.FC = () => {
  const [params, setParams] = useState<TorqueParams>(DEFAULT_TORQUE_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [simStateValues, setSimStateValues] = useState<TorqueState>(DEFAULT_TORQUE_STATE);
  const stateRef = useRef<TorqueState>(DEFAULT_TORQUE_STATE);
  stateRef.current = simStateValues;

  const [liveTime, setLiveTime] = useState(0);

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const nextTime = liveTime + dt;
      setLiveTime(nextTime);

      const nextState = stepTorqueSimulation(stateRef.current, paramsRef.current, dt);
      setSimStateValues(nextState);

      const torque = calculateTorque(paramsRef.current.r, paramsRef.current.force);

      telemetry.push({
        time: nextTime,
        angle: nextState.angle,
        angularVelocity: nextState.angularVelocity,
        angularAcceleration: nextState.angularAcceleration,
        torque,
      });
    },
    onReset: () => {
      setLiveTime(0);
      setSimStateValues(DEFAULT_TORQUE_STATE);
      stateRef.current = DEFAULT_TORQUE_STATE;
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<TorqueParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
  }, []);

  const torque = calculateTorque(params.r, params.force);
  const alpha = calculateAngularAcceleration(torque, params.momentOfInertia);

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const xTicks = niceTicks(-width / (2 * PX_PER_M), width / (2 * PX_PER_M), 10);
    const yTicks = niceTicks(-height / (2 * PX_PER_M), height / (2 * PX_PER_M), 8);

    xTicks.forEach((x) => {
      const sx = originX + x * PX_PER_M;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    });
    yTicks.forEach((y) => {
      const sy = originY - y * PX_PER_M;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    });

    // Pivot center indicator
    glowDot(ctx, originX, originY, 6, '#f59e0b', 12);
    drawTag(ctx, 'Pivot', originX - 35, originY + 20, { color: '#f59e0b' });

    // Current beam rotation angle
    const currentAngle = simStateValues.angle;

    // Beam end in unrotated coordinates: r = (params.r.x, params.r.y)
    // Rotated position vector r_rot
    const rx = params.r.x * Math.cos(currentAngle) - params.r.y * Math.sin(currentAngle);
    const ry = params.r.x * Math.sin(currentAngle) + params.r.y * Math.cos(currentAngle);

    const endX = originX + rx * PX_PER_M;
    const endY = originY - ry * PX_PER_M;

    // Draw rigid lever arm / beam
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Force application point dot
    glowDot(ctx, endX, endY, 6, '#38bdf8', 10);

    // Rotated force vector F_rot
    const fx = params.force.x * Math.cos(currentAngle) - params.force.y * Math.sin(currentAngle);
    const fy = params.force.x * Math.sin(currentAngle) + params.force.y * Math.cos(currentAngle);

    // Scale force vector visual length
    const fScale = 0.08;
    const forceEndX = endX + fx * PX_PER_M * fScale;
    const forceEndY = endY - fy * PX_PER_M * fScale;

    if (Math.hypot(fx, fy) > 0.01) {
      drawArrow(ctx, endX, endY, forceEndX, forceEndY, '#ef4444', { width: 3, head: 10 });
      drawTag(ctx, `F = ${Math.hypot(params.force.x, params.force.y).toFixed(1)} N`, forceEndX + 10, forceEndY - 10, { color: '#ef4444' });
    }

    // Torque value indicator tag near pivot
    drawTag(ctx, `τ = ${torque.toFixed(2)} N·m`, originX + 15, originY - 20, { color: '#10b981' });
  };

  return (
    <LabLayout title="Torque and Moment of Force" category="Rotation, Gravitation, and Oscillations">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rotational Motion Visualization" icon={Gauge}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Torque and moment of force simulation" />
            </div>

            <div className="mt-4">
              <SimulationControls
                state={simState}
                onPlay={play}
                onPause={pause}
                onReset={reset}
                onStep={step}
                onSpeedChange={setSpeed}
              />
            </div>
          </Panel>

          <ReadoutBar
            items={[
              { label: 'Torque (τ)', value: `${torque.toFixed(2)} N·m`, accent: 'emerald' },
              { label: 'Angular Accel (α)', value: `${alpha.toFixed(2)} rad/s²`, accent: 'sky' },
              { label: 'Angular Vel (ω)', value: `${simStateValues.angularVelocity.toFixed(2)} rad/s`, accent: 'amber' },
              { label: 'Angle (θ)', value: `${simStateValues.angle.toFixed(2)} rad`, accent: 'purple' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Rotational Dynamics Telemetry"
            series={[
              { key: 'torque', name: 'Torque (τ)', color: '#10b981', unit: 'N·m' },
              { key: 'angularVelocity', name: 'Angular Vel (ω)', color: '#f59e0b', unit: 'rad/s' },
              { key: 'angularAcceleration', name: 'Angular Accel (α)', color: '#38bdf8', unit: 'rad/s²', dashed: true },
            ]}
            xLabel="Time (s)"
            yLabel="Value"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Controls" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Lever Arm X (r_x)"
                value={params.r.x}
                min={-3}
                max={3}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ r: { ...params.r, x: v } })}
                accent="sky"
              />
              <Slider
                label="Lever Arm Y (r_y)"
                value={params.r.y}
                min={-3}
                max={3}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ r: { ...params.r, y: v } })}
                accent="sky"
              />
              <Slider
                label="Force X (F_x)"
                value={params.force.x}
                min={-20}
                max={20}
                step={1}
                unit="N"
                onChange={(v) => updateParam({ force: { ...params.force, x: v } })}
                accent="rose"
              />
              <Slider
                label="Force Y (F_y)"
                value={params.force.y}
                min={-20}
                max={20}
                step={1}
                unit="N"
                onChange={(v) => updateParam({ force: { ...params.force, y: v } })}
                accent="rose"
              />
              <Slider
                label="Moment of Inertia (I)"
                value={params.momentOfInertia}
                min={0.5}
                max={20}
                step={0.5}
                unit="kg·m²"
                onChange={(v) => updateParam({ momentOfInertia: v })}
                accent="purple"
              />
            </div>
          </Panel>

          <Panel title="Formulas & Physics" icon={Info}>
            <FormulaList
              formulas={[
                '\\tau = \\vec{r} \\times \\vec{F} = r_x F_y - r_y F_x',
                '\\tau = |r||F| \\sin(\\theta)',
                '\\tau_{net} = I \\alpha',
                '\\omega(t) = \\omega_0 + \\alpha t',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-emerald-400">Torque ($\tau$)</strong> measures the rotational force applied around an axis or pivot point.
              </p>
              <p>
                <strong className="text-purple-400">Moment of Inertia ($I$)</strong> represents rotational inertia—resistance to changes in angular speed.
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800 text-slate-300">
                $\alpha = \tau / I$: A larger torque creates faster angular acceleration, while greater rotational inertia reduces acceleration.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default TorqueAndMomentOfForcePage;
