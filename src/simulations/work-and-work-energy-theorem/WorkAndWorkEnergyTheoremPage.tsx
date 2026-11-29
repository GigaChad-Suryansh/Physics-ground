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
  calculateWorkEnergyState,
  DEFAULT_WORK_ENERGY_PARAMS,
  type WorkEnergyParams
} from '../../physics/mechanics/work-and-work-energy-theorem';

const CANVAS_HEIGHT = 320;
const PX_PER_M = 40;
const GROUND_Y = 240;
const BLOCK_SIZE = 40;

export const WorkAndWorkEnergyTheoremPage: React.FC = () => {
  const [params, setParams] = useState<WorkEnergyParams>(DEFAULT_WORK_ENERGY_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const [pos, setPos] = useState(0);
  const [vel, setVel] = useState(params.initialVelocity);

  const telemetry = useTelemetry(1000, 3);

  const { state: simState, play, pause, reset, step, setSpeed, finish } = useSimulation({
    dt: 1/60,
    onStep: (dt) => {
      const p = paramsRef.current;
      const angleRad = (p.forceAngleDeg * Math.PI) / 180;
      const Fx = p.forceMagnitude * Math.cos(angleRad);
      const Fy = p.forceMagnitude * Math.sin(angleRad);
      
      const normalForce = Math.max(0, p.mass * p.g - Fy);
      const frictionForce = p.frictionCoeff * normalForce;
      
      let netForce = Fx - (vel > 0 ? frictionForce : (Math.abs(Fx) < frictionForce ? Fx : Math.sign(Fx) * frictionForce));
      
      // Simple Euler integration for simulation
      const acc = netForce / p.mass;
      const nextVel = vel + acc * dt;
      
      // Stop if object comes to rest via friction
      if (vel > 0 && nextVel <= 0) {
        setVel(0);
        finish();
      } else {
        setVel(nextVel);
        setPos((prev) => prev + vel * dt);
      }

      const t = liveTime + dt;
      setLiveTime(t);

      telemetry.push({
        time: t,
        ke: 0.5 * p.mass * Math.pow(vel, 2),
        work: (Fx - (vel > 0 ? frictionForce : 0)) * pos,
        velocity: vel,
      });

      if (pos >= p.distance) {
        finish();
      }
    },
    onReset: () => {
      setLiveTime(0);
      setPos(0);
      setVel(paramsRef.current.initialVelocity);
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<WorkEnergyParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
    reset();
  }, [reset]);

  const finalState = useMemo(() => calculateWorkEnergyState(params), [params]);

  const draw: DrawFn = (ctx, width, height) => {
    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    const originX = 60;
    
    // Ground
    ctx.strokeStyle = CANVAS_COLORS.gridStrong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(width, GROUND_Y);
    ctx.stroke();

    // Distance Marker
    const targetX = originX + params.distance * PX_PER_M;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(targetX, GROUND_Y - 80); ctx.lineTo(targetX, GROUND_Y); ctx.stroke();
    ctx.setLineDash([]);
    drawTag(ctx, `${params.distance}m`, targetX, GROUND_Y + 20, { align: 'center' });

    // Block
    const blockX = originX + pos * PX_PER_M;
    const blockY = GROUND_Y - BLOCK_SIZE;
    
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(blockX - BLOCK_SIZE/2, blockY, BLOCK_SIZE, BLOCK_SIZE);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(blockX - BLOCK_SIZE/2, blockY, BLOCK_SIZE, BLOCK_SIZE);

    // Forces visualization
    const fScale = 4;
    const angleRad = (params.forceAngleDeg * Math.PI) / 180;
    const fx = Math.cos(angleRad) * params.forceMagnitude * fScale;
    const fy = -Math.sin(angleRad) * params.forceMagnitude * fScale;

    // Applied Force Vector
    if (params.forceMagnitude > 0) {
      drawArrow(ctx, blockX, blockY + BLOCK_SIZE/2, blockX + fx, blockY + BLOCK_SIZE/2 + fy, '#fbbf24', { width: 3, head: 10 });
    }
    
    // Friction Force Vector
    const frictionForce = params.frictionCoeff * Math.max(0, params.mass * params.g - params.forceMagnitude * Math.sin(angleRad));
    if (frictionForce > 0 && (vel > 0 || fx > 0)) {
      drawArrow(ctx, blockX, blockY + BLOCK_SIZE, blockX - Math.min(frictionForce, Math.abs(fx) || frictionForce) * fScale, blockY + BLOCK_SIZE, '#f43f5e', { width: 2, head: 8 });
    }

    glowDot(ctx, blockX, blockY + BLOCK_SIZE/2, 4, '#38bdf8', 8);
  };

  return (
    <LabLayout title="Work & Work-Energy Theorem" category="Classical Mechanics">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Simulation" icon={Gauge}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Work and energy simulation" />
            </div>
            <div className="mt-4">
              <SimulationControls state={simState} onPlay={play} onPause={pause} onReset={reset} onStep={step} onSpeedChange={setSpeed} />
            </div>
          </Panel>

          <ReadoutBar
            items={[
              { label: 'Work (Applied)', value: `${finalState.workApplied.toFixed(1)} J`, accent: 'amber' },
              { label: 'Work (Friction)', value: `${finalState.workFriction.toFixed(1)} J`, accent: 'rose' },
              { label: 'Net Work', value: `${finalState.workNet.toFixed(1)} J`, accent: 'sky' },
              { label: 'Final Velocity', value: `${finalState.finalVelocity.toFixed(2)} m/s`, accent: 'emerald' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Energy Dynamics"
            series={[
              { key: 'ke', name: 'Kinetic Energy', color: '#10b981', unit: 'J' },
              { key: 'work', name: 'Net Work', color: '#38bdf8', unit: 'J', dashed: true },
              { key: 'velocity', name: 'Velocity', color: '#fbbf24', unit: 'm/s', axis: 'right' },
            ]}
            xLabel="Time (s)"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider label="Mass" value={params.mass} min={1} max={10} step={0.5} unit="kg" onChange={(v) => updateParam({ mass: v })} accent="sky" />
              <Slider label="Applied Force" value={params.forceMagnitude} min={0} max={40} step={1} unit="N" onChange={(v) => updateParam({ forceMagnitude: v })} accent="amber" />
              <Slider label="Force Angle" value={params.forceAngleDeg} min={-45} max={45} step={5} unit="°" onChange={(v) => updateParam({ forceAngleDeg: v })} accent="amber" />
              <Slider label="Friction (μ)" value={params.frictionCoeff} min={0} max={0.8} step={0.01} onChange={(v) => updateParam({ frictionCoeff: v })} accent="rose" />
              <Slider label="Initial Vel." value={params.initialVelocity} min={0} max={5} step={0.5} unit="m/s" onChange={(v) => updateParam({ initialVelocity: v })} accent="emerald" />
              <Slider label="Distance" value={params.distance} min={2} max={15} step={1} unit="m" onChange={(v) => updateParam({ distance: v })} accent="indigo" />
            </div>
          </Panel>

          <Panel title="Theory" icon={Info}>
            <FormulaList
              formulas={[
                'W = \\vec{F} \\cdot \\vec{d} = F d \\cos \\theta',
                'W_{net} = \\Delta K = K_f - K_i',
                'K = \\frac{1}{2} m v^2',
                'W_{net} = W_{applied} + W_{friction}'
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>The <strong className="text-emerald-400">Work-Energy Theorem</strong> relates the total work done by all forces to the change in kinetic energy.</p>
              <p>Note how friction always does negative work, opposing the displacement.</p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default WorkAndWorkEnergyTheoremPage;
