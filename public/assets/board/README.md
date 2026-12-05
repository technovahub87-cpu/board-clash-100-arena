# ASTRA ROLL – Modular Board Asset Intake

Keep the current 1–100 grid, tile numbering, special-tile logic, dice, token coordinates, movement, score/history UI and level progression. External GLBs are visual layers only; do not replace game logic with a static board model.

## Required GLB intake (four models total)
1. `frame/BoardFrame_Continuous.glb` – optional single connected perimeter-frame upgrade. Existing modular frame pieces and a procedural royal frame are already present.
2. `tiles/BoardTile_Master.glb` – optional reusable square-tile upgrade. The current runtime already instances the 100 tile surfaces, bezels, and numerals.
3. `base/BoardBase_Platform.glb` – optional physical foundation upgrade; the current runtime already creates a procedural foundation. The existing `Model.glb`, `Model1.glb`, and `Model2.glb` are complete environment scenes, not foundation models.
4. `scene-decor/props/Logo_Backdrop_Arch.glb` – a dedicated 3D arch/crest behind the ASTRA ROLL logo, positioned so the logo does not obscure the structure.

Optional only after the four core assets are tested: `scene-decor/props/Corner_Ornament.glb` (one reusable corner piece), `scene-decor/props/Crystal_Accent.glb` (one small accent). Do not collect many tiny decorative blocks.

## Existing assets
`frame/` already contains `Arch_Gothic.glb`, `Arch_Gothic_RoundColumn.glb`, `Arch_Round_RoundColumn.glb`, and `BridgeSection.glb`. Inspect/reuse these before requesting replacements. `scene-decor/` already has medieval-kingdom, nature, props, ruins-details and village-details subfolders.

## Themes
Ten level ranges (1–10 through 91–100) will use PBR material/texture variants in `materials/`, not ten separate GLB boards. Existing tile coordinates, raised numerals, special icons and gameplay remain code-driven.

## Upload rules
Use GLB, centered pivots, documented scale, flat bottoms at Y=0, mobile-friendly polygon counts, embedded or correctly referenced textures, and commercial-use permission. Upload one asset pack at a time; do not upload whole unrelated packs or duplicate 100-tile boards.


## Verified base-folder environment models

`base/Model.glb` (Cloister Garth and Outer Court), `base/Model1.glb` (Castle Wall Under Assault), and `base/Model2.glb` (Blue Banner Castle Courtyard) are complete scenic environments. Preserve their filenames and use them only as environment dressing; never treat them as the board base, tile master, or continuous frame.
