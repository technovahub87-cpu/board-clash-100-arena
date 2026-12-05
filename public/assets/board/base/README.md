# Board Base & Environment Asset Registry

## Verified files currently in this folder

These three files are complete environment scenes. They are **not** the reusable board foundation, continuous frame, or 100-tile master.

| File | Verified embedded scene identity | Intended role |
|---|---|---|
| `Model.glb` | Cloister Garth and Outer Court | Medieval monastery environment dressing |
| `Model1.glb` | Castle Wall Under Assault | Castle / siege environment dressing |
| `Model2.glb` | Blue Banner Castle Courtyard | Castle courtyard environment dressing |

Keep the original filenames. Do not rename these files to `BoardBase_Platform.glb`, `BoardFrame_Continuous.glb`, or `BoardTile_Master.glb`.

## Core board geometry status

The game currently builds the playable 10x10 tile surfaces, raised numbers, bezels, and royal frame in Three.js. The three environment GLBs above must remain separate scenic layers and must never replace the board grid or tile logic.

Still optional future physical-asset upgrades (only if they improve on the current runtime geometry):
- `BoardBase_Platform.glb`: one centered foundation under the full 10x10 board.
- `BoardFrame_Continuous.glb`: one connected perimeter bezel.
- `BoardTile_Master.glb`: one reusable square tile instanced by the game.

Do not upload duplicate boards or 100 individual tile models. Keep pivots centered, bottoms at Y=0, textures embedded, and geometry mobile-friendly.
