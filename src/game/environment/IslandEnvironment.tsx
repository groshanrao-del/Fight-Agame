import type { CSSProperties } from 'react';
import { Html } from '@react-three/drei';
import { useGameStore } from '../../store/useGameStore';
import { SceneLighting } from '../lighting/SceneLighting';
import { CentralPeakLandmark } from './CentralPeakLandmark';
import { CollisionBounds } from './CollisionBounds';
import { DistantMountains } from './DistantMountains';
import { EnvironmentDetails } from './EnvironmentDetails';
import { IslandTerrain } from './IslandTerrain';
import { REGIONS } from './regionConfig';
import { SkyAndClouds } from './SkyAndClouds';
import { WaterAndShore } from './WaterAndShore';
import { DarkForest } from './regions/DarkForest';
import { DesertTown } from './regions/DesertTown';
import { GreenValley } from './regions/GreenValley';
import { LakeSide } from './regions/LakeSide';
import { MilitaryBase } from './regions/MilitaryBase';

interface IslandEnvironmentProps {
  showMarkers?: boolean;
}

/**
 * Full assembled Phase 1 3D Island Environment.
 * Reusable across the Main Menu animated backdrop and the Environment Explorer screen.
 */
export function IslandEnvironment({ showMarkers = false }: IslandEnvironmentProps) {
  const showRegionLabels = useGameStore((s) => s.settings.showRegionLabels);
  const activeRegionId = useGameStore((s) => s.activeRegionId);
  const focusRegion = useGameStore((s) => s.focusRegion);

  return (
    <group name="battle-royale-island">
      <SceneLighting mode="island" />
      <SkyAndClouds />
      <DistantMountains />
      <WaterAndShore />
      <IslandTerrain />
      <CentralPeakLandmark />

      {/* Five Distinct Map Regions */}
      <GreenValley />
      <DesertTown />
      <DarkForest />
      <MilitaryBase />
      <LakeSide />
      <EnvironmentDetails />

      {/* Optional Collision-Ready Debug Overlay */}
      <CollisionBounds />

      {/* Interactive floating region namepins in Environment Explorer */}
      {showMarkers &&
        showRegionLabels &&
        REGIONS.map((region) => {
          const isActive = activeRegionId === region.id;
          return (
            <Html
              key={region.id}
              position={[region.center[0], region.center[1] + 10.5, region.center[2]]}
              center
              distanceFactor={115}
              zIndexRange={[10, 0]}
            >
              <button
                type="button"
                className={`world-pin ${isActive ? 'world-pin--active' : ''}`}
                onClick={() => focusRegion(region.id)}
                style={{ '--pin-accent': region.accentColor } as CSSProperties}
              >
                <span className="world-pin__dot" />
                <span className="world-pin__label">{region.name}</span>
              </button>
            </Html>
          );
        })}
    </group>
  );
}
