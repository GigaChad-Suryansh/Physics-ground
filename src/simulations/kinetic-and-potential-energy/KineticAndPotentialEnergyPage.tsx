import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Gauge, Info } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { MONO, drawTag, fillGradient, glowDot, niceTicks } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  calculateFreeFallEnergyState,
  DEFAULT_ENERGY_PARAMS,
  type KineticPotentialParams,
} from '../../physics/mechanics/kinetic-and-potential-energy';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 30;
const DT = 1 / 60;

export const KineticAndPotentialEnergyPage: React.FC = () => {
  const [params, setParams] = useState<KineticPotentialParams>(DEFAULT_ENERGY_PARAMS);
  const [initialHeight, setInitialHeight] = useState(10);
  const [initialVelocity, setInitialVelocity] = useState(0);

  const [liveTime, setLiveTime] = useState(0);
  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const t = liveTime + dt;
      setLiveTime(t);

      const energyState = calculateFreeFallEnergyState(t, initialHeight, initialVelocity, params);
      
      telemetry.push({
        time: t,
        kinetic: energyState.kineticEnergy,
        potential: energyState.gravitationalPE,
        total: energyState.totalEnergy,
        height: energyState.height,
        speed: energyState.speed,
      });
    },
    onReset: () => {
      setLiveTime(0);
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<KineticPotentialParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
    reset();
  }, [reset]);

  const currentState = calculateFreeFallEnergyState(liveTime, initialHeight, initialVelocity, params);

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 3;
    const groundY = height - 50;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Ground
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(width, groundY); ctx.stroke();
    
    // Grid (Vertical for height)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const yTicks = niceTicks(0, 15, 8);
    yTicks.forEach(y => {
      const sy = groundY - y * PX_PER_M;
      ctx.beginPath(); ctx.moveTo(originX - 20, sy); ctx.lineTo(width, sy); ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.font = `10px ${MONO}`;
      ctx.fillText(`${y}m`, 10, sy + 4);
    });

    // Object
    const currY = groundY - currentState.height * PX_PER_M;
    const currX = originX + 100;
    
    // Path trail
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(currX, groundY - initialHeight * PX_PER_M);
    ctx.lineTo(currX, groundY);
    ctx.stroke();
    ctx.setLineDash([]);

    glowDot(ctx, currX, currY, 12, '#38bdf8', 20);
    drawTag(ctx, `h = ${currentState.height.toFixed(2)} m`, currX + 20, currY, { color: '#38bdf8' });
    drawTag(ctx, `v = ${currentState.speed.toFixed(2)} m/s`, currX + 20, currY + 25, { color: '#10b981' });

    // Energy Bars visual
    const barX = width - 120;
    const barWidth = 30;
    const maxPossibleEnergy = calculateFreeFallEnergyState(0, 12, 5, params).totalEnergy;
    const energyScale = 200 / maxPossibleEnergy;
    
    const keHeight = currentState.kineticEnergy * energyScale;
    const peHeight = currentState.gravitationalPE * energyScale;

    // KE Bar
    ctx.fillStyle = '#10b981';
    ctx.fillRect(barX, groundY - keHeight, barWidth, keHeight);
    
    // PE Bar
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(barX + barWidth + 20, groundY - peHeight, barWidth, peHeight);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `10px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('KE', barX + barWidth/2, groundY + 15);
    ctx.fillText('PE', barX + barWidth + 20 + barWidth/2, groundY + 15);
    ctx.textAlign = 'left';
  };

  return (
    <LabLayout title="Kinetic and Potential Energy" category="Classical Mechanics">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Energy Transformation Simulation" icon={Gauge}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Kinetic and potential energy simulation" />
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
              { label: 'Kinetic Energy', value: `${currentState.kineticEnergy.toFixed(1)} J`, accent: 'emerald' },
              { label: 'Potential Energy', value: `${currentState.gravitationalPE.toFixed(1)} J`, accent: 'sky' },
              { label: 'Total Energy', value: `${currentState.totalEnergy.toFixed(1)} J`, accent: 'amber' },
              { label: 'Velocity', value: `${currentState.speed.toFixed(2)} m/s` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Energy Conservation"
            series={[
              { key: 'total', name: 'Total Energy', color: '#f59e0b', unit: 'J' },
              { key: 'kinetic', name: 'Kinetic (KE)', color: '#10b981', unit: 'J' },
              { key: 'potential', name: 'Potential (PE)', color: '#38bdf8', unit: 'J' },
            ]}
            xLabel="Time (s)"
            yLabel="Energy (J)"
            referenceY={currentState.totalEnergy}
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
                accent="emerald"
              />
              <Slider
                label="Initial Height"
                value={initialHeight}
                min={0}
                max={12}
                step={0.5}
                unit="m"
                onChange={(v) => { setInitialHeight(v); reset(); }}
                accent="sky"
              />
              <Slider
                label="Initial Velocity"
                value={initialVelocity}
                min={-10}
                max={10}
                step={0.5}
                unit="m/s"
                onChange={(v) => { setInitialVelocity(v); reset(); }}
                accent="cyan"
              />
              <Slider
                label="Gravity"
                value={params.gravity}
                min={0}
                max={20}
                step={0.1}
                unit="m/s²"
                onChange={(v) => updateParam({ gravity: v })}
                accent="rose"
              />
            </div>
          </Panel>

          <Panel title="Physics Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'KE = \\frac{1}{2} m v^2',
                'GPE = m g h',
                'E_{total} = KE + GPE',
                '\\Delta KE = -\\Delta GPE',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-emerald-400">Kinetic Energy</strong> is the energy of motion. It depends on the square of the velocity.
              </p>
              <p>
                <strong className="text-sky-400">Potential Energy</strong> is stored energy. Gravitational PE depends on the object\'s height and the strength of gravity.
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800">
                In an ideal system without friction or air resistance, the <em className="text-amber-400">Total Mechanical Energy</em> remains constant as it transforms between KE and PE.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default KineticAndPotentialEnergyPage;
