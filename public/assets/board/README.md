# ASTRA ROLL – Modular Board Asset Intake

Keep the current 1–100 grid, tile numbering, special-tile logic, dice, token coordinates, movement, score/history UI and level progression. External GLBs are visual layers only; do not replace game logic with a static board model.

## Required GLB intake (four models total)
1. `frame/BoardFrame_Continuous.glb` – one connected continuous perimeter frame/bezel; no separate tiny blocks around the edges.
2. `tiles/BoardTile_Master.glb` – one reusable square tile with bevelled sides and separate top/side materials where possible. Code instances it for all 100 positions.
3. `base/BoardBase_Platform.glb` – one complete board foundation/platform.
4. `scene-decor/props/Logo_Backdrop_Arch.glb` – a dedicated 3D arch/crest behind the ASTRA ROLL logo, positioned so the logo does not obscure the structure.

Optional only after the four core assets are tested: `scene-decor/props/Corner_Ornament.glb` (one reusable corner piece), `scene-decor/props/Crystal_Accent.glb` (one small accent). Do not collect many tiny decorative blocks.

## Existing assets
`frame/` already contains `Arch_Gothic.glb`, `Arch_Gothic_RoundColumn.glb`, `Arch_Round_RoundColumn.glb`, and `BridgeSection.glb`. Inspect/reuse these before requesting replacements. `scene-decor/` already has medieval-kingdom, nature, props, ruins-details and village-details subfolders.

## Themes
Ten level ranges (1–10 through 91–100) will use PBR material/texture variants in `materials/`, not ten separate GLB boards. Existing tile coordinates, raised numerals, special icons and gameplay remain code-driven.

## Upload rules
Use GLB, centered pivots, documented scale, flat bottoms at Y=0, mobile-friendly polygon counts, embedded or correctly referenced textures, and commercial-use permission. Upload one asset pack at a time; do not upload whole unrelated packs or duplicate 100-tile boards.
