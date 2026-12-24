import React, { useCallback, useRef, useState } from 'react';
import { Sliders, Info, RotateCw } from 'lucide-react';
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
  getAngularState,
  getAngularDisplacement,
  DEFAULT_ANGULAR_PARAMS,
  type AngularParams,
} from '../../physics/mechanics/angular-velocity-and-angular-acceleration';

const CANVAS_HEIGHT = 400;
const DT = 1 / 60;

interface ExtendedParams extends AngularParams {
  radius: number; // radius r in meters
}

const DEFAULT_EXT_PARAMS: ExtendedParams = {
  ...DEFAULT_ANGULAR_PARAMS,
  radius: 1.5,
};

export const AngularVelocityAndAngularAccelerationPage: React.FC = () => {
  const [params, setParams] = useState<ExtendedParams>(DEFAULT_EXT_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const t = liveTime + dt;
      setLiveTime(t);

      const state = getAngularState(t, paramsRef.current);
      const totalDisp = getAngularDisplacement(t, paramsRef.current);

      telemetry.push({
        time: t,
        theta: state.theta,
        totalTheta: paramsRef.current.initialTheta + totalDisp,
        omega: state.omega,
        alpha: state.alpha,
      });
    },
    onReset: () => {
      setLiveTime(0);
      telemetry.clear();
    },
  });

  const updateParam = useCallback(
    (patch: Partial<ExtendedParams>) => {
      setParams((prev) => {
        const next = { ...prev, ...patch };
        paramsRef.current = next;
        return next;
      });
      reset();
    },
    [reset]
  );

  const currentState = getAngularState(liveTime, params);
  const totalDisplacement = getAngularDisplacement(liveTime, params);
  const totalTheta = params.initialTheta + totalDisplacement;
  const rpm = (currentState.omega * 60) / (2 * Math.PI);

  const tangentialVelocity = currentState.omega * params.radius;
  const tangentialAccel = currentState.alpha * params.radius;
  const centripetalAccel = Math.pow(currentState.omega, 2) * params.radius;

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2;
    const diskRadius = 120; // Canvas pixels for visual radius

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Visual grid background lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = originX % gridSize; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = originY % gridSize; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Concentric guide circles
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
    ctx.setLineDash([4, 4]);
    [diskRadius * 0.5, diskRadius, diskRadius * 1.3].forEach((r) => {
      ctx.beginPath();
      ctx.arc(originX, originY, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(originX - diskRadius * 1.5, originY);
    ctx.lineTo(originX + diskRadius * 1.5, originY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(originX, originY - diskRadius * 1.5);
    ctx.lineTo(originX, originY + diskRadius * 1.5);
    ctx.stroke();

    // Disk Body
    const diskGradient = ctx.createRadialGradient(originX, originY, 5, originX, originY, diskRadius);
    diskGradient.addColorStop(0, 'rgba(30, 41, 59, 0.9)');
    diskGradient.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
    ctx.fillStyle = diskGradient;
    ctx.beginPath();
    ctx.arc(originX, originY, diskRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spoke lines and radial tick marks
    const numSpokes = 12;
    for (let i = 0; i < numSpokes; i++) {
      const angle = currentState.theta + (i * 2 * Math.PI) / numSpokes;
      const cos = Math.cos(angle);
      const sin = -Math.sin(angle); // Screen Y inverted
      ctx.strokeStyle = i === 0 ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = i === 0 ? 3 : 1;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + cos * diskRadius, originY + sin * diskRadius);
      ctx.stroke();
    }

    // Zero-angle reference line (x-axis)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + diskRadius + 20, originY);
    ctx.stroke();
    ctx.setLineDash([]);
    drawTag(ctx, 'θ = 0', originX + diskRadius + 25, originY - 10, { color: '#fbbf24', font: `10px ${MONO}` });

    // Angle Arc
    const currentAngleNorm = currentState.theta;
    if (currentAngleNorm > 0.01) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      // Math.arc angles in canvas are clockwise, standard polar angle counter-clockwise
      ctx.arc(originX, originY, 35, 0, -currentAngleNorm, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const midAngle = currentAngleNorm / 2;
      const arcTagX = originX + Math.cos(midAngle) * 55;
      const arcTagY = originY - Math.sin(midAngle) * 55;
      drawTag(ctx, `θ=${currentAngleNorm.toFixed(2)} rad`, arcTagX, arcTagY, {
        color: '#38bdf8',
        font: `11px ${MONO}`,
      });
    }

    // Rotating Point on Disk Edge
    const px = originX + Math.cos(currentState.theta) * diskRadius;
    const py = originY - Math.sin(currentState.theta) * diskRadius;
    glowDot(ctx, px, py, 7, '#38bdf8', 12);

    // Tangential Velocity Vector Arrow (v_t perpendicular to radius)
    // Radius direction vector: (cos(theta), -sin(theta))
    // Tangential direction vector: (-sin(theta), -cos(theta)) for positive omega (CCW)
    if (Math.abs(currentState.omega) > 0.01) {
      const vDirX = -Math.sin(currentState.theta) * Math.sign(currentState.omega);
      const vDirY = -Math.cos(currentState.theta) * Math.sign(currentState.omega);
      const vLen = Math.min(Math.abs(currentState.omega) * 15, 80);
      drawArrow(ctx, px, py, px + vDirX * vLen, py + vDirY * vLen, '#10b981', { width: 3, head: 10 });
      drawTag(ctx, `v_t = ${Math.abs(tangentialVelocity).toFixed(2)} m/s`, px + vDirX * (vLen + 15), py + vDirY * (vLen + 15), {
        color: '#10b981',
        font: `11px ${MONO}`,
      });
    }

    // Centripetal Acceleration Vector Arrow (towards center)
    if (Math.abs(currentState.omega) > 0.1) {
      const acLen = Math.min(centripetalAccel * 5, 60);
      const acEndX = px - Math.cos(currentState.theta) * acLen;
      const acEndY = py + Math.sin(currentState.theta) * acLen;
      drawArrow(ctx, px, py, acEndX, acEndY, '#f43f5e', { width: 2, head: 8 });
    }

    // Rotational indicator arrow around disk center showing sign of omega
    if (Math.abs(currentState.omega) > 0.05) {
      const isCCW = currentState.omega > 0;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const rotR = diskRadius + 18;
      ctx.arc(originX, originY, rotR, -Math.PI / 4, Math.PI / 2, !isCCW);
      ctx.stroke();

      const tipAngle = isCCW ? Math.PI / 2 : -Math.PI / 4;
      const tipX = originX + Math.cos(tipAngle) * rotR;
      const tipY = originY - Math.sin(tipAngle) * rotR;
      const arrowDir = isCCW ? 0 : Math.PI;
      drawArrow(ctx, tipX - Math.cos(arrowDir) * 10, tipY - Math.sin(arrowDir) * 10, tipX, tipY, '#38bdf8', {
        width: 3,
        head: 8,
      });
    }

    // Center pivot dot
    glowDot(ctx, originX, originY, 5, '#fbbf24', 8);

    // Title / Overlay info
    drawTag(
      ctx,
      `ω = ${currentState.omega.toFixed(2)} rad/s | α = ${currentState.alpha.toFixed(2)} rad/s²`,
      15,
      25,
      { color: '#e2e8f0', bg: 'rgba(15, 23, 42, 0.85)', font: `12px ${MONO}` }
    );
  };

  return (
    <LabLayout title="Angular Velocity & Acceleration" category="Rotation, Gravitation, and Oscillations">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Rotational Kinematics Visualization" icon={RotateCw}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Angular velocity and acceleration simulation canvas" />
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
              { label: 'Angular Pos (θ)', value: `${currentState.theta.toFixed(2)} rad (${((currentState.theta * 180) / Math.PI).toFixed(1)}°)`, accent: 'sky' },
              { label: 'Angular Vel (ω)', value: `${currentState.omega.toFixed(2)} rad/s`, accent: 'emerald' },
              { label: 'Rot. Speed', value: `${rpm.toFixed(1)} RPM`, accent: 'purple' },
              { label: 'Angular Accel (α)', value: `${currentState.alpha.toFixed(2)} rad/s²`, accent: 'rose' },
              { label: 'Tangential Vel (v_t)', value: `${tangentialVelocity.toFixed(2)} m/s`, accent: 'cyan' },
              { label: 'Total Angle (Δθ)', value: `${totalTheta.toFixed(2)} rad`, accent: 'amber' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Rotational Telemetry over Time"
            series={[
              { key: 'omega', name: 'Angular Velocity (ω)', color: '#38bdf8', unit: 'rad/s' },
              { key: 'theta', name: 'Angle (θ)', color: '#10b981', unit: 'rad' },
              { key: 'alpha', name: 'Angular Accel (α)', color: '#f43f5e', unit: 'rad/s²', dashed: true },
            ]}
            xLabel="Time (s)"
            yLabel="Value"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="Kinematic Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Initial Angular Velocity (ω₀)"
                value={params.initialOmega}
                min={-10}
                max={10}
                step={0.5}
                unit="rad/s"
                onChange={(v) => updateParam({ initialOmega: v })}
                accent="sky"
              />

              <Slider
                label="Angular Acceleration (α)"
                value={params.angularAcceleration}
                min={-5}
                max={5}
                step={0.25}
                unit="rad/s²"
                onChange={(v) => updateParam({ angularAcceleration: v })}
                accent="rose"
              />

              <Slider
                label="Initial Angle (θ₀)"
                value={params.initialTheta}
                min={0}
                max={Number((2 * Math.PI).toFixed(2))}
                step={0.1}
                unit="rad"
                onChange={(v) => updateParam({ initialTheta: v })}
                accent="emerald"
              />

              <Slider
                label="Disk Radius (r)"
                value={params.radius}
                min={0.5}
                max={3.0}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ radius: v })}
                accent="amber"
              />
            </div>
          </Panel>

          <Panel title="Rotational Kinematics Equations" icon={Info}>
            <FormulaList
              formulas={[
                '\\omega(t) = \\omega_0 + \\alpha t',
                '\\theta(t) = \\theta_0 + \\omega_0 t + \\frac{1}{2}\\alpha t^2',
                '\\omega^2 = \\omega_0^2 + 2\\alpha \\Delta\\theta',
                'v_t = r\\omega, \\quad a_t = r\\alpha, \\quad a_c = \\omega^2 r',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-sky-400">Angular Velocity (ω)</strong> measures the speed of rotation in radians per second. Positive $\omega$ indicates counter-clockwise rotation.
              </p>
              <p>
                <strong className="text-rose-400">Angular Acceleration (α)</strong> measures the rate of change of angular velocity. When $\alpha$ and $\omega$ have the same sign, rotational speed increases.
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800">
                <em className="text-amber-400">Linear-Angular Connection:</em> A point on a rotating disk at distance $r$ from the axis moves with tangential speed $v_t = r\omega$ and experiences centripetal acceleration $a_c = \omega^2 r$.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default AngularVelocityAndAngularAccelerationPage;
