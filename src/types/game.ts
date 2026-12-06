export type TileType =
  | 'start'
  | 'normal'
  | 'boost'
  | 'trap'
  | 'star'
  | 'riddle'
  | 'puzzle'
  | 'minigame'
  | 'risk'
  | 'clash'
  | 'lion'
  | 'cobra'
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
  | 'savanna_lion'
  | 'swift_fox'
  | 'crown_rook'
  | 'sky_dragon'
  | 'titan_golem'
  | 'solar_phoenix'
  | 'storm_falcon'
  | 'abyss_hydra'
  | 'astral_wolf'
  | 'chrono_monarch'
  | 'giant_panda_cub'
  | 'mandrill_monkey';

export interface TokenSkin {
  id: TokenStyleId;
  name: string;
  subtitle: string;
  cost: number;
  primaryHex: number;
  accentHex: number;
  badgeColor: string;
  powerName: string;
  powerDescription: string;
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
  sceneryStyle: 'savanna' | 'comic' | 'canyon' | 'crystal' | 'arcade' | 'volcanic' | 'sky' | 'jungle' | 'temple' | 'village' | 'pirate' | 'aurora' | 'ruins';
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
  streakBonusCoins?: number;
  bestStreak?: number;
}

export type DramaticEventKind =
  | 'riddle'
  | 'puzzle'
  | 'minigame'
  | 'risk'
  | 'clash'
  | 'lion'
  | 'cobra'
  | 'mud'
  | 'portal'
  | 'gotostart'
  | 'chest'
  | 'wind'
  | 'shield'
  | 'crash'
  | 'final_stretch'
  | 'curiosity'
  | 'surprise'
  | 'boss_twist'
  | 'victory';

export interface DramaticEventNotice {
  kind: DramaticEventKind;
  title: string;
  reason: string;
  detail: string;
}

export type TileChallengeKind = 'riddle' | 'puzzle' | 'risk' | 'clash';

export interface TileChallengeResolution {
  won: boolean;
  stepsDelta: number;
  coinsDelta: number;
  rivalDelta?: number;
  summary: string;
}

export type VoiceLanguage = 'en' | 'hi';

export type VoiceStyleId = 'chulbul_kid' | 'masti_host' | 'natkhat_commentator';

export interface AudioSettings {
  musicVolume: number; // 0..100
  voiceVolume: number; // 0..100
  sfxVolume: number; // 0..100
}

export type BgmMood = 'adventure' | 'boss' | 'suspense';

export type DailyMissionCategory =
  | 'roll_dice'
  | 'roll_sixes'
  | 'climb_or_boost'
  | 'treasure_or_star'
  | 'complete_level'
  | 'boss_or_challenge';

export type DailyMissionRewardPowerUp = 'shield' | 'turbo' | 'lucky';

export interface DailyMission {
  id: string;
  category: DailyMissionCategory;
  title: string;
  description: string;
  target: number;
  progress: number;
  claimed: boolean;
  rewardCoins: number;
  rewardPowerUp?: DailyMissionRewardPowerUp;
}

export interface DailyMissionsState {
  dayKey: string;
  missions: DailyMission[];
}

export type MysteryChestPowerUp = 'turbo' | 'shield' | 'freeze' | 'lucky';

export interface MysteryChestReward {
  coins: number;
  powerUp?: MysteryChestPowerUp;
  powerUpCount?: number;
  label: string;
}

export interface MysteryChestEntry {
  id: string;
  reason: string;
  unlockedAt: string;
  opened: boolean;
  reward?: MysteryChestReward;
}

export interface LuckySpinSegment {
  id: string;
  label: string;
  shortLabel: string;
  coins: number;
  powerUp?: MysteryChestPowerUp;
  grantChest?: boolean;
  colorHex: string;
  accentHex: string;
}

export interface LuckySpinState {
  dayKey: string;
  dailyFreeUsed: boolean;
  bonusSpins: number;
  lastRewardLabel: string | null;
}

export interface LoginDayReward {
  day: number; // 1..7
  title: string;
  coins: number;
  powerUp?: MysteryChestPowerUp;
  grantChest?: boolean;
}

export interface LoginRewardsState {
  currentDayIndex: number; // 0..6
  claimedDays: boolean[];
  lastClaimDateKey: string | null;
}

export type MysteryMiniGameId =
  | 'trap_dash'
  | 'lucky_sixes'
  | 'banana_dodge'
  | 'boss_chase'
  | 'ladder_sprint'
  | 'warp_portal'
  | 'coin_rush'
  | 'danger_run';

export interface MysteryMiniGameDef {
  id: MysteryMiniGameId;
  title: string;
  tagline: string;
  howToPlay: string;
  durationSec: number;
  targetScore: number;
  accentColor: string;
  accentHex: number;
  rewardCoins: number;
  rewardPowerUp: MysteryChestPowerUp;
  unlockMilestoneLabel: string;
}

export interface MysteryMiniGamesProgress {
  unlockedIds: MysteryMiniGameId[];
  completedCounts: Partial<Record<MysteryMiniGameId, number>>;
  bestScores: Partial<Record<MysteryMiniGameId, number>>;
  totalWins: number;
}

