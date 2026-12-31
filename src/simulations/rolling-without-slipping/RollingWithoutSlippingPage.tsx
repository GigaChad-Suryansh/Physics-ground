import React, { useCallback, useRef, useState } from 'react';
import { Sliders, Gauge, Info, Circle } from 'lucide-react';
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
import { magnitude } from '../../physics/vector';
import {
  getRollingState,
  DEFAULT_ROLLING_PARAMS,
  type RollingParams,
  type RollingObjectType,
} from '../../physics/mechanics/rolling-without-slipping';
import { DEG_TO_RAD } from '../../physics/constants';

const PX_PER_M = 80;
const DT = 1 / 60;

const OBJECT_TYPES: { id: RollingObjectType; label: string }[] = [
  { id: 'disk', label: 'Solid Disk' },
  { id: 'ring', label: 'Hollow Ring' },
  { id: 'solid-sphere', label: 'Solid Sphere' },
  { id: 'hollow-sphere', label: 'Hollow Sphere' },
];

export const RollingWithoutSlippingPage: React.FC = () => {
  const [params, setParams] = useState<RollingParams>({
    ...DEFAULT_ROLLING_PARAMS,
    initialPosition: { x: -3.5, y: 2 },
  });
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const t = liveTime + dt;
      setLiveTime(t);

      const state = getRollingState(t, paramsRef.current);
      
      telemetry.push({
        time: t,
        speed: magnitude(state.velocity),
        angularVelocity: state.angularVelocity,
        kineticEnergy: 0.5 * paramsRef.current.mass * Math.pow(magnitude(state.velocity), 2) * (1 + (paramsRef.current.objectType === 'disk' ? 0.5 : paramsRef.current.objectType === 'ring' ? 1.0 : paramsRef.current.objectType === 'solid-sphere' ? 0.4 : 2/3)),
      });
    },
    onReset: () => {
      setLiveTime(0);
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<RollingParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
    reset();
  }, [reset]);

  const currentState = getRollingState(liveTime, params);
  const currentSpeed = magnitude(currentState.velocity);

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

    // Incline
    const theta = params.angle * DEG_TO_RAD;
    const startX = originX + params.initialPosition.x * PX_PER_M;
    const startY = originY - (params.initialPosition.y - params.radius) * PX_PER_M;
    
    // Draw the ramp
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX - 100, startY + 100 * Math.tan(theta));
    const endX = startX + 10 * PX_PER_M;
    const endY = startY - 10 * PX_PER_M * (-Math.tan(theta));
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Fill under the ramp
    ctx.fillStyle = 'rgba(30, 41, 59, 0.3)';
    ctx.beginPath();
    ctx.moveTo(startX - 100, startY + 100 * Math.tan(theta));
    ctx.lineTo(endX, endY);
    ctx.lineTo(endX, height);
    ctx.lineTo(startX - 100, height);
    ctx.closePath();
    ctx.fill();

    // Rolling Object
    const objX = originX + currentState.position.x * PX_PER_M;
    const objY = originY - currentState.position.y * PX_PER_M;
    const objR = params.radius * PX_PER_M;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(objX, objY + objR, objR, objR * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Circle body
    ctx.save();
    ctx.translate(objX, objY);
    ctx.rotate(currentState.rotationAngle);
    
    ctx.beginPath();
    ctx.arc(0, 0, objR, 0, Math.PI * 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Fill based on type
    if (params.objectType === 'disk' || params.objectType === 'solid-sphere') {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.fill();
    }
    
    // Spoke to show rotation
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(objR, 0);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Center point
    glowDot(ctx, 0, 0, 3, '#38bdf8', 8);
    
    ctx.restore();

    // Velocity Vector
    if (currentSpeed > 0.01) {
      const vScale = 0.5;
      const vEndX = objX + currentState.velocity.x * PX_PER_M * vScale;
      const vEndY = objY - currentState.velocity.y * PX_PER_M * vScale;
      drawArrow(ctx, objX, objY, vEndX, vEndY, '#10b981', { width: 3, head: 10 });
      drawTag(ctx, `v = ${currentSpeed.toFixed(2)} m/s`, objX + 20, objY - 20, { color: '#10b981' });
    }
  };

  return (
    <LabLayout title="Rolling Without Slipping" category="Mechanics & Rotation">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rolling Visualization" icon={Circle}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {OBJECT_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => updateParam({ objectType: t.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    params.objectType === t.id
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={400} draw={draw} ariaLabel="Rolling without slipping simulation" />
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
              { label: 'Time', value: `${liveTime.toFixed(2)} s`, accent: 'sky' },
              { label: 'Velocity', value: `${currentSpeed.toFixed(2)} m/s`, accent: 'emerald' },
              { label: 'Angular Vel.', value: `${currentState.angularVelocity.toFixed(2)} rad/s`, accent: 'purple' },
              { label: 'Position', value: `(${currentState.position.x.toFixed(2)}, ${currentState.position.y.toFixed(2)}) m` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Rolling Dynamics"
            series={[
              { key: 'speed', name: 'Lin. Velocity (v)', color: '#10b981', unit: 'm/s' },
              { key: 'angularVelocity', name: 'Ang. Velocity (ω)', color: '#a855f7', unit: 'rad/s' },
            ]}
            xLabel="Time (s)"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="Simulation Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Incline Angle"
                value={params.angle}
                min={5}
                max={60}
                step={1}
                unit="°"
                onChange={(v) => updateParam({ angle: v })}
                accent="amber"
              />
              <Slider
                label="Radius"
                value={params.radius}
                min={0.2}
                max={1.0}
                step={0.05}
                unit="m"
                onChange={(v) => updateParam({ radius: v })}
                accent="sky"
              />
              <Slider
                label="Mass"
                value={params.mass}
                min={0.5}
                max={5.0}
                step={0.1}
                unit="kg"
                onChange={(v) => updateParam({ mass: v })}
                accent="emerald"
              />
            </div>
          </Panel>

          <Panel title="Physics Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'v = \\omega R \\quad \\text{(No-Slip Condition)}',
                'a = \\frac{g \\sin \\theta}{1 + \\beta} \\quad \\text{where } I = \\beta m R^2',
                'K = \\frac{1}{2} m v^2 + \\frac{1}{2} I \\omega^2',
                'K = \\frac{1}{2} m v^2 (1 + \\beta)',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                In <strong>rolling without slipping</strong>, the point of contact with the ground is momentarily at rest. This links translational and rotational motion.
              </p>
              <p>
                The <strong>Inertia Factor (β)</strong> determines how much energy goes into rotation versus translation:
              </p>
              <ul className="list-disc ml-4 space-y-1">
                <li>Solid Disk: β = 0.5</li>
                <li>Hollow Ring: β = 1.0</li>
                <li>Solid Sphere: β = 0.4</li>
                <li>Hollow Sphere: β = 0.67</li>
              </ul>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default RollingWithoutSlippingPage;
