import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { ProjectileMotionPage as LegacyProjectilePage } from './simulations/projectile/ProjectileMotionPage';
import { ProjectileMotionPage } from './simulations/projectile-motion/ProjectileMotionPage';
import { PositionDisplacementPage } from './simulations/position-displacement/PositionDisplacementPage';
import { DistanceDisplacementPage } from './simulations/distance-versus-displacement/DistanceDisplacementPage';
import { SpeedVelocityPage } from './simulations/speed-velocity/SpeedVelocityPage';
import { RelativeMotionPage } from './simulations/relative-motion/RelativeMotionPage';
import { UniformLinearMotionPage } from './simulations/uniform-linear-motion/UniformLinearMotionPage';
import { AccelerationPage } from './simulations/acceleration/AccelerationPage';
import { UniformlyAcceleratedMotionPage } from './simulations/uniformly-accelerated-motion/UniformlyAcceleratedMotionPage';
import { MotionGraphsPage } from './simulations/motion-graphs/MotionGraphsPage';
import { NewtonSFirstLawPage } from './simulations/newton-s-first-law/NewtonSFirstLawPage';
import { NewtonSSecondLawPage } from './simulations/newton-s-second-law/NewtonSSecondLawPage';
import { NewtonSThirdLawPage } from './simulations/newton-s-third-law/NewtonSThirdLawPage';
import { ForcesPage } from './simulations/forces/ForcesPage';
import { FreeBodyDiagramsPage } from './simulations/free-body-diagrams/FreeBodyDiagramsPage';
import { FrictionAndInclinedPlanesPage } from './simulations/friction-and-inclined-planes/FrictionAndInclinedPlanesPage';
import { CircularMotionAndCentripetalAccelerationPage } from './simulations/circular-motion-and-centripetal-acceleration/CircularMotionAndCentripetalAccelerationPage';
import { CentripetalForceAndBankedRoadsPage } from './simulations/centripetal-force-and-banked-roads/CentripetalForceAndBankedRoadsPage';
import { WorkAndWorkEnergyTheoremPage } from './simulations/work-and-work-energy-theorem/WorkAndWorkEnergyTheoremPage';
import { KineticAndPotentialEnergyPage } from './simulations/kinetic-and-potential-energy/KineticAndPotentialEnergyPage';
import { ConservationOfMechanicalEnergyPage } from './simulations/conservation-of-mechanical-energy/ConservationOfMechanicalEnergyPage';
import { MomentumImpulseAndCollisionsPage } from './simulations/momentum-impulse-and-collisions/MomentumImpulseAndCollisionsPage';
import { CentreOfMassAndBalancePage } from './simulations/centre-of-mass-and-balance/CentreOfMassAndBalancePage';
import { TorqueAndMomentOfForcePage } from './simulations/torque-and-moment-of-force/TorqueAndMomentOfForcePage';
import { RotationalEquilibriumPage } from './simulations/rotational-equilibrium/RotationalEquilibriumPage';
import { OrbitalPage } from './simulations/orbital/OrbitalPage';
import { WavesPage } from './simulations/waves/WavesPage';
import { CircuitsPage } from './simulations/circuits/CircuitsPage';
import { OpticsPage } from './simulations/optics/OpticsPage';
import { MomentOfInertiaPage } from './simulations/moment-of-inertia/MomentOfInertiaPage';
import { AngularVelocityAndAngularAccelerationPage } from './simulations/angular-velocity-and-angular-acceleration/AngularVelocityAndAngularAccelerationPage';
import { RotationalKineticEnergyPage } from './simulations/rotational-kinetic-energy/RotationalKineticEnergyPage';
import { RollingWithoutSlippingPage } from './simulations/rolling-without-slipping/RollingWithoutSlippingPage';

export const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/sim/position-displacement" element={<PositionDisplacementPage />} />
        <Route path="/sim/distance-versus-displacement" element={<DistanceDisplacementPage />} />
        <Route path="/sim/speed-and-velocity" element={<SpeedVelocityPage />} />
        <Route path="/sim/relative-motion" element={<RelativeMotionPage />} />
        <Route path="/sim/uniform-linear-motion" element={<UniformLinearMotionPage />} />
        <Route path="/sim/acceleration" element={<AccelerationPage />} />
        <Route path="/sim/uniformly-accelerated-motion" element={<UniformlyAcceleratedMotionPage />} />
        <Route path="/sim/motion-graphs" element={<MotionGraphsPage />} />
        <Route path="/sim/newton-s-first-law" element={<NewtonSFirstLawPage />} />
        <Route path="/sim/newton-s-second-law" element={<NewtonSSecondLawPage />} />
        <Route path="/sim/newton-s-third-law" element={<NewtonSThirdLawPage />} />
        <Route path="/sim/projectile" element={<LegacyProjectilePage />} />
        <Route path="/sim/projectile-motion" element={<ProjectileMotionPage />} />
        <Route path="/sim/forces" element={<ForcesPage />} />
        <Route path="/sim/free-body-diagrams" element={<FreeBodyDiagramsPage />} />
        <Route path="/sim/friction-and-inclined-planes" element={<FrictionAndInclinedPlanesPage />} />
        <Route path="/sim/circular-motion-and-centripetal-acceleration" element={<CircularMotionAndCentripetalAccelerationPage />} />
        <Route path="/sim/centripetal-force-and-banked-roads" element={<CentripetalForceAndBankedRoadsPage />} />
        <Route path="/sim/work-and-work-energy-theorem" element={<WorkAndWorkEnergyTheoremPage />} />
        <Route path="/sim/kinetic-and-potential-energy" element={<KineticAndPotentialEnergyPage />} />
        <Route path="/sim/conservation-of-mechanical-energy" element={<ConservationOfMechanicalEnergyPage />} />
        <Route path="/sim/momentum-impulse-and-collisions" element={<MomentumImpulseAndCollisionsPage />} />
        <Route path="/sim/centre-of-mass-and-balance" element={<CentreOfMassAndBalancePage />} />
        <Route path="/sim/torque-and-moment-of-force" element={<TorqueAndMomentOfForcePage />} />
        <Route path="/sim/rotational-equilibrium" element={<RotationalEquilibriumPage />} />
        <Route path="/sim/moment-of-inertia" element={<MomentOfInertiaPage />} />
        <Route path="/sim/angular-velocity-and-angular-acceleration" element={<AngularVelocityAndAngularAccelerationPage />} />
        <Route path="/sim/rotational-kinetic-energy" element={<RotationalKineticEnergyPage />} />
        <Route path="/sim/rolling-without-slipping" element={<RollingWithoutSlippingPage />} />
        <Route path="/sim/orbital" element={<OrbitalPage />} />
        <Route path="/sim/waves" element={<WavesPage />} />
        <Route path="/sim/circuits" element={<CircuitsPage />} />
        <Route path="/sim/optics" element={<OpticsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
