import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Gauge, Info, RotateCw } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { fillGradient, glowDot, niceTicks } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  DEFAULT_MOMENT_OF_INERTIA_PARAMS,
  calculateIcm,
  calculateParallelAxisI,
  stepMomentOfInertia,
  type MomentOfInertiaParams,
  type ShapeType,
} from '../../physics/mechanics/moment-of-inertia';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 100;
const DT = 1 / 60;

export const MomentOfInertiaPage: React.FC = () => {
  const [params, setParams] = useState<MomentOfInertiaParams>(DEFAULT_MOMENT_OF_INERTIA_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [motionState, setMotionState] = useState({ omega: 0, theta: 0 });
  const motionStateRef = useRef(motionState);
  motionStateRef.current = motionState;

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const next = stepMomentOfInertia(paramsRef.current, motionStateRef.current, dt);
      
      const newMotion = {
        omega: next.angularVelocity,
        theta: next.angularPosition,
      };
      setMotionState(newMotion);
      motionStateRef.current = newMotion;

      telemetry.push({
        time: telemetry.data.length * DT,
        omega: next.angularVelocity,
        alpha: next.angularAcceleration,
        energy: next.rotationalKineticEnergy,
      });
    },
    onReset: () => {
      setMotionState({ omega: 0, theta: 0 });
      motionStateRef.current = { omega: 0, theta: 0 };
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<MomentOfInertiaParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
    reset();
  }, [reset]);

  const currentState = useMemo(() => {
    const I_cm = calculateIcm(params);
    const I_total = calculateParallelAxisI(I_cm, params.mass, params.offsetDistance);
    return {
      I_cm,
      I_total,
      ...motionState,
      alpha: I_total > 0 ? params.appliedTorque / I_total : 0,
      energy: 0.5 * I_total * motionState.omega * motionState.omega,
    };
  }, [params, motionState]);

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const xTicks = niceTicks(-width / (2 * PX_PER_M), width / (2 * PX_PER_M), 10);
    const yTicks = niceTicks(-height / (2 * PX_PER_M), height / (2 * PX_PER_M), 8);

    xTicks.forEach(x => {
      const sx = originX + x * PX_PER_M;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, height); ctx.stroke();
    });
    yTicks.forEach(y => {
      const sy = originY - y * PX_PER_M;
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(width, sy); ctx.stroke();
    });

    // Rotation Axis (Pivot)
    const pivotX = originX;
    const pivotY = originY;

    // Offset center of mass
    const cmX = pivotX + params.offsetDistance * PX_PER_M;
    const cmY = pivotY;

    ctx.save();
    // Rotate around pivot
    ctx.translate(pivotX, pivotY);
    ctx.rotate(motionState.theta);
    ctx.translate(-pivotX, -pivotY);

    // Draw the shape centered at CM
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 3;

    const r = params.radius * PX_PER_M;
    const l = params.length * PX_PER_M;
    const w = params.width * PX_PER_M;
    const h = params.height * PX_PER_M;

    ctx.beginPath();
    switch (params.shape) {
      case 'solid_disk':
      case 'thin_hoop':
      case 'solid_sphere':
      case 'hollow_sphere':
        ctx.arc(cmX, cmY, r, 0, Math.PI * 2);
        if (params.shape !== 'thin_hoop' && params.shape !== 'hollow_sphere') ctx.fill();
        ctx.stroke();
        // Reference line to see rotation
        ctx.beginPath();
        ctx.moveTo(cmX, cmY);
        ctx.lineTo(cmX + r, cmY);
        ctx.stroke();
        break;
      case 'rod_center':
      case 'rod_end':
        ctx.rect(cmX - l / 2, cmY - 5, l, 10);
        ctx.fill();
        ctx.stroke();
        break;
      case 'rectangular_plate':
        ctx.rect(cmX - w / 2, cmY - h / 2, w, h);
        ctx.fill();
        ctx.stroke();
        break;
    }

    // Center of mass dot
    glowDot(ctx, cmX, cmY, 4, '#fbbf24', 8);
    
    ctx.restore();

    // Pivot dot
    glowDot(ctx, pivotX, pivotY, 6, '#f43f5e', 10);
  };

  const shapes: { id: ShapeType; label: string }[] = [
    { id: 'solid_disk', label: 'Solid Disk' },
    { id: 'thin_hoop', label: 'Thin Hoop' },
    { id: 'solid_sphere', label: 'Solid Sphere' },
    { id: 'rod_center', label: 'Rod (Center)' },
    { id: 'rectangular_plate', label: 'Plate' },
  ];

  return (
    <LabLayout title="Moment of Inertia" category="Rotation & Rigid Bodies">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rotational Visualization" icon={RotateCw}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {shapes.map((s) => (
                <button
                  key={s.id}
                  onClick={() => updateParam({ shape: s.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    params.shape === s.id
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Moment of inertia simulation" />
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
              { label: 'I (Total)', value: `${currentState.I_total.toFixed(4)} kg·m²`, accent: 'sky' },
              { label: 'Ang. Accel.', value: `${currentState.alpha.toFixed(2)} rad/s²`, accent: 'emerald' },
              { label: 'Ang. Vel.', value: `${currentState.omega.toFixed(2)} rad/s`, accent: 'amber' },
              { label: 'Rot. Energy', value: `${currentState.energy.toFixed(2)} J`, accent: 'purple' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Rotational Dynamics"
            series={[
              { key: 'omega', name: 'Ang. Velocity', color: '#fbbf24', unit: 'rad/s' },
              { key: 'alpha', name: 'Ang. Accel', color: '#10b981', unit: 'rad/s²' },
              { key: 'energy', name: 'Rot. Energy', color: '#a855f7', unit: 'J', axis: 'right' },
            ]}
            xLabel="Time (steps)"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Mass"
                value={params.mass}
                min={0.1}
                max={10}
                step={0.1}
                unit="kg"
                onChange={(v) => updateParam({ mass: v })}
                accent="sky"
              />
              {(params.shape.includes('disk') || params.shape.includes('hoop') || params.shape.includes('sphere')) && (
                <Slider
                  label="Radius"
                  value={params.radius}
                  min={0.1}
                  max={2}
                  step={0.1}
                  unit="m"
                  onChange={(v) => updateParam({ radius: v })}
                  accent="sky"
                />
              )}
              {params.shape.includes('rod') && (
                <Slider
                  label="Length"
                  value={params.length}
                  min={0.5}
                  max={4}
                  step={0.1}
                  unit="m"
                  onChange={(v) => updateParam({ length: v })}
                  accent="sky"
                />
              )}
              {params.shape === 'rectangular_plate' && (
                <>
                  <Slider
                    label="Width"
                    value={params.width}
                    min={0.2}
                    max={3}
                    step={0.1}
                    unit="m"
                    onChange={(v) => updateParam({ width: v })}
                    accent="sky"
                  />
                  <Slider
                    label="Height"
                    value={params.height}
                    min={0.2}
                    max={3}
                    step={0.1}
                    unit="m"
                    onChange={(v) => updateParam({ height: v })}
                    accent="sky"
                  />
                </>
              )}
              <Slider
                label="Offset (Parallel Axis)"
                value={params.offsetDistance}
                min={0}
                max={2}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ offsetDistance: v })}
                accent="amber"
                hint="Distance from rotation axis to Center of Mass"
              />
              <Slider
                label="Applied Torque"
                value={params.appliedTorque}
                min={-10}
                max={10}
                step={0.5}
                unit="N·m"
                onChange={(v) => updateParam({ appliedTorque: v })}
                accent="emerald"
              />
            </div>
          </Panel>

          <Panel title="Physics Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'I = \\sum m_i r_i^2',
                'I = I_{cm} + Md^2 \\quad \\text{(Parallel Axis)}',
                '\\tau = I \\alpha \\Rightarrow \\alpha = \\frac{\\tau}{I}',
                'K_{rot} = \\frac{1}{2} I \\omega^2',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-sky-400">Moment of Inertia (I)</strong> represents an object's resistance to rotational acceleration. It depends not only on mass, but how that mass is distributed relative to the axis of rotation.
              </p>
              <p>
                The <strong className="text-amber-400">Parallel Axis Theorem</strong> allows us to calculate the moment of inertia about any axis parallel to an axis through the center of mass.
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800">
                Try increasing the <em className="text-amber-400">Offset</em> to see how much harder it becomes to rotate the same object!
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default MomentOfInertiaPage;
