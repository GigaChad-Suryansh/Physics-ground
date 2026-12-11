import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, Gauge, Info, Scale } from 'lucide-react';
import { LabLayout } from '../../components/layout/LabLayout';
import { SimulationControls } from '../../components/controls/SimulationControls';
import { PhysicsChart } from '../../components/charts/PhysicsChart';
import { SimCanvas } from '../../components/canvas/SimCanvas';
import type { DrawFn } from '../../components/canvas/SimCanvas';
import { MONO, drawArrow, drawTag, fillGradient, glowDot, niceTicks } from '../../components/canvas/draw';
import { FormulaList, Panel, ReadoutBar } from '../../components/ui/Panel';
import { Slider } from '../../components/ui/Slider';
import { CANVAS_COLORS } from '../../components/ui/theme';
import { useSimulation } from '../../hooks/useSimulation';
import { useTelemetry } from '../../hooks/useTelemetry';
import {
  computeCentreOfMassState,
  DEFAULT_CENTRE_OF_MASS_PARAMS,
  type CentreOfMassParams,
} from '../../physics/mechanics/centre-of-mass-and-balance';

const CANVAS_HEIGHT = 400;
const PX_PER_M = 50;
const DT = 1 / 60;

export const CentreOfMassAndBalancePage: React.FC = () => {
  const [m1, setM1] = useState<number>(2);
  const [x1, setX1] = useState<number>(-2);
  const [m2, setM2] = useState<number>(4);
  const [x2, setX2] = useState<number>(1);
  const [m3, setM3] = useState<number>(0);
  const [x3, setX3] = useState<number>(3);
  const [pivotX, setPivotX] = useState<number>(0);
  const [baseWidth, setBaseWidth] = useState<number>(0.8);
  const [useBase, setUseBase] = useState<boolean>(false);

  const [liveTime, setLiveTime] = useState<number>(0);
  const telemetry = useTelemetry(1500, 4);

  const params: CentreOfMassParams = useMemo(() => {
    const objects = [
      { mass: m1, position: { x: x1, y: 0 } },
      { mass: m2, position: { x: x2, y: 0 } },
    ];
    if (m3 > 0) {
      objects.push({ mass: m3, position: { x: x3, y: 0 } });
    }
    return {
      objects,
      pivotX,
      gravity: 9.81,
      supportBase: useBase
        ? { xMin: pivotX - baseWidth / 2, xMax: pivotX + baseWidth / 2 }
        : undefined,
    };
  }, [m1, x1, m2, x2, m3, x3, pivotX, baseWidth, useBase]);

  const paramsRef = useRef(params);
  paramsRef.current = params;

  const currentState = useMemo(() => computeCentreOfMassState(params), [params]);

  const { state: simState, play, pause, reset, step, setSpeed } = useSimulation({
    dt: DT,
    onStep: (dt) => {
      setLiveTime((t) => {
        const nextT = t + dt;
        const state = computeCentreOfMassState(paramsRef.current);
        telemetry.push({
          time: nextT,
          comX: state.centerOfMass.x,
          torque: state.netTorque,
        });
        return nextT;
      });
    },
    onReset: () => {
      setLiveTime(0);
      telemetry.clear();
    },
  });

  const draw: DrawFn = useCallback((ctx, width, height) => {
    const originX = width / 2;
    const originY = height / 2 + 30;

    fillGradient(ctx, width, height, '#070b14', CANVAS_COLORS.bgDeep);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const xTicks = niceTicks(-width / (2 * PX_PER_M), width / (2 * PX_PER_M), 10);
    xTicks.forEach((x) => {
      const sx = originX + x * PX_PER_M;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    });

    // Main Ground / Base Line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, originY + 40);
    ctx.lineTo(width, originY + 40);
    ctx.stroke();

    const currentP = paramsRef.current;
    const state = computeCentreOfMassState(currentP);

    // Pivot / Fulcrum or Support Base
    const pivotPx = originX + currentP.pivotX * PX_PER_M;
    if (currentP.supportBase) {
      const xMinPx = originX + currentP.supportBase.xMin * PX_PER_M;
      const xMaxPx = originX + currentP.supportBase.xMax * PX_PER_M;
      // Support block
      ctx.fillStyle = state.isBalanced ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)';
      ctx.strokeStyle = state.isBalanced ? '#10b981' : '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(xMinPx, originY, xMaxPx - xMinPx, 40);
      ctx.fill();
      ctx.stroke();
      drawTag(ctx, 'Support Base', pivotPx, originY + 20, { align: 'center', color: '#e2e8f0' });
    } else {
      // Fulcrum Triangle
      ctx.fillStyle = state.isBalanced ? '#10b981' : '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(pivotPx, originY);
      ctx.lineTo(pivotPx - 20, originY + 40);
      ctx.lineTo(pivotPx + 20, originY + 40);
      ctx.closePath();
      ctx.fill();
      drawTag(ctx, `Pivot x=${currentP.pivotX.toFixed(1)}m`, pivotPx, originY + 55, { align: 'center', color: '#94a3b8' });
    }

    // Beam line
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(originX - (width / 2 - 40), originY);
    ctx.lineTo(originX + (width / 2 - 40), originY);
    ctx.stroke();

    // Draw Mass Objects
    const colors = ['#38bdf8', '#f59e0b', '#ec4899'];
    currentP.objects.forEach((obj, idx) => {
      if (obj.mass <= 0) return;
      const sx = originX + obj.position.x * PX_PER_M;
      const sy = originY;
      const radius = 12 + Math.sqrt(obj.mass) * 6;
      const color = colors[idx % colors.length];

      // Draw mass weight force arrow
      const weight = obj.mass * currentP.gravity;
      const arrowLength = Math.min(80, weight * 2);
      drawArrow(ctx, sx, sy, sx, sy + arrowLength, color, { width: 2, head: 8 });

      // Mass circle
      glowDot(ctx, sx, sy - radius, radius, color, radius * 1.5);

      // Mass label inside/above
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${obj.mass}kg`, sx, sy - radius);

      drawTag(ctx, `x=${obj.position.x.toFixed(1)}m`, sx, sy - radius - radius - 10, {
        color,
        align: 'center',
      });
    });

    // Draw Center of Mass Marker
    const comPx = originX + state.centerOfMass.x * PX_PER_M;
    const comPy = originY;

    // Vertical line through CoM
    ctx.strokeStyle = state.isBalanced ? 'rgba(16, 185, 129, 0.6)' : 'rgba(244, 63, 94, 0.6)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(comPx, originY - 100);
    ctx.lineTo(comPx, originY + 35);
    ctx.stroke();
    ctx.setLineDash([]);

    // CoM Indicator (crosshair circle)
    glowDot(ctx, comPx, comPy - 10, 10, state.isBalanced ? '#10b981' : '#f43f5e', 15);
    drawTag(
      ctx,
      `CoM x = ${state.centerOfMass.x.toFixed(2)}m`,
      comPx,
      originY - 115,
      {
        color: state.isBalanced ? '#10b981' : '#f43f5e',
        align: 'center',
      }
    );

    // Balance status text top-center
    const statusText = state.isBalanced
      ? 'BALANCED (Static Equilibrium)'
      : state.balanceStatus === 'tipping_left'
      ? 'TIPPING LEFT (Torque < 0)'
      : 'TIPPING RIGHT (Torque > 0)';
    drawTag(
      ctx,
      statusText,
      width / 2,
      30,
      {
        color: state.isBalanced ? '#10b981' : '#f43f5e',
        align: 'center',
      }
    );
  }, []);

  return (
    <LabLayout title="Centre of Mass and Balance" category="Rotation, Gravitation, and Oscillations">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Panel title="System & Balance Visualization" icon={Scale}>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button
                onClick={() => setUseBase(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  !useBase
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Point Pivot (Fulcrum)
              </button>
              <button
                onClick={() => setUseBase(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  useBase
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Support Base (Block)
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <SimCanvas height={CANVAS_HEIGHT} draw={draw} ariaLabel="Centre of mass and balance simulation" />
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
              { label: 'Total Mass', value: `${currentState.totalMass.toFixed(1)} kg`, accent: 'sky' },
              { label: 'CoM Position', value: `x = ${currentState.centerOfMass.x.toFixed(2)} m`, accent: currentState.isBalanced ? 'emerald' : 'rose' },
              { label: 'Net Torque', value: `${currentState.netTorque.toFixed(2)} N·m`, accent: 'amber' },
              { label: 'Status', value: currentState.balanceStatus.replace('_', ' ').toUpperCase(), accent: currentState.isBalanced ? 'emerald' : 'rose' },
            ]}
          />

          <PhysicsChart
            data={telemetry.data}
            title="Centre of Mass Position & Net Torque"
            series={[
              { key: 'comX', name: 'CoM x (m)', color: '#38bdf8', unit: 'm' },
              { key: 'torque', name: 'Net Torque (N·m)', color: '#f59e0b', unit: 'N·m', axis: 'right' },
            ]}
            xLabel="Time (s)"
            yLabel="m"
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Panel title="System Configuration" icon={Sliders}>
            <div className="space-y-5">
              <Slider
                label="Mass 1 (m₁)"
                value={m1}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                onChange={setM1}
                accent="sky"
              />
              <Slider
                label="Position 1 (x₁)"
                value={x1}
                min={-4}
                max={4}
                step={0.1}
                unit="m"
                onChange={setX1}
                accent="sky"
              />
              <Slider
                label="Mass 2 (m₂)"
                value={m2}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                onChange={setM2}
                accent="amber"
              />
              <Slider
                label="Position 2 (x₂)"
                value={x2}
                min={-4}
                max={4}
                step={0.1}
                unit="m"
                onChange={setX2}
                accent="amber"
              />
              <Slider
                label="Mass 3 (m₃)"
                value={m3}
                min={0}
                max={10}
                step={0.5}
                unit="kg"
                onChange={setM3}
                accent="pink"
              />
              {m3 > 0 && (
                <Slider
                  label="Position 3 (x₃)"
                  value={x3}
                  min={-4}
                  max={4}
                  step={0.1}
                  unit="m"
                  onChange={setX3}
                  accent="pink"
                />
              )}
              <Slider
                label="Pivot Position (x_pivot)"
                value={pivotX}
                min={-3}
                max={3}
                step={0.1}
                unit="m"
                onChange={setPivotX}
                accent="emerald"
              />
              {useBase && (
                <Slider
                  label="Support Base Width"
                  value={baseWidth}
                  min={0.2}
                  max={2.0}
                  step={0.1}
                  unit="m"
                  onChange={setBaseWidth}
                  accent="emerald"
                />
              )}
            </div>
          </Panel>

          <Panel title="Physics Principles" icon={Info}>
            <FormulaList
              formulas={[
                'x_{cm} = \\frac{\\sum m_i x_i}{\\sum m_i}',
                '\\tau_{net} = \\sum (x_i - x_{pivot}) m_i g',
                '\\text{Balance: } x_{cm} = x_{pivot} \\iff \\tau_{net} = 0',
                '\\text{Support Base: } x_{min} \\le x_{cm} \\le x_{max}',
              ]}
            />
            <div className="mt-4 text-xs text-slate-400 space-y-3">
              <p>
                <strong className="text-amber-400">Center of Mass (CoM):</strong> The unique point where the weighted relative position of the distributed mass sums to zero.
              </p>
              <p>
                <strong className="text-emerald-400">Static Equilibrium:</strong> An object or system remains balanced when the net torque about the pivot is zero, which occurs when the center of mass aligns directly over the pivot or remains within the support base boundaries.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </LabLayout>
  );
};

export default CentreOfMassAndBalancePage;
