import type { CharacterId } from '../types';

/**
 * GLB/GLTF Asset Pipeline Scaffold (Phase 1 -> Phase 2+ handoff).
 *
 * All four characters currently render modular procedural cartoon placeholder
 * rigs. When original Blender-rigged `.glb` models are exported into
 * `public/models/characters/<id>.glb`, set `USE_GLB_ASSETS = true` (or probe
 * individual models) and load them via drei's `useGLTF` hook wrapped in a
 * React `<Suspense>` boundary.
 *
 * Recommended Blender 4.x export checklist:
 *  - Format: glTF Binary (.glb)
 *  - Apply transforms (`Ctrl+A` -> All Transforms)
 *  - Unit scale: 1m = 1 Three.js unit, height ~2.0m, feet at Y = 0
 *  - Forward axis: +Z in Three.js (-Y in Blender glTF export)
 *  - Textures: <= 1024px albedo / roughness (or baked vertex colors)
 *  - Animations: `Idle`, `Run`, `Jump`
 */
export const USE_GLB_CHARACTER_MODELS = false;

export const CHARACTER_GLB_PATHS: Record<CharacterId, string> = {
  nova: '/models/characters/nova.glb',
  shadow: '/models/characters/shadow.glb',
  blaze: '/models/characters/blaze.glb',
  titan: '/models/characters/titan.glb',
  ghost: '/models/characters/ghost.glb',
};

export interface GlbAssetMeta {
  path: string;
  targetHeightMeters: number;
  expectedClips: readonly string[];
  status: 'placeholder-ready' | 'glb-loaded';
}

export function getCharacterAssetMeta(id: CharacterId): GlbAssetMeta {
  return {
    path: CHARACTER_GLB_PATHS[id],
    targetHeightMeters: 2.1,
    expectedClips: ['Idle', 'Run', 'Jump'],
    status: USE_GLB_CHARACTER_MODELS ? 'glb-loaded' : 'placeholder-ready',
  };
}
