// ═══════════════════════════════════════════════════════════════════
// AETHER — Deep Space Environment Orchestrator
// Coordinates all background cosmic elements (Stars, Nebulae, Galaxies)
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import useSimulationStore from '../../../store/simulationStore';
import Nebula from '../Nebula';
import Galaxies from './Galaxies';
import Supernova from './Supernova';
import Pulsar from './Pulsar';
import GalacticNucleus from './GalacticNucleus';
import DynamicEvents from './DynamicEvents';

export default function DeepSpaceEnvironment() {
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  
  return (
    <group name="deep-space-environment">
      <GalacticNucleus />
      <Nebula />
      <Galaxies />
      <Supernova />
      <Pulsar />
      <DynamicEvents />
    </group>
  );
}
