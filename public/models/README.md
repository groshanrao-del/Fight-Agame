# 3D Models Directory (`public/models/`)

Place exported Blender `.glb` / `.gltf` assets here.

Expected character replacement paths (Phase 2+):
- `public/models/characters/shadow.glb`
- `public/models/characters/blaze.glb`
- `public/models/characters/titan.glb`
- `public/models/characters/nova.glb`

Export guidelines (Blender 4.x):
- Scale: 1 unit = 1 meter, character height ~2.0 m, feet resting on `Y = 0` (Blender `Z = 0`), facing `+Z` in Three.js (`-Y` forward in Blender).
- Apply transforms (`Ctrl+A` -> All Transforms).
- Use flat/stylized vertex colors or compressed PBR albedo textures (<= 1024px).
- Optional rig animations named `Idle`, `Run`, `Jump`.
