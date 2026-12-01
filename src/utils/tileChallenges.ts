import { TileChallengeKind, VoiceLanguage } from '../types/game';

export interface RiddleChallengeData {
  kind: 'riddle';
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctIndex: number;
  funFactEn: string;
  funFactHi: string;
  durationSec: number;
  winSteps: number;
  winCoins: number;
  loseSteps: number;
}

export interface PuzzleChallengeData {
  kind: 'puzzle';
  categoryLabel: string;
  promptEn: string;
  promptHi: string;
  options: string[];
  correctIndex: number;
  durationSec: number;
  winSteps: number;
  winCoins: number;
  loseSteps: number;
}

export interface RiskChallengeData {
  kind: 'risk';
  titleEn: string;
  titleHi: string;
  promptEn: string;
  promptHi: string;
  safeSteps: number;
  safeCoins: number;
  gambleWinSteps: number;
  gambleWinCoins: number;
  gambleLoseSteps: number;
  winChance: number; // e.g. 0.58 early, 0.52 late
}

export type ActiveTileChallenge =
  | { tileNumber: number; level: number; data: RiddleChallengeData }
  | { tileNumber: number; level: number; data: PuzzleChallengeData }
  | { tileNumber: number; level: number; data: RiskChallengeData };

interface RiddleEntry {
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctIndex: number;
  funFactEn: string;
  funFactHi: string;
}

