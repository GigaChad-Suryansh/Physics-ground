import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Gauge, Info, Activity } from 'lucide-react';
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
  DEFAULT_MECHANICAL_ENERGY_PARAMS,
  getEnergyStateAtHeight,
  calculateKineticEnergy,
  calculatePotentialEnergy,
  type MechanicalEnergyParams
} from '../../physics/mechanics/conservation-of-mechanical-energy';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 30;
const GROUND_Y_OFFSET = 40;
const DT = 1 / 60;

export const ConservationOfMechanicalEnergyPage: React.FC = () => {
  const [params, setParams] = useState<MechanicalEnergyParams>(DEFAULT_MECHANICAL_ENERGY_PARAMS);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [liveTime, setLiveTime] = useState(0);
  const [isGrounded, setIsGrounded] = useState(false);

  const telemetry = useTelemetry(1500, 4);

  const { state: simState, play, pause, reset, step, setSpeed, finish } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      const t = liveTime + dt;
      const { initialHeight, initialSpeed, gravity, mass } = paramsRef.current;
      
      // Equations of motion for vertical fall
      const h = initialHeight + initialSpeed * t - 0.5 * gravity * t * t;
      const v = Math.abs(initialSpeed - gravity * t); // Speed (magnitude)

      if (h <= 0) {
        setLiveTime(liveTime); // Keep it at the last valid time or 0
        setIsGrounded(true);
        finish();
        
        // Push final grounded state
        telemetry.push({
          time: t,
          kineticEnergy: calculateKineticEnergy(mass, Math.sqrt(initialSpeed * initialSpeed + 2 * gravity * initialHeight)),
          potentialEnergy: 0,
          totalEnergy: calculateKineticEnergy(mass, Math.sqrt(initialSpeed * initialSpeed + 2 * gravity * initialHeight)),
        });
        return;
      }

      setLiveTime(t);
      const ke = calculateKineticEnergy(mass, v);
      const pe = calculatePotentialEnergy(mass, gravity, h);
      
      telemetry.push({
        time: t,
        kineticEnergy: ke,
        potentialEnergy: pe,
        totalEnergy: ke + pe,
      });
    },
    onReset: () => {
      setLiveTime(0);
      setIsGrounded(false);
      telemetry.clear();
    },
  });

  const updateParam = useCallback((patch: Partial<MechanicalEnergyParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      paramsRef.current = next;
      return next;
    });
    reset();
  }, [reset]);

  const currentState = useMemo(() => {
    const { initialHeight, initialSpeed, gravity } = params;
    if (isGrounded) {
      const impactSpeed = Math.sqrt(initialSpeed * initialSpeed + 2 * gravity * initialHeight);
      return getEnergyStateAtHeight(params, 0); // Re-calculate or use grounded
    }
    const h = Math.max(0, initialHeight + initialSpeed * liveTime - 0.5 * gravity * liveTime * liveTime);
    return getEnergyStateAtHeight(params, h);
  }, [params, liveTime, isGrounded]);

  const draw: DrawFn = (ctx, width, height) => {
    const originX = width / 2;
    const groundY = height - GROUND_Y_OFFSET;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Ground
    ctx.strokeStyle = CANVAS_COLORS.gridStrong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();

    // Ticks on vertical axis
    ctx.strokeStyle = CANVAS_COLORS.grid;
    ctx.lineWidth = 1;
    const maxH = Math.max(params.initialHeight * 1.2, 15);
    const yTicks = niceTicks(0, maxH, 10);
    yTicks.forEach(h => {
      const sy = groundY - h * PX_PER_M;
      if (sy < 0) return;
      ctx.beginPath(); ctx.moveTo(originX - 100, sy); ctx.lineTo(originX + 100, sy); ctx.stroke();
      ctx.fillStyle = CANVAS_COLORS.text;
      ctx.font = `10px ${CANVAS_COLORS.text}`;
      ctx.fillText(`${h}m`, originX + 110, sy + 4);
    });

    // Object
    const ballX = originX;
    const ballY = groundY - currentState.height * PX_PER_M;
    
    // Path trail
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(ballX, groundY - params.initialHeight * PX_PER_M);
    ctx.lineTo(ballX, ballY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Velocity Vector
    if (currentState.speed > 0.1) {
      const vScale = 5;
      const vDir = (params.initialSpeed - params.gravity * liveTime) > 0 ? -1 : 1;
      drawArrow(ctx, ballX, ballY, ballX, ballY + vDir * currentState.speed * vScale, '#10b981', { width: 3, head: 10 });
    }

    glowDot(ctx, ballX, ballY, 12, '#38bdf8', 20);
    drawTag(ctx, `h = ${currentState.height.toFixed(2)} m`, ballX + 20, ballY - 20, { color: '#38bdf8' });
    drawTag(ctx, `v = ${currentState.speed.toFixed(2)} m/s`, ballX + 20, ballY + 10, { color: '#10b981' });
  };

  return (
    <LabLayout title="Conservation of Mechanical Energy" category="Classical Mechanics">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="Energy Transformation Simulation" icon={Activity}>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Conservation of energy simulation" />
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
              { label: 'Kinetic (K)', value: `${currentState.kineticEnergy.toFixed(1)} J`, accent: 'emerald' },
              { label: 'Potential (U)', value: `${currentState.potentialEnergy.toFixed(1)} J`, accent: 'sky' },
              { label: 'Total Energy (E)', value: `${currentState.totalEnergy.toFixed(1)} J`, accent: 'amber' },
              { label: 'Height', value: `${currentState.height.toFixed(2)} m` },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Energy vs Time"
            series={[
              { key: 'totalEnergy', name: 'Total Energy (E)', color: '#f59e0b', unit: 'J' },
              { key: 'kineticEnergy', name: 'Kinetic (K)', color: '#10b981', unit: 'J' },
              { key: 'potentialEnergy', name: 'Potential (U)', color: '#38bdf8', unit: 'J' },
            ]}
            xLabel="Time (s)"
            yLabel="Energy (J)"
            referenceY={calculatePotentialEnergy(params.mass, params.gravity, params.initialHeight) + calculateKineticEnergy(params.mass, params.initialSpeed)}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Parameters" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Initial Height"
                value={params.initialHeight}
                min={0}
                max={10}
                step={0.5}
                unit="m"
                onChange={(v) => updateParam({ initialHeight: v })}
                accent="sky"
              />
              <Slider
                label="Mass"
                value={params.mass}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                onChange={(v) => updateParam({ mass: v })}
                accent="purple"
              />
              <Slider
                label="Gravity"
                value={params.gravity}
                min={1}
                max={20}
                step={0.1}
                unit="m/s²"
                onChange={(v) => updateParam({ gravity: v })}
                accent="rose"
              />
              <Slider
                label="Initial Speed (Upward)"
                value={params.initialSpeed}
                min={0}
                max={10}
                step={0.5}
                unit="m/s"
                onChange={(v) => updateParam({ initialSpeed: v })}
                accent="emerald"
              />
            </div>
          </Panel>

          <Panel title="Core Concepts" icon={Info}>
            <FormulaList
              formulas={[
                'E_{total} = K + U',
                'K = \\frac{1}{2}mv^2',
                'U_g = mgh',
                'E_{initial} = E_{final}',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                The <strong className="text-amber-400">Law of Conservation of Energy</strong> states that the total energy of an isolated system remains constant.
              </p>
              <p>
                In this simulation, we assume no air resistance. As the object falls, <strong className="text-sky-400">Potential Energy</strong> is converted into <strong className="text-emerald-400">Kinetic Energy</strong>.
              </p>
              <p className="p-2 bg-slate-900/50 rounded border border-slate-800">
                Notice how the <span className="text-amber-400">Total Energy</span> line in the chart remains flat, even as K and U fluctuate!
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};
