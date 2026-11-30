export type TileType =
  | 'start'
  | 'normal'
  | 'boost'
  | 'trap'
  | 'star'
  | 'ladder'
  | 'snake'
  | 'lion'
  | 'mud'
  | 'portal'
  | 'gotostart'
  | 'chest'
  | 'wind'
  | 'finish';

export interface TileData {
  number: number; // 1 to 100
  type: TileType;
  linkTo?: number;
  x: number;
  z: number;
  row: number;
  col: number;
}

export type DifficultyTier = 'Easy' | 'Advance' | 'Medium' | 'Hard' | 'Master';

export type GameMode = 'ai' | 'online';

export type TurnOwner = 'player' | 'rival';

export type GamePhase =
  | 'splash'
  | 'menu'
  | 'matchmaking'
  | 'playing'
  | 'finished';

export type TokenStyleId =
  | 'knight'
  | 'lion'
  | 'fox'
  | 'crown'
  | 'dragon'
  | 'crystal_boy'
  | 'crystal_girl'
  | 'crystal_mom'
  | 'crystal_dad'
  | 'crystal_grandparent'
  | 'crystal_friend';

export interface TokenSkin {
  id: TokenStyleId;
  name: string;
  subtitle: string;
  cost: number;
  primaryHex: number;
  accentHex: number;
  badgeColor: string;
}

export interface PowerUpsState {
  turboCount: number;
  turboArmed: boolean;
  shieldCount: number;
  shieldArmed: boolean;
  freezeCount: number;
  luckyCount: number;
  luckyArmed: boolean;
}

export interface RivalProfile {
  name: string;
  title: string;
  region: string;
  rating: number;
}

export interface LevelTheme {
  id: number;
  name: string;
  subtitle: string;
  difficulty: DifficultyTier;
  twistTitle: string;
  twistDescription: string;
  skyTop: string;
  skyBottom: string;
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  deckHex: number;
  deckRimHex: number;
  gridLineHex: number;
  groundHex: number;
  tileBaseHex: number;
  tileAltHex: number;
  tileBorderHex: number;
  tileTextHex: string;
  keyLightHex: number;
  keyLightIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  rimLightHex: number;
  particleHex: number;
  accentCss: string;
  sceneryStyle: 'savanna' | 'comic' | 'canyon' | 'crystal' | 'arcade' | 'volcanic';
}

export type LevelGroupTwistId =
  | 'classic'
  | 'hazard_rush'
  | 'warp_chains'
  | 'rival_streaks'
  | 'grand_finale';

export interface LevelGroupTwist {
  groupIndex: number; // 0..4
  id: LevelGroupTwistId;
  rangeLabel: string;
  minLevel: number;
  maxLevel: number;
  title: string;
  tagline: string;
  description: string;
  accentColor: string;
}

export type SpecialLevelTwistKind = 'boss' | 'stampede' | 'coin_rush' | 'quicksand';

export interface SpecialLevelTwist {
  kind: SpecialLevelTwistKind;
  isBoss: boolean;
  title: string;
  badgeLabel: string;
  description: string;
  accentColor: string;
  bossRivalName?: string;
  bossCoinBonus?: number;
}

export interface MatchResult {
  winner: TurnOwner;
  lossReason?: 'rival_finished' | 'out_of_turns';
  level: number;
  difficulty: DifficultyTier;
  mode: GameMode;
  rivalName: string;
  playerTile: number;
  rivalTile: number;
  pointsEarned: number;
  coinsEarned: number;
  totalScore: number;
  turnsTaken: number;
  starsCollected: number;
  trapsBlocked: number;
  isBossLevel?: boolean;
  bossCoinBonus?: number;
}

export type DramaticEventKind =
  | 'snake'
  | 'ladder'
  | 'lion'
  | 'mud'
  | 'portal'
  | 'gotostart'
  | 'chest'
  | 'wind'
  | 'shield'
  | 'crash'
  | 'final_stretch'
  | 'curiosity'
  | 'boss_twist'
  | 'victory';

export interface DramaticEventNotice {
  kind: DramaticEventKind;
  title: string;
  reason: string;
  detail: string;
}

export type VoiceLanguage = 'en' | 'hi';

export type BgmMood = 'adventure' | 'boss' | 'suspense';