const RIDDLE_BANK: RiddleEntry[] = [
  {
    promptEn: 'I have hands and a face, yet I never hold a dice or smile. What am I?',
    promptHi: 'मेरे पास हाथ और चेहरा है, पर मैं न पासा पकड़ता हूँ और न मुस्कुराता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Clock', 'A Mirror', 'A Lion', 'A Book'],
    optionsHi: ['घड़ी', 'आईना', 'शेर', 'किताब'],
    correctIndex: 0,
    funFactEn: 'Tick-tock! A clock has hands and a face!',
    funFactHi: 'टिक-टॉक! घड़ी के हाथ और चेहरा दोनों होते हैं!',
  },
  {
    promptEn: 'What gets wetter and wetter the more it dries?',
    promptHi: 'ऐसी कौन-सी चीज़ है जो जितना सुखाती है, उतनी ही गीली होती जाती है?',
    optionsEn: ['A River', 'A Towel', 'A Sponge Boat', 'A Cloud'],
    optionsHi: ['नदी', 'तौलिया', 'कागज़ की नाव', 'बादल'],
    correctIndex: 1,
    funFactEn: 'A towel soaks up water as it dries you!',
    funFactHi: 'तौलिया पोंछते-पोंछते खुद गीला हो जाता है!',
  },
  {
    promptEn: 'I have six faces and twenty-one eyes, yet I cannot see a thing. What am I?',
    promptHi: 'मेरे 6 चेहरे और 21 आँखें (बिंदियाँ) हैं, पर मैं कुछ देख नहीं सकता। मैं क्या हूँ?',
    optionsEn: ['A Dice', 'A Spider', 'A Beehive', 'A Lantern'],
    optionsHi: ['पासा (Dice)', 'मकड़ी', 'मधुमक्खी का छत्ता', 'लालटेन'],
    correctIndex: 0,
    funFactEn: '1+2+3+4+5+6 = 21 spots on a standard die!',
    funFactHi: 'पासे के सभी अंकों का जोड़ 21 होता है!',
  },
  {
    promptEn: 'I am yellow, curved, and monkeys love to race for me. What am I?',
    promptHi: 'मैं पीला और मुड़ा हुआ हूँ, और बंदर मुझे देखते ही दौड़ पड़ते हैं। मैं क्या हूँ?',
    optionsEn: ['A Mango', 'A Banana', 'A Moon', 'A Lemon'],
    optionsHi: ['आम', 'केला', 'चाँद', 'नींबू'],
    correctIndex: 1,
    funFactEn: 'Monkeys go wild for golden bananas!',
    funFactHi: 'बंदरों का सबसे पसंदीदा फल केला है!',
  },
  {
    promptEn: 'What has keys that open no locks, and space with no rooms?',
    promptHi: 'किसके पास चाबियाँ (Keys) हैं पर कोई ताला नहीं, और जगह (Space) है पर कमरा नहीं?',
    optionsEn: ['A Treasure Chest', 'A Keyboard', 'A Map', 'A Castle'],
    optionsHi: ['खज़ाना पेटी', 'कीबोर्ड', 'नक्शा', 'किला'],
    correctIndex: 1,
    funFactEn: 'A keyboard has keys and a spacebar!',
    funFactHi: 'कीबोर्ड में Keys और Space दोनों होते हैं!',
  },
  {
    promptEn: 'What belongs to you, yet everyone else uses it far more than you do?',
    promptHi: 'ऐसी कौन-सी चीज़ है जो आपकी अपनी है, पर दूसरे लोग आपसे ज़्यादा उसका इस्तेमाल करते हैं?',
    optionsEn: ['Your Name', 'Your Shoes', 'Your Hat', 'Your Coin'],
    optionsHi: ['आपका नाम', 'आपके जूते', 'आपकी टोपी', 'आपका सिक्का'],
    correctIndex: 0,
    funFactEn: 'Friends call your name all day long!',
    funFactHi: 'सभी लोग आपको आपके नाम से ही बुलाते हैं!',
  },
  {
    promptEn: 'What goes up whenever rain comes down?',
    promptHi: 'जब बारिश नीचे आती है तो क्या चीज़ ऊपर जाती है?',
    optionsEn: ['A Kite', 'An Umbrella', 'A Boulder', 'A Ship'],
    optionsHi: ['पतंग', 'छतरी', 'चट्टान', 'जहाज़'],
    correctIndex: 1,
    funFactEn: 'Pop open that umbrella when the rain starts!',
    funFactHi: 'बारिश शुरू होते ही छतरी ऊपर खुलती है!',
  },
  {
    promptEn: 'I roar across the jungle with a golden mane. Who am I?',
    promptHi: 'सुनहरे बालों के साथ जंगल में मेरी दहाड़ गूंजती है। मैं कौन हूँ?',
    optionsEn: ['A Wolf', 'A Lion', 'An Eagle', 'A Cobra'],
    optionsHi: ['भेड़िया', 'शेर', 'बाज़', 'नाग'],
    correctIndex: 1,
    funFactEn: 'The Lion King rules the savanna tiles!',
    funFactHi: 'शेर जंगल का राजा कहलाता है!',
  },
  {
    promptEn: 'The more you take away from me, the bigger I grow! What am I?',
    promptHi: 'मुझमें से जितना निकालोगे, मैं उतना ही बड़ा होता जाऊँगा। बताओ मैं क्या हूँ?',
    optionsEn: ['A Hole', 'A Cake', 'A Mountain', 'A Tree'],
    optionsHi: ['गड्ढा', 'केक', 'पहाड़', 'पेड़'],
    correctIndex: 0,
    funFactEn: 'Digging out dirt makes a hole wider and deeper!',
    funFactHi: 'जितनी मिट्टी खोदोगे, गड्ढा उतना ही बड़ा होगा!',
  },
  {
    promptEn: 'I follow you everywhere in bright sun, yet vanish in the dark. What am I?',
    promptHi: 'धूप में मैं हर जगह तुम्हारे साथ चलता हूँ, पर अंधेरे में गायब हो जाता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Parrot', 'Your Shadow', 'A Compass', 'A Wind Gust'],
    optionsHi: ['तोता', 'आपकी परछाईं', 'दिशा सूचक', 'हवा का झोंका'],
    correctIndex: 1,
    funFactEn: 'Shadows only appear where light shines!',
    funFactHi: 'परछाईं सिर्फ़ रोशनी में ही बनती है!',
  },
  {
    promptEn: 'What has teeth all along its edge, yet can never take a single bite?',
    promptHi: 'किसके दांत तो बहुत सारे हैं, पर वह कभी काट नहीं सकता?',
    optionsEn: ['A Tiger', 'A Comb', 'A Crocodile', 'A Trap'],
    optionsHi: ['बाघ', 'कंघी', 'मगरमच्छ', 'जाल'],
    correctIndex: 1,
    funFactEn: 'A comb has neat rows of teeth for brushing hair!',
    funFactHi: 'कंघी के दांत सिर्फ़ बाल संवारने के काम आते हैं!',
  },
  {
    promptEn: 'I have cities without houses, rivers without water, and roads without cars. What am I?',
    promptHi: 'मेरे अंदर शहर हैं पर घर नहीं, नदियाँ हैं पर पानी नहीं, और सड़कें हैं पर गाड़ियाँ नहीं। मैं क्या हूँ?',
    optionsEn: ['A Desert', 'A Map', 'A Cloud', 'A Drum'],
    optionsHi: ['रेगिस्तान', 'नक्शा (Map)', 'बादल', 'ढोल'],
    correctIndex: 1,
    funFactEn: 'Every explorer reads a treasure map!',
    funFactHi: 'नक्शे पर शहर और नदियाँ बिना पानी-घर के दिखती हैं!',
  },
  {
    promptEn: 'What word is spelled wrong in every single dictionary?',
    promptHi: 'अंग्रेज़ी का कौन-सा शब्द हर डिक्शनरी में "Wrong" ही लिखा होता है?',
    optionsEn: ['Wrong', 'Puzzle', 'Jungle', 'Banana'],
    optionsHi: ['Wrong', 'Puzzle', 'Jungle', 'Banana'],
    correctIndex: 0,
    funFactEn: 'Haha! "Wrong" is always spelled W-R-O-N-G!',
    funFactHi: 'हाहा! "Wrong" शब्द की स्पेलिंग हमेशा Wrong ही होती है!',
  },
  {
    promptEn: 'I am full of holes, yet I can still hold lots of water. What am I?',
    promptHi: 'मुझमें बहुत सारे छेद हैं, फिर भी मैं ढेर सारा पानी रोक सकता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Basket', 'A Sponge', 'A Net', 'A Wheel'],
    optionsHi: ['टोकरी', 'स्पंज (Sponge)', 'जाल', 'पहिया'],
    correctIndex: 1,
    funFactEn: 'A sponge traps water inside its tiny pores!',
    funFactHi: 'स्पंज अपने छोटे-छोटे छेदों में पानी सोख लेता है!',
  },
  {
    promptEn: 'Which month of the year has 28 days?',
    promptHi: 'साल के किस महीने में 28 दिन होते हैं?',
    optionsEn: ['Only February', 'All 12 Months', 'Only December', 'Only July'],
    optionsHi: ['सिर्फ़ फरवरी', 'सभी 12 महीने', 'सिर्फ़ दिसंबर', 'सिर्फ़ जुलाई'],
    correctIndex: 1,
    funFactEn: 'Every single month has at least 28 days!',
    funFactHi: 'हर महीने में कम से कम 28 दिन तो होते ही हैं!',
  },
  {
    promptEn: 'I shine bright in the night sky and guide sailors, yet I have no plug or battery. What am I?',
    promptHi: 'मैं रात के आसमान में चमकता हूँ, पर न मेरे पास बैटरी है न बिजली। मैं क्या हूँ?',
    optionsEn: ['A Star', 'A Torch', 'A Coin', 'A Shield'],
    optionsHi: ['तारा', 'टॉर्च', 'सिक्का', 'ढाल'],
    correctIndex: 0,
    funFactEn: 'Stars twinkle across the jungle night sky!',
    funFactHi: 'तारे बिना बिजली के आसमान में चमकते हैं!',
  },
];

