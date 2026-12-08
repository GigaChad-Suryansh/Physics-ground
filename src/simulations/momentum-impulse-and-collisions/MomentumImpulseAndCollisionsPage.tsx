import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Activity, Info } from 'lucide-react';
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
import { resolveCollision1D } from '../../physics/mechanics/momentum-impulse-and-collisions';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 50;
const DT = 1 / 60;

interface SimParams {
  m1: number;
  m2: number;
  v1: number;
  v2: number;
  e: number; // restitution
}

const DEFAULT_PARAMS: SimParams = {
  m1: 2,
  m2: 3,
  v1: 4,
  v2: -2,
  e: 1,
};

export const MomentumImpulseAndCollisionsPage: React.FC = () => {
  const [params, setParams] = useState<SimParams>(DEFAULT_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [simData, setSimData] = useState({
    x1: -4,
    x2: 4,
    v1: DEFAULT_PARAMS.v1,
    v2: DEFAULT_PARAMS.v2,
    t: 0,
    collided: false,
  });
  const simDataRef = useRef(simData);
  simDataRef.current = simData;

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const s = simDataRef.current;
      const p = paramsRef.current;
      
      let nextV1 = s.v1;
      let nextV2 = s.v2;
      let nextCollided = s.collided;

      // Collision detection (radius = 0.5m for both for simplicity)
      const r1 = 0.5;
      const r2 = 0.5;
      const dist = s.x2 - s.x1;
      
      if (!s.collided && dist <= (r1 + r2)) {
        const result = resolveCollision1D(p.m1, s.v1, p.m2, s.v2, p.e);
        nextV1 = result.v1Final;
        nextV2 = result.v2Final;
        nextCollided = true;
        
        // Anti-sticking: slightly separate them to avoid re-collision
        // (Not strictly necessary if we use collided flag, but good practice)
      }

      const nextX1 = s.x1 + nextV1 * dt;
      const nextX2 = s.x2 + nextV2 * dt;
      const nextT = s.t + dt;

      const nextData = {
        x1: nextX1,
        x2: nextX2,
        v1: nextV1,
        v2: nextV2,
        t: nextT,
        collided: nextCollided,
      };

      setSimData(nextData);

      const p1 = p.m1 * nextV1;
      const p2 = p.m2 * nextV2;

      telemetry.push({
        time: nextT,
        p1,
        p2,
        totalP: p1 + p2,
        ke: 0.5 * p.m1 * nextV1**2 + 0.5 * p.m2 * nextV2**2,
      });
    },
    onReset: () => {
      setSimData({
        x1: -4,
        x2: 4,
        v1: paramsRef.current.v1,
        v2: paramsRef.current.v2,
        t: 0,
        collided: false,
      });
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<SimParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
    reset();
  }, [reset]);

  const totalP = params.m1 * simData.v1 + params.m2 * simData.v2;
  const totalKE = 0.5 * params.m1 * simData.v1**2 + 0.5 * params.m2 * simData.v2**2;

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Grid
    ctx.strokeStyle = CANVAS_COLORS.grid;
    ctx.lineWidth = 1;
    const xTicks = niceTicks(-width / (2 * PX_PER_M), width / (2 * PX_PER_M), 10);
    xTicks.forEach(x => {
      const sx = originX + x * PX_PER_M;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, height); ctx.stroke();
    });

    // Track
    ctx.strokeStyle = CANVAS_COLORS.axis;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, originY + 40); ctx.lineTo(width, originY + 40); ctx.stroke();

    // Object 1 (Cyan)
    const s1x = originX + simData.x1 * PX_PER_M;
    const s1y = originY;
    glowDot(ctx, s1x, s1y, 20, '#38bdf8', 30);
    drawTag(ctx, `${params.m1}kg`, s1x, s1y - 30, { align: 'center', color: '#38bdf8' });
    if (Math.abs(simData.v1) > 0.1) {
      drawArrow(ctx, s1x, s1y, s1x + simData.v1 * 20, s1y, '#38bdf8', { width: 3 });
    }

    // Object 2 (Rose)
    const s2x = originX + simData.x2 * PX_PER_M;
    const s2y = originY;
    glowDot(ctx, s2x, s2y, 25, '#f43f5e', 35);
    drawTag(ctx, `${params.m2}kg`, s2x, s2y - 35, { align: 'center', color: '#f43f5e' });
    if (Math.abs(simData.v2) > 0.1) {
      drawArrow(ctx, s2x, s2y, s2x + simData.v2 * 20, s2y, '#f43f5e', { width: 3 });
    }
  };

  return (
    <LabLayout title="Momentum & Collisions" category="Classical Mechanics">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Collision Simulation" icon={Activity}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Momentum and collisions simulation" />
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
              { label: 'Total Momentum', value: `${totalP.toFixed(2)} kg·m/s`, accent: 'sky' },
              { label: 'Total Energy', value: `${totalKE.toFixed(2)} J`, accent: 'amber' },
              { label: 'Status', value: simData.collided ? 'Post-Collision' : 'Pre-Collision', accent: simData.collided ? 'emerald' : 'indigo' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Momentum Over Time"
            series={[
              { key: 'totalP', name: 'Total P', color: '#10b981', unit: 'kg·m/s' },
              { key: 'p1', name: 'P1', color: '#38bdf8', unit: 'kg·m/s', dashed: true },
              { key: 'p2', name: 'P2', color: '#f43f5e', unit: 'kg·m/s', dashed: true },
            ]}
            xLabel="Time (s)"
            yLabel="Momentum"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="Simulation Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Mass 1"
                value={params.m1}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                onChange={(v) => updateParam({ m1: v })}
                accent="sky"
              />
              <Slider
                label="Mass 2"
                value={params.m2}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                onChange={(v) => updateParam({ m2: v })}
                accent="rose"
              />
              <Slider
                label="Initial Velocity 1"
                value={params.v1}
                min={-10}
                max={10}
                step={0.5}
                unit="m/s"
                onChange={(v) => updateParam({ v1: v })}
                accent="sky"
              />
              <Slider
                label="Initial Velocity 2"
                value={params.v2}
                min={-10}
                max={10}
                step={0.5}
                unit="m/s"
                onChange={(v) => updateParam({ v2: v })}
                accent="rose"
              />
              <Slider
                label="Restitution (e)"
                value={params.e}
                min={0}
                max={1}
                step={0.1}
                onChange={(v) => updateParam({ e: v })}
                hint="1.0 = Elastic, 0.0 = Perfectly Inelastic"
                accent="amber"
              />
            </div>
          </Panel>

          <Panel title="Physics Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'p = m v',
                'J = \\Delta p = F \\Delta t',
                '\\sum p_{initial} = \\sum p_{final}',
                'e = -\\frac{v_{2,final} - v_{1,final}}{v_{2,initial} - v_{1,initial}}',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-sky-400">Conservation of Momentum</strong>: In an isolated system, the total momentum remains constant regardless of the collision type.
              </p>
              <p>
                <strong className="text-amber-400">Elasticity</strong>: The coefficient of restitution (e) defines how much kinetic energy is conserved. e=1 is perfectly elastic; e=0 is perfectly inelastic (objects stick together).
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default MomentumImpulseAndCollisionsPage;
