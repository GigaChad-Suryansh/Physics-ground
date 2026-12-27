import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Gauge, Info } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { drawArrow, drawTag, fillGradient, glowDot } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  type RollingBodyType,
  stepInclineRoll,
} from '../../physics/mechanics/rotational-kinetic-energy';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 80;
const DT = 1 / 60;

interface SimulationParams {
  mass: number;
  radius: number;
  shape: RollingBodyType;
  inclineAngleDeg: number;
  height: number;
}

const DEFAULT_PARAMS: SimulationParams = {
  mass: 2,
  radius: 0.3,
  shape: 'solid_disk',
  inclineAngleDeg: 15,
  height: 2.5,
};

export const RotationalKineticEnergyPage: React.FC = () => {
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const [motionState, setMotionState] = useState({ distance: 0, velocity: 0 });
  const motionStateRef = useRef(motionState);
  motionStateRef.current = motionState;

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const angleRad = (paramsRef.current.inclineAngleDeg * Math.PI) / 180;
      const res = stepInclineRoll(
        {
          mass: paramsRef.current.mass,
          radius: paramsRef.current.radius,
          shape: paramsRef.current.shape,
          inclineAngleRad: angleRad,
          height: paramsRef.current.height,
        },
        motionStateRef.current,
        dt
      );

      const t = liveTime + dt;
      setLiveTime(t);
      setMotionState({ distance: res.distance, velocity: res.linearVelocity });
      
      telemetry.push({
        time: t,
        kRot: res.kRot,
        kTrans: res.kTrans,
        pe: res.potentialEnergy,
        total: res.totalEnergy,
      });

      // Stop when it hits the bottom
      const sinTheta = Math.sin(angleRad);
      if (res.distance * sinTheta >= paramsRef.current.height) {
        pause();
      }
    },
    onReset: () => {
      setLiveTime(0);
      setMotionState({ distance: 0, velocity: 0 });
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<SimulationParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
    reset();
  }, [reset]);

  const angleRad = (params.inclineAngleDeg * Math.PI) / 180;
  
  // Current instantaneous physics for readouts
  const currentPhysics = useMemo(() => {
    return stepInclineRoll(
      {
        mass: params.mass,
        radius: params.radius,
        shape: params.shape,
        inclineAngleRad: angleRad,
        height: params.height,
      },
      motionState,
      0
    );
  }, [params, motionState, angleRad]);

  const draw: DrawFn = (ctx, width, height) => {
    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    const margin = 60;
    const groundY = height - margin;
    const startX = margin;
    
    const hPx = params.height * PX_PER_M;
    const wPx = hPx / Math.tan(angleRad);
    
    const topX = startX;
    const topY = groundY - hPx;
    const bottomX = startX + wPx;
    const bottomY = groundY;

    // Draw Incline
    ctx.strokeStyle = CANVAS_COLORS.gridStrong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(bottomX, bottomY);
    ctx.lineTo(topX, bottomY);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.4)';
    ctx.fill();

    // Ground line
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();

    // Object position
    const cosTheta = Math.cos(angleRad);
    const sinTheta = Math.sin(angleRad);
    const dPx = motionState.distance * PX_PER_M;
    
    // The center of the object is 'radius' distance perpendicular to the slope
    const rPx = params.radius * PX_PER_M;
    
    // Base position on the slope
    const baseX = topX + dPx * cosTheta;
    const baseY = topY + dPx * sinTheta;
    
    // Perpendicular offset (upwards)
    const centerX = baseX + rPx * sinTheta;
    const centerY = baseY - rPx * cosTheta;

    // Draw Rolling Object
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angleRad); // Align with slope coordinate system
    
    // Rotation angle: theta = s / r
    const rotation = motionState.distance / params.radius;
    ctx.rotate(rotation);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rPx, 0, Math.PI * 2);
    ctx.stroke();
    
    // Internal spoke to show rotation
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(rPx, 0);
    ctx.stroke();
    
    if (params.shape.includes('hoop') || params.shape.includes('hollow')) {
       ctx.beginPath();
       ctx.arc(0, 0, rPx * 0.85, 0, Math.PI * 2);
       ctx.setLineDash([4, 4]);
       ctx.stroke();
       ctx.setLineDash([]);
    } else {
       ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
       ctx.fill();
    }
    
    ctx.restore();

    // Tag and vectors
    drawTag(ctx, params.shape.replace('_', ' '), centerX, centerY - rPx - 15, { color: '#38bdf8' });
    
    if (motionState.velocity > 0) {
        const vScale = 0.3;
        const vx = motionState.velocity * PX_PER_M * vScale * cosTheta;
        const vy = motionState.velocity * PX_PER_M * vScale * sinTheta;
        drawArrow(ctx, centerX, centerY, centerX + vx, centerY + vy, '#10b981', { width: 3 });
    }

    glowDot(ctx, centerX, centerY, 4, '#38bdf8');
  };

  return (
    <LabLayout title="Rotational Kinetic Energy" category="Mechanics & Rotation">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rolling Down Incline" icon={Gauge}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {(['solid_disk', 'thin_hoop', 'solid_sphere', 'hollow_sphere'] as RollingBodyType[]).map((s) => (
                <button
                  key={s}
                  onClick={() => updateParam({ shape: s })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                    params.shape === s
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Rolling motion simulation" />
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
              { label: 'Rotational K.E.', value: `${currentPhysics.kRot.toFixed(1)} J`, accent: 'sky' },
              { label: 'Translational K.E.', value: `${currentPhysics.kTrans.toFixed(1)} J`, accent: 'emerald' },
              { label: 'Total Energy', value: `${currentPhysics.totalEnergy.toFixed(1)} J`, accent: 'purple' },
              { label: 'Velocity', value: `${currentPhysics.linearVelocity.toFixed(2)} m/s` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Energy Conversion"
            series={[
              { key: 'kRot', name: 'K_rot', color: '#0ea5e9', unit: 'J' },
              { key: 'kTrans', name: 'K_trans', color: '#10b981', unit: 'J' },
              { key: 'pe', name: 'Potential', color: '#f59e0b', unit: 'J' },
              { key: 'total', name: 'Total E', color: '#a855f7', unit: 'J', dashed: true },
            ]}
            xLabel="Time (s)"
            yLabel="Energy (J)"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Mass"
                value={params.mass}
                min={0.5}
                max={5}
                step={0.1}
                unit="kg"
                onChange={(v) => updateParam({ mass: v })}
                accent="sky"
              />
              <Slider
                label="Radius"
                value={params.radius}
                min={0.1}
                max={0.8}
                step={0.05}
                unit="m"
                onChange={(v) => updateParam({ radius: v })}
                accent="sky"
              />
              <Slider
                label="Incline Angle"
                value={params.inclineAngleDeg}
                min={5}
                max={40}
                step={1}
                unit="°"
                onChange={(v) => updateParam({ inclineAngleDeg: v })}
                accent="sky"
              />
               <Slider
                label="Start Height"
                value={params.height}
                min={1}
                max={4}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ height: v })}
                accent="sky"
              />
            </div>
          </Panel>

          <Panel title="Physics Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'K = \\frac{1}{2}mv^2 + \\frac{1}{2}I\\omega^2',
                'I = c \\cdot mR^2',
                'v = \\omega R \\quad (\\text{No slip})',
                'v_{final} = \\sqrt{\\frac{2gh}{1+c}}',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                When an object rolls without slipping, potential energy is converted into both <strong>translational</strong> and <strong>rotational</strong> kinetic energy.
              </p>
              <p>
                The <em>shape factor (c)</em> determines how much energy is "locked" in rotation:
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Solid Sphere: c = 0.4 (Fastest)</li>
                <li>Solid Disk: c = 0.5</li>
                <li>Hollow Sphere: c = 0.67</li>
                <li>Thin Hoop: c = 1.0 (Slowest)</li>
              </ul>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default RotationalKineticEnergyPage;