function shuffleOptionsWithAnswer<T>(
  items: T[],
  correctIndex: number,
  seed: number
): { items: T[]; correctIndex: number } {
  const indexed = items.map((item, idx) => ({ item, isCorrect: idx === correctIndex }));
  // Deterministic Fisher-Yates using seed
  let s = seed >>> 0;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = tmp;
  }
  return {
    items: indexed.map((x) => x.item),
    correctIndex: indexed.findIndex((x) => x.isCorrect),
  };
}

export function buildRiddleChallenge(
  tileNumber: number,
  level: number
): RiddleChallengeData {
  const idx = (level * 7 + tileNumber * 3 + Math.floor(Math.random() * 5)) % RIDDLE_BANK.length;
  const entry = RIDDLE_BANK[idx];
  const seed = level * 997 + tileNumber * 131 + Math.floor(Math.random() * 97);

  // Pair EN and HI options before shuffling so indices stay aligned
  const paired = entry.optionsEn.map((en, i) => ({
    en,
    hi: entry.optionsHi[i] ?? en,
  }));
  const shuffled = shuffleOptionsWithAnswer(paired, entry.correctIndex, seed);

  const isLate = level >= 61;
  const isMid = level >= 21 && level < 61;

  return {
    kind: 'riddle',
    promptEn: entry.promptEn,
    promptHi: entry.promptHi,
    optionsEn: shuffled.items.map((p) => p.en),
    optionsHi: shuffled.items.map((p) => p.hi),
    correctIndex: shuffled.correctIndex,
    funFactEn: entry.funFactEn,
    funFactHi: entry.funFactHi,
    durationSec: isLate ? 11 : isMid ? 13 : 15,
    winSteps: isLate ? 5 : 4,
    winCoins: isLate ? 25 : isMid ? 20 : 15,
    loseSteps: isLate ? 4 : 3,
  };
}

