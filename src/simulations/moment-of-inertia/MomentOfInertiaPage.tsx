import React, { useCallback, useRef, useState } from 'react';
import { Sliders, Gauge, Info } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { MONO, drawArrow, drawTag, fillGradient, glowDot } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  type ShapeType,
  type MomentOfInertiaParams,
  DEFAULT_MOMENT_OF_INERTIA_PARAMS,
  calculateIcm,
  calculateParallelAxisI,
  stepMomentOfInertia,
} from '../../physics/mechanics/moment-of-inertia';

const CANVAS_HEIGHT = 400;
const DT = 1 / 60;

const SHAPE_NAMES: Record<ShapeType, string> = {
  solid_disk: 'Solid Disk',
  thin_hoop: 'Thin Hoop',
  solid_sphere: 'Solid Sphere',
  hollow_sphere: 'Hollow Sphere',
  rod_center: 'Rod (Center)',
  rod_end: 'Rod (End)',
  rectangular_plate: 'Plate (Center)',
};

export const MomentOfInertiaPage: React.FC = () => {
  const [params, setParams] = useState<MomentOfInertiaParams>(DEFAULT_MOMENT_OF_INERTIA_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const motionRef = useRef({ omega: 0, theta: 0 });
  const [currentOmega, setCurrentOmega] = useState(0);
  const [currentTheta, setCurrentTheta] = useState(0);

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const nextTime = liveTime + dt;
      setLiveTime(nextTime);

      const res = stepMomentOfInertia(paramsRef.current, motionRef.current, dt);
      motionRef.current = { omega: res.angularVelocity, theta: res.angularPosition };
      setCurrentOmega(res.angularVelocity);
      setCurrentTheta(res.angularPosition);

      telemetry.push({
        time: nextTime,
        omega: res.angularVelocity,
        alpha: res.angularAcceleration,
        K_rot: res.rotationalKineticEnergy,
        L: res.angularMomentum,
      });
    },
    onReset: () => {
      setLiveTime(0);
      motionRef.current = { omega: 0, theta: 0 };
      setCurrentOmega(0);
      setCurrentTheta(0);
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

  const I_cm = calculateIcm(params);
  const I_total = calculateParallelAxisI(I_cm, params.mass, params.offsetDistance);
  const alpha = I_total > 0 ? params.appliedTorque / I_total : 0;
  const K_rot = 0.5 * I_total * currentOmega * currentOmega;
  const L = I_total * currentOmega;

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Dynamic scale (pixels per meter)
    const pxPerMeter = 120;

    // Draw reference grid crosshair
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, originY); ctx.lineTo(width, originY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(originX, 0); ctx.lineTo(originX, height); ctx.stroke();

    const shape = params.shape;
    const theta = currentTheta;
    const offsetPx = params.offsetDistance * pxPerMeter;

    // Pivot center vs CM center
    // Rotation axis is at origin (originX, originY)
    // CM is shifted by offsetPx along x axis when unrotated, or along radial line
    const pivotX = originX;
    const pivotY = originY;

    // Draw offset line if Parallel Axis Theorem applies
    if (params.offsetDistance > 0) {
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      const cmX = pivotX + offsetPx * Math.cos(theta);
      const cmY = pivotY + offsetPx * Math.sin(theta);
      ctx.lineTo(cmX, cmY);
      ctx.stroke();
      ctx.setLineDash([]);
      drawTag(ctx, `d = ${params.offsetDistance.toFixed(2)} m`, (pivotX + cmX) / 2, (pivotY + cmY) / 2 - 12, { color: '#f59e0b' });
    }

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(theta);

    const cmOffsetX = offsetPx;
    const cmOffsetY = 0;

    ctx.save();
    ctx.translate(cmOffsetX, cmOffsetY);

    // Draw Body based on shape
    if (shape === 'solid_disk' || shape === 'solid_sphere') {
      const rPx = Math.max(15, params.radius * pxPerMeter);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, rPx);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Radial marker line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(rPx, 0);
      ctx.stroke();
    } else if (shape === 'thin_hoop' || shape === 'hollow_sphere') {
      const rPx = Math.max(15, params.radius * pxPerMeter);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Spokes
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rPx, 0); ctx.lineTo(rPx, 0);
      ctx.moveTo(0, -rPx); ctx.lineTo(0, rPx);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(rPx, 0);
      ctx.stroke();
    } else if (shape === 'rod_center' || shape === 'rod_end') {
      const lenPx = Math.max(20, params.length * pxPerMeter);
      const thickness = 14;
      const startX = shape === 'rod_center' ? -lenPx / 2 : 0;

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(startX, -thickness / 2, lenPx, thickness);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.strokeRect(startX, -thickness / 2, lenPx, thickness);

      // Marker line along length
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX + lenPx, 0);
      ctx.stroke();
    } else if (shape === 'rectangular_plate') {
      const wPx = Math.max(20, params.width * pxPerMeter);
      const hPx = Math.max(20, params.height * pxPerMeter);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.fillRect(-wPx / 2, -hPx / 2, wPx, hPx);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(-wPx / 2, -hPx / 2, wPx, hPx);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(wPx / 2, 0);
      ctx.stroke();
    }

    // CM indicator dot
    glowDot(ctx, 0, 0, 4, '#ef4444', 8);

    ctx.restore(); // restore CM transform
    ctx.restore(); // restore pivot transform

    // Pivot axis point indicator
    glowDot(ctx, pivotX, pivotY, 6, '#10b981', 12);
    drawTag(ctx, 'Axis of Rotation', pivotX - 45, pivotY + 20, { color: '#10b981' });

    // Applied torque arc representation
    if (params.appliedTorque !== 0) {
      const torqueRadius = 50;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, torqueRadius, 0, Math.PI * 0.75, params.appliedTorque < 0);
      ctx.stroke();

      const endAngle = Math.PI * 0.75;
      const arrowX = pivotX + torqueRadius * Math.cos(endAngle);
      const arrowY = pivotY + torqueRadius * Math.sin(endAngle);
      const tangentAngle = endAngle + (params.appliedTorque > 0 ? Math.PI / 2 : -Math.PI / 2);
      drawArrow(
        ctx,
        arrowX,
        arrowY,
        arrowX + 15 * Math.cos(tangentAngle),
        arrowY + 15 * Math.sin(tangentAngle),
        '#ef4444',
        { width: 2, head: 8 }
      );
      drawTag(ctx, `τ = ${params.appliedTorque.toFixed(1)} N·m`, pivotX + 60, pivotY - 50, { color: '#ef4444' });
    }
  };

  const isRadiusShape = params.shape === 'solid_disk' || params.shape === 'thin_hoop' || params.shape === 'solid_sphere' || params.shape === 'hollow_sphere';
  const isRodShape = params.shape === 'rod_center' || params.shape === 'rod_end';
  const isPlateShape = params.shape === 'rectangular_plate';

  return (
    <LabLayout title="Moment of Inertia" category="Rotation, Gravitation, and Oscillations">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rotational Motion & Inertia Visualizer" icon={Gauge}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {(Object.keys(SHAPE_NAMES) as ShapeType[]).map((st) => (
                <button
                  key={st}
                  onClick={() => updateParam({ shape: st })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                    params.shape === st
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {SHAPE_NAMES[st]}
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Moment of inertia rotation simulation" />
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
              { label: 'I_cm', value: `${I_cm.toFixed(4)} kg·m²`, accent: 'sky' },
              { label: 'I_total', value: `${I_total.toFixed(4)} kg·m²`, accent: 'purple' },
              { label: 'α (accel)', value: `${alpha.toFixed(2)} rad/s²`, accent: 'amber' },
              { label: 'ω (velocity)', value: `${currentOmega.toFixed(2)} rad/s`, accent: 'emerald' },
              { label: 'Rotational K.E.', value: `${K_rot.toFixed(2)} J` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Rotational Dynamics Telemetry"
            series={[
              { key: 'omega', name: 'Angular Vel (ω)', color: '#10b981', unit: 'rad/s' },
              { key: 'alpha', name: 'Angular Acc (α)', color: '#f59e0b', unit: 'rad/s²', dashed: true },
              { key: 'K_rot', name: 'Rotational KE', color: '#38bdf8', unit: 'J', axis: 'right' },
            ]}
            xLabel="Time (s)"
            yLabel="rad/s, rad/s²"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Mass (M)"
                value={params.mass}
                min={0.1}
                max={10}
                step={0.1}
                unit="kg"
                onChange={(v) => updateParam({ mass: v })}
                accent="sky"
              />

              {isRadiusShape && (
                <Slider
                  label="Radius (R)"
                  value={params.radius}
                  min={0.1}
                  max={2}
                  step={0.05}
                  unit="m"
                  onChange={(v) => updateParam({ radius: v })}
                  accent="sky"
                />
              )}

              {isRodShape && (
                <Slider
                  label="Length (L)"
                  value={params.length}
                  min={0.2}
                  max={3}
                  step={0.1}
                  unit="m"
                  onChange={(v) => updateParam({ length: v })}
                  accent="sky"
                />
              )}

              {isPlateShape && (
                <>
                  <Slider
                    label="Width (w)"
                    value={params.width}
                    min={0.2}
                    max={2}
                    step={0.1}
                    unit="m"
                    onChange={(v) => updateParam({ width: v })}
                    accent="sky"
                  />
                  <Slider
                    label="Height (h)"
                    value={params.height}
                    min={0.2}
                    max={2}
                    step={0.1}
                    unit="m"
                    onChange={(v) => updateParam({ height: v })}
                    accent="sky"
                  />
                </>
              )}

              <Slider
                label="Parallel Axis Offset (d)"
                value={params.offsetDistance}
                min={0}
                max={1.5}
                step={0.05}
                unit="m"
                onChange={(v) => updateParam({ offsetDistance: v })}
                accent="purple"
                hint="Parallel Axis Theorem: I = I_cm + M * d²"
              />

              <Slider
                label="Applied Torque (τ)"
                value={params.appliedTorque}
                min={-20}
                max={20}
                step={0.5}
                unit="N·m"
                onChange={(v) => updateParam({ appliedTorque: v })}
                accent="amber"
              />
            </div>
          </Panel>

          <Panel title="Formulas & Physics" icon={Info}>
            <FormulaList
              formulas={[
                'I = \\sum m_i r_i^2 = \\int r^2 dm',
                'I_{\\text{parallel}} = I_{\\text{cm}} + M d^2',
                '\\tau = I \\alpha \\implies \\alpha = \\frac{\\tau}{I}',
                'K_{\\text{rot}} = \\frac{1}{2} I \\omega^2',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-sky-400">Moment of Inertia (I)</strong> quantifies an object's resistance to rotational acceleration around a given axis.
              </p>
              <p>
                <strong className="text-purple-400">Parallel Axis Theorem</strong> allows calculating the moment of inertia about any axis parallel to the center-of-mass axis: <code className="text-purple-300">I = I_cm + M*d²</code>.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default MomentOfInertiaPage;
