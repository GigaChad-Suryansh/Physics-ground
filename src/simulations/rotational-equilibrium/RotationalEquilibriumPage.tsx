import React, { useCallback, useRef, useState } from 'react';
import { Sliders, Anchor, Info } from 'lucide-react';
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
  calculateEquilibriumState,
  DEFAULT_ROTATIONAL_EQUILIBRIUM_PARAMS,
  type RotationalEquilibriumParams,
} from '../../physics/mechanics/rotational-equilibrium';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 40;
const DT = 1 / 60;

export const RotationalEquilibriumPage: React.FC = () => {
  const [params, setParams] = useState<RotationalEquilibriumParams>(DEFAULT_ROTATIONAL_EQUILIBRIUM_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      setLiveTime((t) => {
        const nextT = t + dt;
        const state = calculateEquilibriumState(paramsRef.current);
        telemetry.push({
          time: nextT,
          netTorque: state.netTorque,
        });
        return nextT;
      });
    },
    onReset: () => {
      setLiveTime(0);
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<RotationalEquilibriumParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
  }, []);

  const updateLoad = useCallback((index: number, patch: Partial<{ mass: number; position: number }>) => {
    setParams((prev) => {
      const nextLoads = [...prev.loads];
      nextLoads[index] = { ...nextLoads[index], ...patch };
      const next = { ...prev, loads: nextLoads };
      paramsRef.current = next;
      return next;
    });
  }, []);

  const state = calculateEquilibriumState(params);

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2 - (params.beamLength * PX_PER_M) / 2;
    const originY = height / 2;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const xTicks = niceTicks(0, params.beamLength, 10);
    xTicks.forEach(x => {
      const sx = originX + x * PX_PER_M;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, height); ctx.stroke();
    });

    // Beam
    const beamY = originY;
    ctx.fillStyle = '#475569';
    ctx.fillRect(originX, beamY - 5, params.beamLength * PX_PER_M, 10);

    // Pivot
    const pivotX = originX + params.pivotPosition * PX_PER_M;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(pivotX, beamY);
    ctx.lineTo(pivotX - 15, beamY + 30);
    ctx.lineTo(pivotX + 15, beamY + 30);
    ctx.closePath();
    ctx.fill();

    // Loads
    params.loads.forEach((load, idx) => {
      const lx = originX + load.position * PX_PER_M;
      const size = Math.sqrt(load.mass) * 5;
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#fbbf24';
      ctx.fillRect(lx - size / 2, beamY - size - 5, size, size);
      drawTag(ctx, `${load.mass}kg`, lx, beamY - size - 15, { color: idx === 0 ? '#38bdf8' : '#fbbf24' });
      
      // Weight Arrow
      drawArrow(ctx, lx, beamY, lx, beamY + load.mass * 2, idx === 0 ? '#38bdf8' : '#fbbf24', { width: 2 });
    });

    // Center of Mass marker
    const comX = originX + state.centerOfMass * PX_PER_M;
    glowDot(ctx, comX, beamY, 4, '#10b981', 10);
    drawTag(ctx, 'CoM', comX, beamY + 45, { color: '#10b981' });

    // Net Torque indication
    if (Math.abs(state.netTorque) > 0.1) {
      const torqueDir = state.netTorque > 0 ? -1 : 1;
      const indicatorX = originX + params.beamLength * PX_PER_M;
      drawArrow(ctx, indicatorX, beamY, indicatorX, beamY + torqueDir * 30, '#f43f5e', { width: 3 });
    }
  };

  return (
    <LabLayout title="Rotational Equilibrium" category="Rotation & Oscillations">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Lever Balance Simulation" icon={Anchor}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Rotational equilibrium simulation" />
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
              { label: 'Net Torque', value: `${state.netTorque.toFixed(2)} N·m`, accent: state.isEquilibrium ? 'emerald' : 'rose' },
              { label: 'Equilibrium', value: state.isEquilibrium ? 'Yes' : 'No', accent: state.isEquilibrium ? 'emerald' : 'rose' },
              { label: 'Pivot Force', value: `${state.pivotReactionForce.toFixed(1)} N`, accent: 'sky' },
              { label: 'CoM Position', value: `${state.centerOfMass.toFixed(2)} m` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Net Torque over Time"
            series={[
              { key: 'netTorque', name: 'Net Torque', color: '#f43f5e', unit: 'N·m' },
            ]}
            xLabel="Time (s)"
            yLabel="N·m"
            referenceY={0}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Beam Mass"
                value={params.beamMass}
                min={0}
                max={20}
                step={0.5}
                unit="kg"
                onChange={(v) => updateParam({ beamMass: v })}
                accent="sky"
              />
              <Slider
                label="Pivot Position"
                value={params.pivotPosition}
                min={1}
                max={9}
                step={0.1}
                unit="m"
                onChange={(v) => updateParam({ pivotPosition: v })}
                accent="rose"
              />
              <Slider
                label="Load 1 Position"
                value={params.loads[0].position}
                min={0}
                max={10}
                step={0.1}
                unit="m"
                onChange={(v) => updateLoad(0, { position: v })}
                accent="cyan"
              />
              <Slider
                label="Load 2 Position"
                value={params.loads[1].position}
                min={0}
                max={10}
                step={0.1}
                unit="m"
                onChange={(v) => updateLoad(1, { position: v })}
                accent="amber"
              />
            </div>
          </Panel>

          <Panel title="Equilibrium Conditions" icon={Info}>
            <FormulaList
              formulas={[
                '\\sum \\tau = 0',
                '\\tau = r \\times F = r F \\sin(\\theta)',
                '\\sum F_y = 0 \\implies F_{pivot} = (M + \\sum m_i)g',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-emerald-400">Rotational Equilibrium</strong> occurs when the sum of all torques acting on an object is zero.
              </p>
              <p>
                Torque depends on both the <strong>force</strong> applied and its <strong>distance</strong> from the pivot (the lever arm).
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800">
                Tip: Move the loads or the pivot to find the balance point where Net Torque is zero!
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};