export function buildPuzzleChallenge(
  tileNumber: number,
  level: number
): PuzzleChallengeData {
  const isLate = level >= 61;
  const isMid = level >= 21 && level < 61;
  const variant = (tileNumber + level + Math.floor(Math.random() * 3)) % 4;
  const seed = level * 733 + tileNumber * 53 + Math.floor(Math.random() * 500);

  const winSteps = isLate ? 5 : 4;
  const winCoins = isLate ? 25 : isMid ? 20 : 15;
  const loseSteps = isLate ? 5 : 3;
  const durationSec = isLate ? 10 : isMid ? 12 : 14;

  if (variant === 0) {
    // Fast Arithmetic Puzzle scaled to level
    const a = isLate
      ? 14 + ((tileNumber * 3) % 19)
      : isMid
      ? 9 + ((tileNumber * 2) % 14)
      : 4 + (tileNumber % 9);
    const b = isLate ? 7 + (level % 9) : isMid ? 5 + (level % 7) : 2 + (level % 6);
    const c = isLate ? 3 + (tileNumber % 5) : 0;
    const ans = isLate ? a + b - c : a + b;
    const expr = isLate ? `${a} + ${b} - ${c} = ?` : `${a} + ${b} = ?`;
    const distractors = [ans - 2, ans + 3, ans + 1];
    const shuffled = shuffleOptionsWithAnswer(
      [String(ans), ...distractors.map(String)],
      0,
      seed
    );
    return {
      kind: 'puzzle',
      categoryLabel: 'Speed Math',
      promptEn: `Solve fast: ${expr}`,
      promptHi: `जल्दी हल करें: ${expr}`,
      options: shuffled.items,
      correctIndex: shuffled.correctIndex,
      durationSec,
      winSteps,
      winCoins,
      loseSteps,
    };
  }

  if (variant === 1) {
    // Number Sequence Pattern
    const start = 2 + (tileNumber % 7);
    const step = isLate ? 4 + (level % 4) : isMid ? 3 + (level % 3) : 2 + (level % 3);
    const n1 = start;
    const n2 = start + step;
    const n3 = start + step * 2;
    const n4 = start + step * 3;
    const ans = start + step * 4;
    const shuffled = shuffleOptionsWithAnswer(
      [String(ans), String(ans + step), String(ans - 1), String(ans + 2)],
      0,
      seed
    );
    return {
      kind: 'puzzle',
      categoryLabel: 'Pattern Lock',
      promptEn: `Next number: ${n1}, ${n2}, ${n3}, ${n4}, ?`,
      promptHi: `अगला नंबर चुनें: ${n1}, ${n2}, ${n3}, ${n4}, ?`,
      options: shuffled.items,
      correctIndex: shuffled.correctIndex,
      durationSec,
      winSteps,
      winCoins,
      loseSteps,
    };
  }

  if (variant === 2) {
    // Visual Emoji / Symbol Odd-One-Out or Sequence
    const sets = [
      { seq: '🍌 🍍 🍌 🍍 🍌 ?', ans: '🍍', wrong: ['🍌', '💣', '🪨'] },
      { seq: '💎 ⭐ 💎 ⭐ 💎 ?', ans: '⭐', wrong: ['💎', '🔥', '🧱'] },
      { seq: '🦁 🦊 🦁 🦊 🦁 ?', ans: '🦊', wrong: ['🦁', '🐸', '🐍'] },
      { seq: '⚡ 🛡️ ⚡ 🛡️ ⚡ ?', ans: '🛡️', wrong: ['⚡', '❄️', '🪙'] },
    ];
    const chosen = sets[(tileNumber + level) % sets.length];
    const shuffled = shuffleOptionsWithAnswer(
      [chosen.ans, ...chosen.wrong],
      0,
      seed
    );
    return {
      kind: 'puzzle',
      categoryLabel: 'Symbol Match',
      promptEn: `Complete the code: ${chosen.seq}`,
      promptHi: `पैटर्न पूरा करें: ${chosen.seq}`,
      options: shuffled.items,
      correctIndex: shuffled.correctIndex,
      durationSec,
      winSteps,
      winCoins,
      loseSteps,
    };
  }

  // Variant 3: Quick Tile Target Puzzle (What roll hits target?)
  const from = 30 + (tileNumber % 40);
  const delta = isLate ? 9 + (level % 7) : 4 + (level % 5);
  const to = from + delta;
  const shuffled = shuffleOptionsWithAnswer(
    [`+${delta}`, `+${delta + 2}`, `+${Math.max(1, delta - 1)}`, `+${delta + 4}`],
    0,
    seed
  );
  return {
    kind: 'puzzle',
    categoryLabel: 'Jump Radar',
    promptEn: `Jump from Tile ${from} to Tile ${to} — how many steps?`,
    promptHi: `टाइल ${from} से टाइल ${to} तक कितने कदम चाहिए?`,
    options: shuffled.items,
    correctIndex: shuffled.correctIndex,
    durationSec,
    winSteps,
    winCoins,
    loseSteps,
  };
}

