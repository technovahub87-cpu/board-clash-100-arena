import {
  DifficultyTier,
  LevelGroupTwist,
  LevelTheme,
  PowerUpsState,
  RivalProfile,
  SpecialLevelTwist,
  TokenSkin,
} from '../types/game';

export const TOKEN_SKINS: TokenSkin[] = [
  { id: 'savanna_lion', name: 'African Lion', subtitle: 'Citrine mane · Sun-forged guardian', cost: 0, primaryHex: 0xe7a52d, accentHex: 0xffe7a0, badgeColor: '#f6bd4b', powerName: 'Royal Roar', powerDescription: 'A victory flourish that celebrates every hard-earned win.' },
  { id: 'crown_rook', name: 'African Elephant', subtitle: 'Ivory titan · Ancient memory keeper', cost: 200, primaryHex: 0x9a9a8e, accentHex: 0xe4d7b8, badgeColor: '#c6b99b', powerName: 'Titan Stomp', powerDescription: 'A mighty guardian identity built for steady climbs.' },
  { id: 'storm_falcon', name: 'Arctic Fox', subtitle: 'Glacier white · Froststep scout', cost: 300, primaryHex: 0x8dd9f4, accentHex: 0xf2fbff, badgeColor: '#8eddf5', powerName: 'Frost Dash', powerDescription: 'A swift frost-born identity for daring runs.' },
  { id: 'astral_wolf', name: 'Black Leopard', subtitle: 'Obsidian coat · Shadow prowler', cost: 400, primaryHex: 0x292b38, accentHex: 0x9b8ce8, badgeColor: '#8b80c8', powerName: 'Shadow Pounce', powerDescription: 'A stealthy guardian identity for bold moves.' },
  { id: 'chrono_monarch', name: 'Chimpanzee', subtitle: 'Wild intelligence · Jungle trickster', cost: 500, primaryHex: 0x80543b, accentHex: 0xe0b27b, badgeColor: '#b98256', powerName: 'Clever Climb', powerDescription: 'A playful identity inspired by clever jungle agility.' },
  { id: 'giant_panda_cub', name: 'Giant Panda Cub', subtitle: 'Bamboo spirit · Playful guardian', cost: 600, primaryHex: 0xe8e8e8, accentHex: 0x252525, badgeColor: '#d4d4d4', powerName: 'Bamboo Bounce', powerDescription: 'A charming companion for a lucky climb.' },
  { id: 'titan_golem', name: 'Giant Tortoise', subtitle: 'Ancient shell · Unshaken sentinel', cost: 700, primaryHex: 0x557d5c, accentHex: 0xc5a66b, badgeColor: '#7ca77e', powerName: 'Shell Guard', powerDescription: 'A resilient guardian built around patience and defense.' },
  { id: 'abyss_hydra', name: 'King Cobra', subtitle: 'Royal scales · Serpent sovereign', cost: 800, primaryHex: 0x236c50, accentHex: 0xd7bd56, badgeColor: '#5bbd8b', powerName: 'Royal Coil', powerDescription: 'A striking serpent identity with a regal presence.' },
  { id: 'mandrill_monkey', name: 'Mandrill Monkey', subtitle: 'Painted mask · Rainforest monarch', cost: 900, primaryHex: 0x315c9b, accentHex: 0xe34f65, badgeColor: '#648dd2', powerName: 'Primal Burst', powerDescription: 'A vivid rainforest guardian full of character.' },
  { id: 'swift_fox', name: 'Red Fox', subtitle: 'Amber fur · Razorwind runner', cost: 1000, primaryHex: 0xf06a27, accentHex: 0xffd6a1, badgeColor: '#ff8a45', powerName: 'Quickstep', powerDescription: 'A streak-focused scout identity for daring climbs.' },
  { id: 'solar_phoenix', name: 'Snowy Owl', subtitle: 'Moonlit feathers · Silent sky watcher', cost: 1100, primaryHex: 0xe7edf5, accentHex: 0x91c9ef, badgeColor: '#b5d8f4', powerName: 'Silent Glide', powerDescription: 'A calm aerial guardian with precise instincts.' },
  { id: 'sky_dragon', name: 'White Tiger', subtitle: 'Frost-stripe monarch · Apex guardian', cost: 1200, primaryHex: 0xdde7f2, accentHex: 0x8fa6c2, badgeColor: '#a9bdd4', powerName: 'Frostfang', powerDescription: 'A rare apex guardian with a commanding presence.' },
];

