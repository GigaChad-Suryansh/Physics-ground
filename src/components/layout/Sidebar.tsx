import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Compass,
  Zap,
  Activity,
  Orbit,
  Gauge,
  Cpu,
  Eye,
  SlidersHorizontal,
  Scale,
  RotateCw,
  Anchor,
  Home,
  BookOpen,
  Circle
} from 'lucide-react';

export const SIMULATION_MODULES = [
  {
    id: 'projectile',
    name: 'Projectile Motion',
    category: 'Mechanics',
    path: '/sim/projectile',
    icon: Compass,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Kinematics, 2D trajectory trails, launch velocity vectors, and quadratic air drag.',
    badge: 'Core Mechanics',
  },
  {
    id: 'forces',
    name: "Newton's Laws & Friction",
    category: 'Dynamics',
    path: '/sim/forces',
    icon: Activity,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'F = ma, static vs kinetic friction, free-body force breakdown, and angled pushes.',
    badge: 'Newtonian',
  },
  {
    id: 'orbital',
    name: 'Gravity & Orbital Mechanics',
    category: 'Astrophysics',
    path: '/sim/orbital',
    icon: Orbit,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    description: 'Two-body gravitational integration, Keplerian orbits, energy and momentum conservation.',
    badge: 'Celestial',
  },
  {
    id: 'circuits',
    name: 'Electric Circuits Lab',
    category: 'Electromagnetism',
    path: '/sim/circuits',
    icon: Cpu,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: "DC resistor networks, Ohm's and Kirchhoff's laws, live current flow and voltage drops.",
    badge: 'Circuit Solver',
  },
  {
    id: 'waves',
    name: 'Waves & Oscillations',
    category: 'Wave Mechanics',
    path: '/sim/waves',
    icon: Zap,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    description: 'Transverse/longitudinal waves, superposition, standing waves, and damped harmonic oscillator.',
    badge: 'Oscillations',
  },
  {
    id: 'optics',
    name: 'Geometric Optics Lab',
    category: 'Optics',
    path: '/sim/optics',
    icon: Eye,
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
    description: 'Lenses and mirrors, ray tracing, sign conventions, real vs virtual image formation.',
    badge: 'Ray Optics',
  },
  {
    id: 'position-displacement',
    name: 'Position & Reference Frames',
    category: 'Classical Mechanics',
    path: '/sim/position-displacement',
    icon: Compass,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Position vectors, coordinate transformations, and frame-independent displacement.',
    badge: 'Introductory',
  },
  {
    id: 'distance-versus-displacement',
    name: 'Distance vs. Displacement',
    category: 'Classical Mechanics',
    path: '/sim/distance-versus-displacement',
    icon: Activity,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Path length vs straight-line change. Observe how distance always exceeds or equals displacement.',
    badge: 'Introductory',
  },
  {
    id: 'speed-and-velocity',
    name: 'Speed & Velocity',
    category: 'Classical Mechanics',
    path: '/sim/speed-and-velocity',
    icon: Gauge,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'Instantaneous and average scalar speed vs vector velocity. Visualize velocity arrows and path rates.',
    badge: 'Introductory',
  },
  {
    id: 'acceleration',
    name: 'Acceleration Lab',
    category: 'Classical Mechanics',
    path: '/sim/acceleration',
    icon: Gauge,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Instantaneous acceleration, linear acceleration kinematics, free fall, and centripetal acceleration.',
    badge: 'Introductory',
  },
  {
    id: 'uniformly-accelerated-motion',
    name: 'Uniformly Accelerated Motion',
    category: 'Classical Mechanics',
    path: '/sim/uniformly-accelerated-motion',
    icon: Gauge,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: 'SUVAT equations in action: constant acceleration along horizontal tracks, free fall, and inclined ramps with friction.',
    badge: 'Introductory',
  },
  {
    id: 'uniform-linear-motion',
    name: 'Uniform Linear Motion',
    category: 'Classical Mechanics',
    path: '/sim/uniform-linear-motion',
    icon: Gauge,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Constant velocity motion along a straight path with zero acceleration.',
    badge: 'Introductory',
  },
  {
    id: 'motion-graphs',
    name: 'Motion Graphs',
    category: 'Classical Mechanics',
    path: '/sim/motion-graphs',
    icon: Activity,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'Kinematic motion graphs (position, velocity, acceleration vs. time) and their geometric relationships.',
    badge: 'Introductory',
  },
  {
    id: 'projectile-motion',
    name: 'Projectile Motion',
    category: 'Classical Mechanics',
    path: '/sim/projectile-motion',
    icon: Compass,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: '2D parabolic motion, trajectory predictions, maximum height, and horizontal range.',
    badge: 'Introductory',
  },
  {
    id: 'relative-motion',
    name: 'Relative Motion',
    category: 'Classical Mechanics',
    path: '/sim/relative-motion',
    icon: Compass,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    description: 'Frame of reference, Galilean relativity transformations, 2D relative position and velocity vectors.',
    badge: 'Introductory',
  },
  {
    id: 'newton-s-first-law',
    name: "Newton's First Law",
    category: 'Classical Mechanics',
    path: '/sim/newton-s-first-law',
    icon: Gauge,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: "Law of Inertia: velocity remains constant unless acted upon by a net external force (ΣF = 0).",
    badge: 'Introductory',
  },
  {
    id: 'newton-s-second-law',
    name: "Newton's Second Law",
    category: 'Classical Mechanics',
    path: '/sim/newton-s-second-law',
    icon: Gauge,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: 'Relationship between net force, mass, and acceleration (F_net = m * a) with friction.',
    badge: 'Introductory',
  },
  {
    id: 'newton-s-third-law',
    name: "Newton's Third Law",
    category: 'Classical Mechanics',
    path: '/sim/newton-s-third-law',
    icon: Gauge,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    description: 'Action and reaction force pairs (F_A_on_B = -F_B_on_A) and contact forces.',
    badge: 'Introductory',
  },
  {
    id: 'free-body-diagrams',
    name: 'Free-Body Diagrams',
    category: 'Classical Mechanics',
    path: '/sim/free-body-diagrams',
    icon: Gauge,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Vector representation of forces acting on a body on an inclined plane with gravity, normal force, applied force, and friction.',
    badge: 'Introductory',
  },
  {
    id: 'friction-and-inclined-planes',
    name: 'Friction & Inclined Planes',
    category: 'Classical Mechanics',
    path: '/sim/friction-and-inclined-planes',
    icon: SlidersHorizontal,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'Static and kinetic friction on inclined surfaces. Analyze force components and sliding conditions.',
    badge: 'Introductory',
  },
  {
    id: 'circular-motion-and-centripetal-acceleration',
    name: 'Circular Motion & Acceleration',
    category: 'Classical Mechanics',
    path: '/sim/circular-motion-and-centripetal-acceleration',
    icon: Orbit,
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
    description: 'Uniform circular motion, angular velocity, tangential velocity, centripetal acceleration and force.',
    badge: 'Introductory',
  },
  {
    id: 'centripetal-force-and-banked-roads',
    name: 'Banked Roads',
    category: 'Classical Mechanics',
    path: '/sim/centripetal-force-and-banked-roads',
    icon: Orbit,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Centripetal force on banked curves. Analyze ideal speed, friction requirements, and sliding limits.',
    badge: 'Introductory',
  },
  {
    id: 'work-and-work-energy-theorem',
    name: 'Work & Energy',
    category: 'Classical Mechanics',
    path: '/sim/work-and-work-energy-theorem',
    icon: Activity,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: 'Work-Energy Theorem: relate net work done by forces to change in kinetic energy.',
    badge: 'Introductory',
  },
  {
    id: 'kinetic-and-potential-energy',
    name: 'Kinetic & Potential Energy',
    category: 'Classical Mechanics',
    path: '/sim/kinetic-and-potential-energy',
    icon: Activity,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'Kinetic energy, gravitational and elastic potential energy, and mechanical energy conservation.',
    badge: 'Introductory',
  },
  {
    id: 'conservation-of-mechanical-energy',
    name: 'Energy Conservation',
    category: 'Classical Mechanics',
    path: '/sim/conservation-of-mechanical-energy',
    icon: Activity,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: 'Principle of Conservation of Mechanical Energy: the sum of kinetic and potential energy remains constant in an isolated system.',
    badge: 'Introductory',
  },
  {
    id: 'momentum-impulse-and-collisions',
    name: 'Momentum & Collisions',
    category: 'Classical Mechanics',
    path: '/sim/momentum-impulse-and-collisions',
    icon: Activity,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Momentum, impulse, conservation of linear momentum, and elastic vs inelastic collisions.',
    badge: 'Introductory',
  },
  {
    id: 'centre-of-mass-and-balance',
    name: 'Centre of Mass & Balance',
    category: 'Classical Mechanics',
    path: '/sim/centre-of-mass-and-balance',
    icon: Scale,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    description: 'Explore center of mass for point masses, net torque around a pivot, and static equilibrium support bases.',
    badge: 'Intermediate',
  },
  {
    id: 'torque-and-moment-of-force',
    name: 'Torque & Moment of Force',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/torque-and-moment-of-force',
    icon: RotateCw,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    description: 'Calculate torque vectors, lever arms, rotational acceleration, and rotational inertia dynamics.',
    badge: 'Intermediate',
  },
  {
    id: 'rotational-equilibrium',
    name: 'Rotational Equilibrium',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/rotational-equilibrium',
    icon: Anchor,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Explore static equilibrium, net torque balancing, and center of mass in multi-load systems.',
    badge: 'Intermediate',
  },
  {
    id: 'moment-of-inertia',
    name: 'Moment of Inertia',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/moment-of-inertia',
    icon: RotateCw,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    description: 'Rotational inertia for standard geometric shapes, Parallel Axis Theorem, and rotational dynamics.',
    badge: 'Intermediate',
  },
  {
    id: 'angular-velocity-and-angular-acceleration',
    name: 'Angular Velocity & Acceleration',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/angular-velocity-and-angular-acceleration',
    icon: RotateCw,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Rotational kinematics, angular position θ, angular velocity ω, and constant angular acceleration α.',
    badge: 'Intermediate',
  },
  {
    id: 'rotational-kinetic-energy',
    name: 'Rotational Kinetic Energy',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/rotational-kinetic-energy',
    icon: RotateCw,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Energy partitioning in rolling motion. Analyze how different shapes convert potential energy into translational and rotational kinetic energy.',
    badge: 'Intermediate',
  },
  {
    id: 'rolling-without-slipping',
    name: 'Rolling Without Slipping',
    category: 'Rotation, Gravitation, and Oscillations',
    path: '/sim/rolling-without-slipping',
    icon: Circle,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    description: 'Dynamics of objects rolling down an incline without slipping. Compare different shapes and their accelerations.',
    badge: 'Intermediate',
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-900/95 border-r border-slate-800/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Orbit className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wider uppercase text-slate-100 flex items-center gap-1.5">
              <span>Physics</span>
              <span className="text-sky-400">Playground</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-mono">Interactive Laboratory v1.0</p>
          </div>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-500 font-mono">
              Main Hub
            </div>
            <nav className="space-y-1">
              <NavLink
                to="/"
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`
                }
              >
                <Home className="w-4 h-4" />
                <span>Overview & Portal</span>
              </NavLink>
            </nav>
          </div>

          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-500 font-mono">
              Simulation Modules
            </div>
            <nav className="space-y-1.5">
              {SIMULATION_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <NavLink
                    key={mod.id}
                    to={mod.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                        isActive
                          ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${mod.bgColor} ${mod.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span>{mod.name}</span>
                    </div>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer info card */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-medium mb-1">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Scientific Rigor</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Real-time Euler and Velocity Verlet numerical integrators with analytical validation.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