export function buildRiskChallenge(
  tileNumber: number,
  level: number
): RiskChallengeData {
  const isHighStakes = level >= 41;
  return {
    kind: 'risk',
    titleEn: isHighStakes ? 'High-Stakes Vault Dare!' : 'Jungle Risk & Reward!',
    titleHi: isHighStakes ? 'बड़ा जोखिम, बड़ा इनाम!' : 'खतरा या इनाम चुनें!',
    promptEn:
      'Play it safe for a small hop, OR risk the Gold Coin Flip for a mega leap!',
    promptHi:
      'सुरक्षित छोटा कदम चुनें, या बड़े इनाम के लिए गोल्ड कॉइन टॉस का रिस्क लें!',
    safeSteps: 1,
    safeCoins: 5,
    gambleWinSteps: isHighStakes ? 5 : 4,
    gambleWinCoins: isHighStakes ? 30 : 25,
    gambleLoseSteps: isHighStakes ? 5 : 3,
    winChance: level >= 61 ? 0.54 : 0.62,
  };
}

export function createChallengeForTile(
  kind: TileChallengeKind,
  tileNumber: number,
  level: number
): ActiveTileChallenge {
  if (kind === 'riddle') {
    return {
      tileNumber,
      level,
      data: buildRiddleChallenge(tileNumber, level),
    };
  }
  if (kind === 'puzzle') {
    return {
      tileNumber,
      level,
      data: buildPuzzleChallenge(tileNumber, level),
    };
  }
  return {
    tileNumber,
    level,
    data: buildRiskChallenge(tileNumber, level),
  };
}

export function getChallengePromptText(
  lang: VoiceLanguage,
  en: string,
  hi: string
): string {
  return lang === 'hi' ? hi : en;
}