export const LEVEL_THEMES: LevelTheme[] = [
  {
    id: 1,
    name: 'Cartoon Savanna',
    subtitle: 'Golden Horizon · Sunny Dunes',
    difficulty: 'Easy',
    twistTitle: 'Cartoon Savanna Kingdom',
    twistDescription:
      'Extra Boosts & Interactive Trials lead the way. Roll a 6 for a bonus roll — watch out for Triple Six Crash!',
    skyTop: '#0284c7',
    skyBottom: '#fde68a',
    bgHex: 0x7dd3fc,
    fogHex: 0xfef08a,
    fogDensity: 0.0075,
    deckHex: 0x3b2618,
    deckRimHex: 0xfbbf24,
    gridLineHex: 0xf59e0b,
    groundHex: 0xc28e42,
    tileBaseHex: 0x4a311f,
    tileAltHex: 0x5c3e27,
    tileBorderHex: 0xfde047,
    tileTextHex: '#fffbeb',
    keyLightHex: 0xfff7d6,
    keyLightIntensity: 2.35,
    hemiSkyHex: 0xfef08a,
    hemiGroundHex: 0x78350f,
    rimLightHex: 0xf59e0b,
    particleHex: 0xfef08a,
    accentCss: '#f59e0b',
    sceneryStyle: 'savanna',
  },
  {
    id: 2,
    name: 'Comic Starland',
    subtitle: 'Geometric Shapes · Neon Pop',
    difficulty: 'Advance',
    twistTitle: 'Comic Shapes & Stars Arena',
    twistDescription:
      'Lion Bite Traps (-4 unless Shielded) & Mud Sinks enter the board alongside tougher rival rolls!',
    skyTop: '#1e1b4b',
    skyBottom: '#6d28d9',
    bgHex: 0x311b6b,
    fogHex: 0x4c1d95,
    fogDensity: 0.0088,
    deckHex: 0x1a153a,
    deckRimHex: 0xec4899,
    gridLineHex: 0x8b5cf6,
    groundHex: 0x221747,
    tileBaseHex: 0x281e54,
    tileAltHex: 0x34276b,
    tileBorderHex: 0xf472b6,
    tileTextHex: '#fdf4ff',
    keyLightHex: 0xfdf4ff,
    keyLightIntensity: 2.2,
    hemiSkyHex: 0xc084fc,
    hemiGroundHex: 0x1e1b4b,
    rimLightHex: 0x38bdf8,
    particleHex: 0xfef08a,
    accentCss: '#ec4899',
    sceneryStyle: 'comic',
  },
  {
    id: 3,
    name: 'Desert Canyon',
    subtitle: 'Sunbaked Mesas · Wind Portals',
    difficulty: 'Medium',
    twistTitle: 'Cartoon Desert Canyon',
    twistDescription:
      'Wind Portal Jumps warp you forward while Mud Traps slow your next roll. Beat the turn limit!',
    skyTop: '#0369a1',
    skyBottom: '#fb923c',
    bgHex: 0xea580c,
    fogHex: 0xfb923c,
    fogDensity: 0.0085,
    deckHex: 0x3a1d17,
    deckRimHex: 0x38bdf8,
    gridLineHex: 0xf97316,
    groundHex: 0xb4532a,
    tileBaseHex: 0x4a261d,
    tileAltHex: 0x5c3024,
    tileBorderHex: 0xfdba74,
    tileTextHex: '#fff7ed',
    keyLightHex: 0xffedd5,
    keyLightIntensity: 2.35,
    hemiSkyHex: 0x7dd3fc,
    hemiGroundHex: 0x7c2d12,
    rimLightHex: 0xfde047,
    particleHex: 0xffedd5,
    accentCss: '#f97316',
    sceneryStyle: 'canyon',
  },
  {
    id: 4,
    name: 'Frost Crystal Arcade',
    subtitle: 'Polar Prisms · Diamond Ice',
    difficulty: 'Hard',
    twistTitle: 'Frost Crystal Arcade',
    twistDescription:
      'Denser Red Traps, Lion Bites & Mud Traps guard Tile 100. Use Shields & Lucky Surge wisely!',
    skyTop: '#082f49',
    skyBottom: '#38bdf8',
    bgHex: 0x0c4a6e,
    fogHex: 0x0e7490,
    fogDensity: 0.0088,
    deckHex: 0x0f253d,
    deckRimHex: 0x67e8f9,
    gridLineHex: 0x22d3ee,
    groundHex: 0x164e63,
    tileBaseHex: 0x183959,
    tileAltHex: 0x1f4970,
    tileBorderHex: 0xa5f3fc,
    tileTextHex: '#f0f9ff',
    keyLightHex: 0xe0f2fe,
    keyLightIntensity: 2.25,
    hemiSkyHex: 0xbae6fd,
    hemiGroundHex: 0x083344,
    rimLightHex: 0x38bdf8,
    particleHex: 0xe0f2fe,
    accentCss: '#22d3ee',
    sceneryStyle: 'crystal',
  },
  {
    id: 5,
    name: 'Neon Toybox Grid',
    subtitle: 'Cyber Blocks · Star Rings',
    difficulty: 'Master',
    twistTitle: 'Neon Toybox Grid',
    twistDescription:
      'High-speed arcade chaos with Portals, Rival Clashes, and tight turn margins to Tile 100!',
    skyTop: '#090d1f',
    skyBottom: '#1d4ed8',
    bgHex: 0x0f172a,
    fogHex: 0x1e293b,
    fogDensity: 0.009,
    deckHex: 0x0f172a,
    deckRimHex: 0x34d399,
    gridLineHex: 0x10b981,
    groundHex: 0x0b132b,
    tileBaseHex: 0x172554,
    tileAltHex: 0x1e3a8a,
    tileBorderHex: 0x6ee7b7,
    tileTextHex: '#ecfdf5',
    keyLightHex: 0xf8fafc,
    keyLightIntensity: 2.15,
    hemiSkyHex: 0x60a5fa,
    hemiGroundHex: 0x020617,
    rimLightHex: 0x34d399,
    particleHex: 0x6ee7b7,
    accentCss: '#10b981',
    sceneryStyle: 'arcade',
  },
  {
    id: 6,
    name: 'Volcanic Ember Ridge',
    subtitle: 'Basalt Peaks · Molten Glow',
    difficulty: 'Master',
    twistTitle: 'Volcanic Ember Ridge',
    twistDescription:
      'Maximum hazard density! Outrace your rival before the turn limit expires.',
    skyTop: '#1c0507',
    skyBottom: '#7f1d1d',
    bgHex: 0x2a080c,
    fogHex: 0x450a0a,
    fogDensity: 0.0095,
    deckHex: 0x221012,
    deckRimHex: 0xf97316,
    gridLineHex: 0xef4444,
    groundHex: 0x240b0c,
    tileBaseHex: 0x38191b,
    tileAltHex: 0x4a2023,
    tileBorderHex: 0xfca5a5,
    tileTextHex: '#fff1f2',
    keyLightHex: 0xfed7aa,
    keyLightIntensity: 2.2,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x1a0505,
    rimLightHex: 0xfacc15,
    particleHex: 0xfdba74,
    accentCss: '#ef4444',
    sceneryStyle: 'volcanic',
  },
];

export function getDifficultyForLevel(level: number): DifficultyTier {
  if (level === 1) return 'Easy';
  if (level === 2) return 'Advance';
  if (level === 3) return 'Medium';
  if (level === 4) return 'Hard';
  if (level <= 20) return 'Easy';
  if (level <= 45) return 'Advance';
  if (level <= 70) return 'Medium';
  if (level <= 90) return 'Hard';
  return 'Master';
}

export function getTurnLimitForLevel(level: number): number {
  if (level % 20 === 0) {
    // Fair, exciting Boss Level turn limits (20, 40, 60, 80, 100)
    if (level === 20) return 24;
    if (level === 40) return 23;
    if (level === 60) return 22;
    if (level === 80) return 21;
    return 20;
  }
  if (level >= 81) return 20; // Grand Finale: intense yet fair sprint!
  const diff = getDifficultyForLevel(level);
  if (diff === 'Easy') return 26;
  if (diff === 'Advance') return 24;
  if (diff === 'Medium') return 22;
  if (diff === 'Hard') return 21;
  return 20;
}

function blendHex(base: number, tint: number, amount: number): number {
  const channel = (shift: number) => {
    const a = (base >> shift) & 255;
    const b = (tint >> shift) & 255;
    return Math.round(a * (1 - amount) + b * amount);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
function blendCssHex(base: string, tint: number, amount: number): string {
  const value = Number.parseInt(base.replace('#', ''), 16);
  return `#${blendHex(value, tint, amount).toString(16).padStart(6, '0')}`;
}

export function getThemeForLevel(level: number): LevelTheme {
  const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const difficulty = getDifficultyForLevel(safeLevel);
  const base = LEVEL_THEMES[(safeLevel - 1) % LEVEL_THEMES.length];

  // Ten authored worlds: every ten levels receives its own atmosphere,
  // lighting palette and repository-backed environment asset family.
  const worlds: Array<{
    name: string; subtitle: string; style: LevelTheme['sceneryStyle'];
    skyTop: string; skyBottom: string; bgHex: number; fogHex: number;
    deckHex: number; rimHex: number; gridHex: number; groundHex: number;
    tileHex: number; tileAltHex: number; tileBorderHex: number;
    lightHex: number; hemiSkyHex: number; hemiGroundHex: number;
    rimLightHex: number; particleHex: number; accentCss: string;
  }> = [
    { name: 'Ancient Sky Kingdom', subtitle: 'Floating Citadels · Celestial Waterfalls', style: 'sky', skyTop: '#123b75', skyBottom: '#f4c978', bgHex: 0x1d4ed8, fogHex: 0x60a5fa, deckHex: 0x172554, rimHex: 0xeabf62, gridHex: 0x38bdf8, groundHex: 0x183b64, tileHex: 0x173b68, tileAltHex: 0x24558a, tileBorderHex: 0xe8c878, lightHex: 0xfff1c2, hemiSkyHex: 0xb9dcff, hemiGroundHex: 0x142b4b, rimLightHex: 0x38c9f4, particleHex: 0xd8f4ff, accentCss: '#38bdf8' },
    { name: 'Jungle Canopy Falls', subtitle: 'Ancient Banyans · Cascading Emerald Falls', style: 'jungle', skyTop: '#0b5260', skyBottom: '#9bd58b', bgHex: 0x176b55, fogHex: 0x7da66c, deckHex: 0x183b2c, rimHex: 0x8acb55, gridHex: 0x4ade80, groundHex: 0x234b32, tileHex: 0x234d36, tileAltHex: 0x2e6545, tileBorderHex: 0xd1b66c, lightHex: 0xffefc2, hemiSkyHex: 0xb9e8c2, hemiGroundHex: 0x173526, rimLightHex: 0x86efac, particleHex: 0xc8f7a8, accentCss: '#4ade80' },
    { name: 'Golden Pride Savanna', subtitle: 'Acacia Plains · Sunset Cliffs', style: 'savanna', skyTop: '#2563a5', skyBottom: '#f5a34b', bgHex: 0xc17b32, fogHex: 0xf4c36b, deckHex: 0x4b2d18, rimHex: 0xf4c35e, gridHex: 0xf59e0b, groundHex: 0x9a6b32, tileHex: 0x50351f, tileAltHex: 0x674528, tileBorderHex: 0xf7d27a, lightHex: 0xffedc2, hemiSkyHex: 0xffd58b, hemiGroundHex: 0x5a3219, rimLightHex: 0xfbbf24, particleHex: 0xffe6a6, accentCss: '#f59e0b' },
    { name: 'Jumanji Twilight Temple', subtitle: 'Overgrown Shrines · Firefly Swamps', style: 'temple', skyTop: '#20134d', skyBottom: '#8b5b9c', bgHex: 0x38245c, fogHex: 0x75507e, deckHex: 0x21182f, rimHex: 0xc084fc, gridHex: 0xa78bfa, groundHex: 0x34253d, tileHex: 0x35234c, tileAltHex: 0x49315f, tileBorderHex: 0xd8b4fe, lightHex: 0xf3ddff, hemiSkyHex: 0xc4a3e8, hemiGroundHex: 0x21162f, rimLightHex: 0xe879f9, particleHex: 0xf5d0fe, accentCss: '#c084fc' },
    { name: 'Aztec Canyon Oasis', subtitle: 'Red-Rock Mesas · Sun Temple', style: 'canyon', skyTop: '#075985', skyBottom: '#fb923c', bgHex: 0xb4532a, fogHex: 0xf59e55, deckHex: 0x47251a, rimHex: 0xfbbf24, gridHex: 0xfb923c, groundHex: 0x9a4828, tileHex: 0x4b2b20, tileAltHex: 0x633927, tileBorderHex: 0xfdba74, lightHex: 0xffe2bb, hemiSkyHex: 0x9bdcf4, hemiGroundHex: 0x512817, rimLightHex: 0xfacc15, particleHex: 0xffe4b5, accentCss: '#fb923c' },
    { name: 'Medieval Village Realm', subtitle: 'Stone Cottages · Market Square · Watchtowers', style: 'village', skyTop: '#315b83', skyBottom: '#e6c28a', bgHex: 0x647c82, fogHex: 0xd4b88b, deckHex: 0x293b43, rimHex: 0xd6ad62, gridHex: 0xb6a06b, groundHex: 0x5b5945, tileHex: 0x394b4b, tileAltHex: 0x4c6057, tileBorderHex: 0xe0c27a, lightHex: 0xffedc9, hemiSkyHex: 0xc8d9e6, hemiGroundHex: 0x3d4436, rimLightHex: 0xe8bd68, particleHex: 0xffe8b4, accentCss: '#d6ad62' },
    { name: 'Emerald Pirate Lagoon', subtitle: 'Explorer Galleons · Coral Reefs · Sea Caves', style: 'pirate', skyTop: '#075985', skyBottom: '#5eead4', bgHex: 0x0e7490, fogHex: 0x67e8d2, deckHex: 0x123b4b, rimHex: 0xf0c36d, gridHex: 0x2dd4bf, groundHex: 0x164e63, tileHex: 0x16445a, tileAltHex: 0x1e5a6c, tileBorderHex: 0xf4d58d, lightHex: 0xe6fffb, hemiSkyHex: 0xa5f3fc, hemiGroundHex: 0x123c4b, rimLightHex: 0x5eead4, particleHex: 0xc5fff4, accentCss: '#2dd4bf' },
    { name: 'Glacier Aurora Peaks', subtitle: 'Northern Lights · Crystal Spires · Snow Pines', style: 'aurora', skyTop: '#082f49', skyBottom: '#67e8f9', bgHex: 0x155e75, fogHex: 0x67e8f9, deckHex: 0x12364c, rimHex: 0x67e8f9, gridHex: 0x22d3ee, groundHex: 0x164e63, tileHex: 0x183e58, tileAltHex: 0x245675, tileBorderHex: 0xa5f3fc, lightHex: 0xe0f7ff, hemiSkyHex: 0xc8f4ff, hemiGroundHex: 0x0c3045, rimLightHex: 0x67e8f9, particleHex: 0xd8fbff, accentCss: '#22d3ee' },
    { name: 'Ruins of Forgotten Kings', subtitle: 'Ancient Statues · Broken Halls · Torchlight', style: 'ruins', skyTop: '#29243c', skyBottom: '#b28a67', bgHex: 0x55443d, fogHex: 0xb59a7a, deckHex: 0x332a28, rimHex: 0xc7a36a, gridHex: 0xb59a70, groundHex: 0x51443b, tileHex: 0x44362f, tileAltHex: 0x5a493d, tileBorderHex: 0xd6bd8b, lightHex: 0xffe8c6, hemiSkyHex: 0xd9c1a1, hemiGroundHex: 0x302722, rimLightHex: 0xe0b66e, particleHex: 0xffdba2, accentCss: '#c7a36a' },
    { name: 'Volcanic Dragon Caldera', subtitle: 'Molten Lava Moat · Obsidian Gate · Ember Storm', style: 'volcanic', skyTop: '#24090b', skyBottom: '#b93820', bgHex: 0x4a1010, fogHex: 0x8f2d1e, deckHex: 0x261315, rimHex: 0xf97316, gridHex: 0xef4444, groundHex: 0x321417, tileHex: 0x451d20, tileAltHex: 0x5c2626, tileBorderHex: 0xfca5a5, lightHex: 0xffd7b0, hemiSkyHex: 0xf9a36b, hemiGroundHex: 0x21090a, rimLightHex: 0xfacc15, particleHex: 0xffc078, accentCss: '#ef4444' },
  ];

  const world = worlds[Math.floor((safeLevel - 1) / 10)] ?? worlds[0];
  const bossLevel = safeLevel % 20 === 0;
  // Ten authored world families with ten distinct stage palettes each.
  const stageTints = [0x38bdf8,0x22c55e,0xf59e0b,0xa78bfa,0xf97316,0x14b8a6,0xec4899,0x60a5fa,0xd4a373,0xef4444];
  const stageTint = stageTints[(safeLevel - 1) % 10];
  const stageMix = 0.24 + ((safeLevel - 1) % 3) * 0.045;
  const tint = (value: number) => blendHex(value, stageTint, stageMix);
  const bossBoost = bossLevel ? 0.08 : 0;
  return {
    ...base,
    id: safeLevel,
    name: world.name,
    subtitle: world.subtitle,
    difficulty,
    twistTitle: bossLevel
      ? `LEVEL ${safeLevel} · ${world.name.toUpperCase()} BOSS TRIAL`
      : `LEVEL ${safeLevel} · ${difficulty.toUpperCase()} — ${world.name}`,
    sceneryStyle: world.style,
    skyTop: blendCssHex(world.skyTop, stageTint, stageMix),
    skyBottom: blendCssHex(world.skyBottom, stageTint, stageMix + bossBoost),
    bgHex: tint(world.bgHex),
    fogHex: tint(world.fogHex),
    fogDensity: safeLevel <= 10 ? 0.0042 : 0.0068,
    deckHex: tint(world.deckHex),
    deckRimHex: tint(world.rimHex),
    gridLineHex: tint(world.gridHex),
    groundHex: tint(world.groundHex),
    tileBaseHex: tint(world.tileHex),
    tileAltHex: tint(world.tileAltHex),
    tileBorderHex: tint(world.tileBorderHex),
    tileTextHex: '#fffaf0',
    keyLightHex: tint(world.lightHex),
    keyLightIntensity: bossLevel ? 2.65 : 2.3 + ((safeLevel - 1) % 5) * 0.07,
    hemiSkyHex: tint(world.hemiSkyHex),
    hemiGroundHex: tint(world.hemiGroundHex),
    rimLightHex: tint(world.rimLightHex),
    particleHex: tint(world.particleHex),
    accentCss: blendCssHex(world.accentCss, stageTint, stageMix),
  };
}

export function getInitialPowerUpsForLevel(level: number): PowerUpsState {
  if (level % 20 === 0) {
    return {
      turboCount: 2,
      turboArmed: false,
      shieldCount: 2,
      shieldArmed: false,
      freezeCount: 1,
      luckyCount: 1,
      luckyArmed: false,
    };
  }
  const diff = getDifficultyForLevel(level);
  if (diff === 'Easy') {
    return {
      turboCount: 2,
      turboArmed: false,
      shieldCount: 2,
      shieldArmed: false,
      freezeCount: 1,
      luckyCount: 1,
      luckyArmed: false,
    };
  }
  if (diff === 'Advance') {
    return {
      turboCount: 1,
      turboArmed: false,
      shieldCount: 2,
      shieldArmed: false,
      freezeCount: 1,
      luckyCount: 1,
      luckyArmed: false,
    };
  }
  return {
    turboCount: 1,
    turboArmed: false,
    shieldCount: 1,
    shieldArmed: false,
    freezeCount: 1,
    luckyCount: 1,
    luckyArmed: false,
  };
}

export const ONLINE_RIVALS: RivalProfile[] = [
  { name: 'NovaStriker', title: 'Grand Tactician', region: 'Tokyo Arena', rating: 1840 },
  { name: 'ApexRoller', title: 'Speed Sprinter', region: 'Berlin Hub', rating: 1795 },
  { name: 'Kairo_99', title: 'Turbo Ace', region: 'Seoul Circuit', rating: 1910 },
  { name: 'VortexQueen', title: 'Shield Master', region: 'Toronto League', rating: 1865 },
  { name: 'ZenithPro', title: 'Star Hunter', region: 'London Arena', rating: 1820 },
  { name: 'SolarFlare', title: 'Arena Challenger', region: 'Sydney Dome', rating: 1760 },
];

export type LevelTierId = 'bronze' | 'silver' | 'gold';

export interface LevelTierMeta {
  id: LevelTierId;
  label: 'Bronze' | 'Silver' | 'Gold';
  shortTag: 'BRZ' | 'SLV' | 'GLD';
  subtitle: string;
  minLevel: number;
  maxLevel: number;
}

export const LEVEL_TIERS: LevelTierMeta[] = [
  {
    id: 'bronze',
    label: 'Bronze',
    shortTag: 'BRZ',
    subtitle: 'Starter & Jungle Stages',
    minLevel: 1,
    maxLevel: 33,
  },
  {
    id: 'silver',
    label: 'Silver',
    shortTag: 'SLV',
    subtitle: 'Mountain & Frost Trials',
    minLevel: 34,
    maxLevel: 66,
  },
  {
    id: 'gold',
    label: 'Gold',
    shortTag: 'GLD',
    subtitle: 'Elite & Volcanic Mastery',
    minLevel: 67,
    maxLevel: 100,
  },
];

export function getRankTierForLevel(level: number): LevelTierMeta {
  if (level <= 33) return LEVEL_TIERS[0];
  if (level <= 66) return LEVEL_TIERS[1];
  return LEVEL_TIERS[2];
}

export const LEVEL_GROUP_TWISTS: LevelGroupTwist[] = [
  {
    groupIndex: 0,
    id: 'classic',
    rangeLabel: 'Levels 1–20',
    minLevel: 1,
    maxLevel: 20,
    title: 'Interactive Trials',
    tagline: 'Riddles, Puzzles & Mini-Games',
    description:
      'Solve playful Riddles, quick Timed Puzzles, and 15s Arcade Tiles while dodging starter hazards on your climb to Tile 100.',
    accentColor: 'text-emerald-300 border-emerald-400/50',
  },
  {
    groupIndex: 1,
    id: 'hazard_rush',
    rangeLabel: 'Levels 21–40',
    minLevel: 21,
    maxLevel: 40,
    title: 'Hazard & Coin Rush',
    tagline: 'High Risk · Bonus Virtual Coins',
    description:
      'More Lion Bite, Mud, and Go-to-Start traps! Risk tiles & Shield blocks pay bonus virtual coins.',
    accentColor: 'text-amber-300 border-amber-400/55',
  },
  {
    groupIndex: 2,
    id: 'warp_chains',
    rangeLabel: 'Levels 41–60',
    minLevel: 41,
    maxLevel: 60,
    title: 'Warp Chains',
    tagline: 'Linked Portal Jumps',
    description:
      'Linked Warp Portals chain across the board to catapult tokens between distant zones!',
    accentColor: 'text-sky-300 border-sky-400/55',
  },
  {
    groupIndex: 3,
    id: 'rival_streaks',
    rangeLabel: 'Levels 61–80',
    minLevel: 61,
    maxLevel: 80,
    title: 'Rival Clash & Streaks',
    tagline: 'Fierce AI · Star & Boost Combos',
    description:
      'Stronger Rival AI! Landing on Star & Boost tiles builds a Streak Bonus for extra points & coins.',
    accentColor: 'text-fuchsia-300 border-fuchsia-400/55',
  },
  {
    groupIndex: 4,
    id: 'grand_finale',
    rangeLabel: 'Levels 81–100',
    minLevel: 81,
    maxLevel: 100,
    title: 'Grand Finale',
    tagline: '20 Turns · High-Tension Sprint',
    description:
      'Tighter turns and dense late-board hazards — nail the Exact Roll to Tile 100 before time runs out!',
    accentColor: 'text-rose-300 border-rose-400/55',
  },
];

export function getLevelGroupTwist(level: number): LevelGroupTwist {
  const idx = Math.min(4, Math.max(0, Math.floor((level - 1) / 20)));
  return LEVEL_GROUP_TWISTS[idx];
}

const BOSS_STAGE_CONFIGS: Record<
  number,
  { title: string; rival: string; coinBonus: number; summary: string }
> = {
  20: {
    title: 'Savanna King Boss',
    rival: 'Boss Lion Rex',
    coinBonus: 160,
    summary:
      '24-turn Boss race! Boss Lion Rex ambushes mid-match by shifting a Lion Trap ahead — win for +160 Boss Coins!',
  },
  40: {
    title: 'Canyon Colossus Boss',
    rival: 'Boss Apex Fang',
    coinBonus: 200,
    summary:
      '23-turn Boss showdown! Boss Apex Fang strikes mid-match with a shifting hazard & dash — win for +200 Boss Coins!',
  },
  60: {
    title: 'Warp Guardian Boss',
    rival: 'Boss Vortex Titan',
    coinBonus: 240,
    summary:
      '22-turn Boss trial! Boss Vortex Titan shifts a Mud Sink trap & surges mid-match — win for +240 Boss Coins!',
  },
  80: {
    title: 'Storm Titan Boss',
    rival: 'Boss Storm Claw',
    coinBonus: 280,
    summary:
      '21-turn Boss clash! Boss Storm Claw summons a mid-match Lion ambush & boost — win for +280 Boss Coins!',
  },
  100: {
    title: 'Jumanji Grand Emperor Boss',
    rival: 'Emperor Apex',
    coinBonus: 350,
    summary:
      '20-turn Final Boss! Emperor Apex shifts a hazard & surges forward mid-match — conquer Tile 100 for +350 Boss Coins!',
  },
};

export function getSpecialTwistForLevel(level: number): SpecialLevelTwist | null {
  if (level % 20 === 0) {
    const boss = BOSS_STAGE_CONFIGS[level] ?? BOSS_STAGE_CONFIGS[100];
    return {
      kind: 'boss',
      isBoss: true,
      title: `${boss.title} Showdown`,
      badgeLabel: `BOSS SHOWDOWN · LV ${level}`,
      description: boss.summary,
      accentColor: 'text-rose-200 border-amber-400/80',
      bossRivalName: boss.rival,
      bossCoinBonus: boss.coinBonus,
    };
  }

  if (level % 5 === 0) {
    const slot = Math.floor((level % 20) / 5); // 1 -> 5s, 2 -> 10s, 3 -> 15s
    if (slot === 1) {
      return {
        kind: 'stampede',
        isBoss: false,
        title: 'Wild Stampede & Wind Gusts',
        badgeLabel: `MILESTONE TWIST · LV ${level}`,
        description:
          'Stampede Wind tiles push/pull tokens with +20 Coin bursts! Extra Lion Bites & +3 Stampede Boosts active.',
        accentColor: 'text-orange-200 border-orange-400/70',
      };
    }
    if (slot === 2) {
      return {
        kind: 'coin_rush',
        isBoss: false,
        title: 'Cursed Six & Coin Rush',
        badgeLabel: `MILESTONE TWIST · LV ${level}`,
        description:
          'Every 6 rolled pays +15 Coins (3rd 6 still crashes)! Extra Stars, Mystery Chests & +25 Coins on Shields.',
        accentColor: 'text-amber-200 border-amber-400/70',
      };
    }
    return {
      kind: 'quicksand',
      isBoss: false,
      title: 'Quicksand & Warp Surge',
      badgeLabel: `MILESTONE TWIST · LV ${level}`,
      description:
        'Swampy Mud Traps plunge tokens deep while Linked Warp Chains pop you out across the board!',
      accentColor: 'text-yellow-200 border-yellow-500/70',
    };
  }

  return null;
}


