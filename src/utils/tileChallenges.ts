import { VisualCardId } from '../components/VisualCardArt';
import { TileChallengeKind, VoiceLanguage } from '../types/game';

export type ChallengeSubCategory = 'riddle' | 'gk' | 'filmy' | 'visual' | 'puzzle';

export interface RiddleChallengeData {
  kind: 'riddle';
  subCategory: 'riddle' | 'gk' | 'filmy' | 'visual';
  visualId?: VisualCardId;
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
  winChance: number;
}

export interface ClashTacticMove {
  id: 'strike' | 'steal' | 'ambush';
  labelEn: string;
  labelHi: string;
  rewardEn: string;
  rewardHi: string;
  winChance: number;
  winSteps: number;
  winCoins: number;
  winRivalDelta: number;
  loseSteps: number;
  loseCoins: number;
}

export interface ClashChallengeData {
  kind: 'clash';
  rivalName: string;
  clashStyle: 'duel' | 'blitz';
  titleEn: string;
  titleHi: string;
  promptEn: string;
  promptHi: string;
  durationSec: number;
  tactics?: ClashTacticMove[];
  blitzQuiz?: {
    subCategory: 'gk' | 'filmy' | 'visual' | 'riddle';
    visualId?: VisualCardId;
    optionsEn: string[];
    optionsHi: string[];
    correctIndex: number;
    winSteps: number;
    winCoins: number;
    winRivalDelta: number;
    loseSteps: number;
    loseCoins: number;
  };
}

export type ActiveTileChallenge =
  | { tileNumber: number; level: number; data: RiddleChallengeData }
  | { tileNumber: number; level: number; data: PuzzleChallengeData }
  | { tileNumber: number; level: number; data: RiskChallengeData }
  | { tileNumber: number; level: number; data: ClashChallengeData };

interface QuizEntry {
  id: string;
  visualId?: VisualCardId;
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctIndex: number;
  funFactEn: string;
  funFactHi: string;
}

const RIDDLE_BANK: QuizEntry[] = [
  {
    id: 'rid_clock',
    promptEn: 'I have hands and a face, yet I never hold a dice or smile. What am I?',
    promptHi: 'मेरे पास हाथ और चेहरा है, पर मैं न पासा पकड़ता हूँ और न मुस्कुराता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Clock', 'A Mirror', 'A Lion', 'A Book'],
    optionsHi: ['घड़ी', 'आईना', 'शेर', 'किताब'],
    correctIndex: 0,
    funFactEn: 'Tick-tock! A clock has hands and a face!',
    funFactHi: 'टिक-टॉक! घड़ी के हाथ और चेहरा दोनों होते हैं!',
  },
  {
    id: 'rid_towel',
    promptEn: 'What gets wetter and wetter the more it dries?',
    promptHi: 'ऐसी कौन-सी चीज़ है जो जितना सुखाती है, उतनी ही गीली होती जाती है?',
    optionsEn: ['A River', 'A Towel', 'A Boat', 'A Cloud'],
    optionsHi: ['नदी', 'तौलिया', 'नाव', 'बादल'],
    correctIndex: 1,
    funFactEn: 'A towel soaks up water as it dries you!',
    funFactHi: 'तौलिया पोंछते-पोंछते खुद गीला हो जाता है!',
  },
  {
    id: 'rid_dice',
    promptEn: 'I have six faces and twenty-one eyes, yet I cannot see a thing. What am I?',
    promptHi: 'मेरे 6 चेहरे और 21 आँखें (बिंदियाँ) हैं, पर मैं कुछ देख नहीं सकता। मैं क्या हूँ?',
    optionsEn: ['A Dice', 'A Spider', 'A Beehive', 'A Lantern'],
    optionsHi: ['पासा (Dice)', 'मकड़ी', 'मधुमक्खी का छत्ता', 'लालटेन'],
    correctIndex: 0,
    funFactEn: '1+2+3+4+5+6 = 21 spots on a standard die!',
    funFactHi: 'पासे के सभी अंकों का जोड़ 21 होता है!',
  },
  {
    id: 'rid_banana',
    promptEn: 'I am yellow, curved, and monkeys love to race for me. What am I?',
    promptHi: 'मैं पीला और मुड़ा हुआ हूँ, और बंदर मुझे देखते ही दौड़ पड़ते हैं। मैं क्या हूँ?',
    optionsEn: ['A Mango', 'A Banana', 'A Moon', 'A Lemon'],
    optionsHi: ['आम', 'केला', 'चाँद', 'नींबू'],
    correctIndex: 1,
    funFactEn: 'Monkeys go wild for golden bananas!',
    funFactHi: 'बंदरों का सबसे पसंदीदा फल केला है!',
  },
  {
    id: 'rid_keyboard',
    promptEn: 'What has keys that open no locks, and space with no rooms?',
    promptHi: 'किसके पास चाबियाँ (Keys) हैं पर कोई ताला नहीं, और जगह (Space) है पर कमरा नहीं?',
    optionsEn: ['A Treasure Chest', 'A Keyboard', 'A Map', 'A Castle'],
    optionsHi: ['खज़ाना पेटी', 'कीबोर्ड', 'नक्शा', 'किला'],
    correctIndex: 1,
    funFactEn: 'A keyboard has keys and a spacebar!',
    funFactHi: 'कीबोर्ड में Keys और Space दोनों होते हैं!',
  },
  {
    id: 'rid_name',
    promptEn: 'What belongs to you, yet everyone else uses it far more than you do?',
    promptHi: 'ऐसी कौन-सी चीज़ है जो आपकी अपनी है, पर दूसरे लोग आपसे ज़्यादा उसका इस्तेमाल करते हैं?',
    optionsEn: ['Your Name', 'Your Shoes', 'Your Hat', 'Your Coin'],
    optionsHi: ['आपका नाम', 'आपके जूते', 'आपकी टोपी', 'आपका सिक्का'],
    correctIndex: 0,
    funFactEn: 'Friends call your name all day long!',
    funFactHi: 'सभी लोग आपको आपके नाम से ही बुलाते हैं!',
  },
  {
    id: 'rid_umbrella',
    promptEn: 'What goes up whenever rain comes down?',
    promptHi: 'जब बारिश नीचे आती है तो क्या चीज़ ऊपर जाती है?',
    optionsEn: ['A Kite', 'An Umbrella', 'A Boulder', 'A Ship'],
    optionsHi: ['पतंग', 'छतरी', 'चट्टान', 'जहाज़'],
    correctIndex: 1,
    funFactEn: 'Pop open that umbrella when rain starts!',
    funFactHi: 'बारिश शुरू होते ही छतरी ऊपर खुलती है!',
  },
  {
    id: 'rid_hole',
    promptEn: 'The more you take away from me, the bigger I grow! What am I?',
    promptHi: 'मुझमें से जितना निकालोगे, मैं उतना ही बड़ा होता जाऊँगा। बताओ मैं क्या हूँ?',
    optionsEn: ['A Hole', 'A Cake', 'A Mountain', 'A Tree'],
    optionsHi: ['गड्ढा', 'केक', 'पहाड़', 'पेड़'],
    correctIndex: 0,
    funFactEn: 'Digging out dirt makes a hole wider and deeper!',
    funFactHi: 'जितनी मिट्टी खोदोगे, गड्ढा उतना ही बड़ा होगा!',
  },
  {
    id: 'rid_shadow',
    promptEn: 'I follow you everywhere in bright sun, yet vanish in the dark. What am I?',
    promptHi: 'धूप में मैं हर जगह तुम्हारे साथ चलता हूँ, पर अंधेरे में गायब हो जाता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Parrot', 'Your Shadow', 'A Compass', 'A Wind Gust'],
    optionsHi: ['तोता', 'आपकी परछाईं', 'दिशा सूचक', 'हवा का झोंका'],
    correctIndex: 1,
    funFactEn: 'Shadows only appear where light shines!',
    funFactHi: 'परछाईं सिर्फ़ रोशनी में ही बनती है!',
  },
  {
    id: 'rid_comb',
    promptEn: 'What has teeth all along its edge, yet can never take a single bite?',
    promptHi: 'किसके दांत तो बहुत सारे हैं, पर वह कभी काट नहीं सकता?',
    optionsEn: ['A Tiger', 'A Comb', 'A Crocodile', 'A Trap'],
    optionsHi: ['बाघ', 'कंघी', 'मगरमच्छ', 'जाल'],
    correctIndex: 1,
    funFactEn: 'A comb has neat rows of teeth for brushing hair!',
    funFactHi: 'कंघी के दांत सिर्फ़ बाल संवारने के काम आते हैं!',
  },
  {
    id: 'rid_map',
    promptEn: 'I have cities without houses, rivers without water, and roads without cars. What am I?',
    promptHi: 'मेरे अंदर शहर हैं पर घर नहीं, नदियाँ हैं पर पानी नहीं, और सड़कें हैं पर गाड़ियाँ नहीं। मैं क्या हूँ?',
    optionsEn: ['A Desert', 'A Map', 'A Cloud', 'A Drum'],
    optionsHi: ['रेगिस्तान', 'नक्शा (Map)', 'बादल', 'ढोल'],
    correctIndex: 1,
    funFactEn: 'Every explorer reads a treasure map!',
    funFactHi: 'नक्शे पर शहर और नदियाँ बिना पानी-घर के दिखती हैं!',
  },
  {
    id: 'rid_wrong',
    promptEn: 'What word is spelled wrong in every single dictionary?',
    promptHi: 'अंग्रेज़ी का कौन-सा शब्द हर डिक्शनरी में "Wrong" ही लिखा होता है?',
    optionsEn: ['Wrong', 'Puzzle', 'Jungle', 'Banana'],
    optionsHi: ['Wrong', 'Puzzle', 'Jungle', 'Banana'],
    correctIndex: 0,
    funFactEn: 'Haha! "Wrong" is always spelled W-R-O-N-G!',
    funFactHi: 'हाहा! "Wrong" शब्द की स्पेलिंग हमेशा Wrong ही होती है!',
  },
  {
    id: 'rid_sponge',
    promptEn: 'I am full of holes, yet I can still hold lots of water. What am I?',
    promptHi: 'मुझमें बहुत सारे छेद हैं, फिर भी मैं ढेर सारा पानी रोक सकता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Basket', 'A Sponge', 'A Net', 'A Wheel'],
    optionsHi: ['टोकरी', 'स्पंज (Sponge)', 'जाल', 'पहिया'],
    correctIndex: 1,
    funFactEn: 'A sponge traps water inside its tiny pores!',
    funFactHi: 'स्पंज अपने छोटे-छोटे छेदों में पानी सोख लेता है!',
  },
  {
    id: 'rid_months',
    promptEn: 'Which month of the year has 28 days?',
    promptHi: 'साल के किस महीने में 28 दिन होते हैं?',
    optionsEn: ['Only February', 'All 12 Months', 'Only December', 'Only July'],
    optionsHi: ['सिर्फ़ फरवरी', 'सभी 12 महीने', 'सिर्फ़ दिसंबर', 'सिर्फ़ जुलाई'],
    correctIndex: 1,
    funFactEn: 'Every single month has at least 28 days!',
    funFactHi: 'हर महीने में कम से कम 28 दिन तो होते ही हैं!',
  },
  {
    id: 'rid_echo',
    promptEn: 'I speak without a mouth and hear without ears, yet I answer in canyons. What am I?',
    promptHi: 'मैं बिना मुँह के बोलता हूँ और पहाड़ों में तुरंत जवाब देता हूँ। मैं क्या हूँ?',
    optionsEn: ['An Echo', 'A Flute', 'A Breeze', 'A Bell'],
    optionsHi: ['गूँज (Echo)', 'बाँसुरी', 'ठंडी हवा', 'घंटी'],
    correctIndex: 0,
    funFactEn: 'Shout in a canyon and your echo bounces back!',
    funFactHi: 'पहाड़ों में आवाज़ टकराकर गूँज बनकर लौटती है!',
  },
  {
    id: 'rid_candle',
    promptEn: 'My life is measured in hours; I shine bright while I melt down. What am I?',
    promptHi: 'जलकर रोशनी देता हूँ और धीरे-धीरे पिघलता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Candle', 'A Diamond', 'A Shield', 'An Anchor'],
    optionsHi: ['मोमबत्ती', 'हीरा', 'ढाल', 'लंगर'],
    correctIndex: 0,
    funFactEn: 'A tall candle glows warm as the wax melts!',
    funFactHi: 'मोमबत्ती पिघलते हुए भी उजाला फैलाती है!',
  },
  {
    id: 'rid_needle',
    promptEn: 'I have a single eye, yet I cannot see at all without a thread. What am I?',
    promptHi: 'मेरी एक आँख है, फिर भी बिना धागे के कुछ देख नहीं सकती। मैं क्या हूँ?',
    optionsEn: ['A Needle', 'A Tornado', 'A Potato', 'A Storm'],
    optionsHi: ['सुई', 'बवंडर', 'आलू', 'तूफ़ान'],
    correctIndex: 0,
    funFactEn: 'Tailors slip thread right through a needle’s eye!',
    funFactHi: 'सुई के छोटे-से छेद को ही उसकी आँख कहा जाता है!',
  },
  {
    id: 'rid_egg',
    promptEn: 'What treasure has no doors or hinges inside its smooth shell, yet must be broken to use?',
    promptHi: 'बिना दरवाज़े और बिना ताले का ऐसा कौन-सा खज़ाना है जिसे इस्तेमाल करने से पहले तोड़ना पड़ता है?',
    optionsEn: ['An Egg', 'A Chestnut', 'A Bell', 'A Drum'],
    optionsHi: ['अंडा', 'चेस्टनट', 'घंटी', 'ढोल'],
    correctIndex: 0,
    funFactEn: 'Crack an egg cleanly and breakfast is served!',
    funFactHi: 'अंडे को तोड़कर ही उसका उपयोग किया जा सकता है!',
  },
  {
    id: 'rid_calendar',
    promptEn: 'I have 365 pages or 12 neat boxes, yet I never tell a story. What am I?',
    promptHi: 'मुझमें 12 महीने और 365 दिन छिपे रहते हैं, पर मैं कहानी की किताब नहीं हूँ। मैं क्या हूँ?',
    optionsEn: ['A Calendar', 'A Compass', 'A Suitcase', 'A Piano'],
    optionsHi: ['कैलेंडर', 'कम्पास', 'सूटकेस', 'पियानो'],
    correctIndex: 0,
    funFactEn: 'A calendar keeps every birthday and festival on track!',
    funFactHi: 'कैलेंडर पूरे साल के हर दिन और त्योहार का हिसाब रखता है!',
  },
  {
    id: 'rid_stamp',
    promptEn: 'I stay stuck in one tiny corner, yet I can travel all around the world!',
    promptHi: 'मैं एक छोटे से कोने में चिपका रहता हूँ, फिर भी पूरी दुनिया घूम आता हूँ। मैं क्या हूँ?',
    optionsEn: ['A Postage Stamp', 'A Coin', 'A Steering Wheel', 'A Feather'],
    optionsHi: ['डाक टिकट', 'सिक्का', 'स्टीयरिंग', 'पंख'],
    correctIndex: 0,
    funFactEn: 'Postage stamps ride envelopes across oceans and continents!',
    funFactHi: 'चिट्ठी के कोने पर लगकर डाक टिकट दुनिया भर की सैर करता है!',
  },
];

const GK_BANK: QuizEntry[] = [
  {
    id: 'gk_mars',
    promptEn: 'Which planet in our solar system is famously called the "Red Planet"?',
    promptHi: 'सौर मंडल के किस ग्रह को "लाल ग्रह" (Red Planet) कहा जाता है?',
    optionsEn: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    optionsHi: ['शुक्र', 'मंगल (Mars)', 'बृहस्पति', 'शनि'],
    correctIndex: 1,
    funFactEn: 'Iron-rich rusty dust gives Mars its red glow!',
    funFactHi: 'मंगल की मिट्टी में आयरन ऑक्साइड होने से वह लाल दिखता है!',
  },
  {
    id: 'gk_everest',
    promptEn: 'What is the highest mountain peak on Earth?',
    promptHi: 'पृथ्वी की सबसे ऊँची पर्वत चोटी कौन-सी है?',
    optionsEn: ['Mount Kilimanjaro', 'Mount Everest', 'Mount Fuji', 'K2 Peak'],
    optionsHi: ['माउंट किलिमंजारो', 'माउंट एवरेस्ट', 'माउंट फ़ूजी', 'K2 चोटी'],
    correctIndex: 1,
    funFactEn: 'Mount Everest towers at 8,848.86 meters in the Himalayas!',
    funFactHi: 'माउंट एवरेस्ट हिमालय में दुनिया की सबसे ऊँची चोटी है!',
  },
  {
    id: 'gk_pacific',
    promptEn: 'Which is the largest and deepest ocean on our planet?',
    promptHi: 'दुनिया का सबसे बड़ा और सबसे गहरा महासागर कौन-सा है?',
    optionsEn: ['Indian Ocean', 'Pacific Ocean', 'Atlantic Ocean', 'Arctic Ocean'],
    optionsHi: ['हिंद महासागर', 'प्रशांत महासागर', 'अटलांटिक महासागर', 'आर्कटिक महासागर'],
    correctIndex: 1,
    funFactEn: 'The Pacific Ocean covers nearly one-third of Earth!',
    funFactHi: 'प्रशांत महासागर पृथ्वी के लगभग एक-तिहाई हिस्से को घेरता है!',
  },
  {
    id: 'gk_cheetah',
    promptEn: 'Which land animal is the fastest sprinter on Earth?',
    promptHi: 'ज़मीन पर दौड़ने वाला दुनिया का सबसे तेज़ जानवर कौन-सा है?',
    optionsEn: ['Cheetah', 'Greyhound', 'Gazelle', 'Leopard'],
    optionsHi: ['चीता', 'शिकारी कुत्ता', 'हिरण', 'तेंदुआ'],
    correctIndex: 0,
    funFactEn: 'A cheetah can burst past 100 km/h in just 3 seconds!',
    funFactHi: 'चीता कुछ ही सेकंड में 100 किमी/घंटा से ज़्यादा रफ़्तार पकड़ लेता है!',
  },
  {
    id: 'gk_bamboo',
    promptEn: 'What is the fastest-growing woody plant in the world, loved by giant pandas?',
    promptHi: 'पांडा का पसंदीदा और दुनिया का सबसे तेज़ी से बढ़ने वाला पौधा कौन-सा है?',
    optionsEn: ['Banyan', 'Bamboo', 'Cactus', 'Coconut Palm'],
    optionsHi: ['बरगद', 'बाँस (Bamboo)', 'कैक्टस', 'नारियल'],
    correctIndex: 1,
    funFactEn: 'Some bamboo species can shoot up nearly 90 cm in a single day!',
    funFactHi: 'बाँस एक ही दिन में लगभग एक मीटर तक बढ़ सकता है!',
  },
  {
    id: 'gk_rainbow',
    promptEn: 'How many main colors appear in a classic rainbow?',
    promptHi: 'इंद्रधनुष (Rainbow) में कुल कितने मुख्य रंग होते हैं?',
    optionsEn: ['5 Colors', '7 Colors', '9 Colors', '6 Colors'],
    optionsHi: ['5 रंग', '7 रंग', '9 रंग', '6 रंग'],
    correctIndex: 1,
    funFactEn: 'VIBGYOR — Violet, Indigo, Blue, Green, Yellow, Orange, Red!',
    funFactHi: 'इंद्रधनुष में पूरे 7 सुंदर रंग होते हैं!',
  },
  {
    id: 'gk_ganga',
    promptEn: 'Which sacred river is India’s longest flowing river within the country?',
    promptHi: 'भारत की सबसे लंबी पवित्र नदी कौन-सी है?',
    optionsEn: ['Yamuna', 'Ganga', 'Godavari', 'Narmada'],
    optionsHi: ['यमुना', 'गंगा', 'गोदावरी', 'नर्मदा'],
    correctIndex: 1,
    funFactEn: 'The mighty Ganga flows over 2,500 km across northern India!',
    funFactHi: 'गंगा नदी हिमालय से निकलकर 2,500 किमी से अधिक बहती है!',
  },
  {
    id: 'gk_oxygen',
    promptEn: 'Which gas do green trees release that humans and animals breathe to live?',
    promptHi: 'हरे पेड़-पौधे कौन-सी जीवनदायिनी गैस छोड़ते हैं जिससे हम साँस लेते हैं?',
    optionsEn: ['Oxygen', 'Nitrogen', 'Helium', 'Neon'],
    optionsHi: ['ऑक्सीजन', 'नाइट्रोजन', 'हीलियम', 'नियॉन'],
    correctIndex: 0,
    funFactEn: 'Trees make fresh Oxygen through sunlight photosynthesis!',
    funFactHi: 'पेड़ धूप की मदद से हमारे लिए ताज़ा ऑक्सीजन बनाते हैं!',
  },
  {
    id: 'gk_sahara',
    promptEn: 'Which giant hot desert stretches across northern Africa?',
    promptHi: 'अफ़्रीका महाद्वीप में फैला दुनिया का सबसे बड़ा गर्म रेगिस्तान कौन-सा है?',
    optionsEn: ['Thar Desert', 'Sahara Desert', 'Gobi Desert', 'Atacama Desert'],
    optionsHi: ['थार मरुस्थल', 'सहारा मरुस्थल', 'गोबी मरुस्थल', 'अटाकामा मरुस्थल'],
    correctIndex: 1,
    funFactEn: 'The Sahara is nearly as vast as the entire United States!',
    funFactHi: 'सहारा दुनिया का सबसे बड़ा गर्म रेगिस्तान है!',
  },
  {
    id: 'gk_jupiter',
    promptEn: 'Which giant planet is the largest planet in our solar system?',
    promptHi: 'हमारे सौर मंडल का सबसे बड़ा ग्रह कौन-सा है?',
    optionsEn: ['Neptune', 'Jupiter', 'Earth', 'Mercury'],
    optionsHi: ['वरुण', 'बृहस्पति (Jupiter)', 'पृथ्वी', 'बुध'],
    correctIndex: 1,
    funFactEn: 'Over 1,300 Earths could fit inside massive Jupiter!',
    funFactHi: 'बृहस्पति इतना विशाल है कि इसमें 1,300 से ज़्यादा पृथ्वी समा सकती हैं!',
  },
  {
    id: 'gk_honeybee',
    promptEn: 'Which tiny insect collects flower nectar to make golden honey?',
    promptHi: 'फूलों के रस से मीठा शहद कौन-सा छोटा कीट बनाता है?',
    optionsEn: ['Butterfly', 'Honeybee', 'Dragonfly', 'Ladybug'],
    optionsHi: ['तितली', 'मधुमक्खी', 'व्याध पतंग', 'लेडीबग'],
    correctIndex: 1,
    funFactEn: 'A hive of honeybees visits millions of blossoms for a jar of honey!',
    funFactHi: 'मधुमक्खियाँ लाखों फूलों से रस लाकर शहद तैयार करती हैं!',
  },
  {
    id: 'gk_tokyo',
    promptEn: 'What is the capital city of Japan, famous for cherry blossoms and bullet trains?',
    promptHi: 'जापान की राजधानी कौन-सी है, जो बुलेट ट्रेन और चेरी ब्लॉसम के लिए मशहूर है?',
    optionsEn: ['Kyoto', 'Tokyo', 'Osaka', 'Seoul'],
    optionsHi: ['क्योटो', 'टोक्यो', 'ओसाका', 'सियोल'],
    correctIndex: 1,
    funFactEn: 'Tokyo is the world’s largest metropolitan city!',
    funFactHi: 'टोक्यो जापान की आधुनिक और ऐतिहासिक राजधानी है!',
  },
  {
    id: 'gk_chameleon',
    promptEn: 'Which clever reptile is famous for shifting its skin color to match leaves?',
    promptHi: 'पत्तों और माहौल के हिसाब से अपना रंग बदलने वाला जीव कौन-सा है?',
    optionsEn: ['Chameleon', 'Tortoise', 'Crocodile', 'Cobra'],
    optionsHi: ['गिरगिट (Chameleon)', 'कछुआ', 'मगरमच्छ', 'नाग'],
    correctIndex: 0,
    funFactEn: 'Chameleons also swivel both eyes independently in different directions!',
    funFactHi: 'गिरगिट रंग बदलने के साथ दोनों आँखें अलग-अलग दिशा में घुमा सकता है!',
  },
  {
    id: 'gk_sundial',
    promptEn: 'Before modern clocks existed, which instrument used the Sun’s shadow to tell time?',
    promptHi: 'घड़ियों से पहले सूर्य की छाया से समय बताने वाला यंत्र क्या कहलाता था?',
    optionsEn: ['Compass', 'Sundial', 'Telescope', 'Barometer'],
    optionsHi: ['कम्पास', 'धूपघड़ी (Sundial)', 'दूरबीन', 'बैरोमीटर'],
    correctIndex: 1,
    funFactEn: 'Jaipur’s Jantar Mantar houses the world’s largest stone sundial!',
    funFactHi: 'जयपुर के जंतर-मंतर में दुनिया की सबसे बड़ी पत्थर की धूपघड़ी है!',
  },
  {
    id: 'gk_whale',
    promptEn: 'Which giant ocean creature is the largest animal ever known to live on Earth?',
    promptHi: 'पृथ्वी पर रहने वाला अब तक का सबसे विशाल जीव कौन-सा है?',
    optionsEn: ['Blue Whale', 'African Elephant', 'Great White Shark', 'Giant Squid'],
    optionsHi: ['ब्लू व्हेल', 'अफ़्रीकी हाथी', 'ग्रेट व्हाइट शार्क', 'विशाल स्क्विड'],
    correctIndex: 0,
    funFactEn: 'A Blue Whale’s heart alone is as big as a small car!',
    funFactHi: 'ब्लू व्हेल का दिल एक छोटी कार जितना बड़ा होता है!',
  },
  {
    id: 'gk_compass',
    promptEn: 'Which direction does a magnetic explorer’s compass needle always point toward?',
    promptHi: 'यात्रियों का चुंबकीय कम्पास हमेशा किस दिशा की ओर इशारा करता है?',
    optionsEn: ['North', 'East', 'South', 'West'],
    optionsHi: ['उत्तर (North)', 'पूर्व', 'दक्षिण', 'पश्चिम'],
    correctIndex: 0,
    funFactEn: 'Earth acts like a giant magnet guiding every compass needle North!',
    funFactHi: 'पृथ्वी के चुंबकीय क्षेत्र की वजह से कम्पास की सुई उत्तर की ओर रहती है!',
  },
  {
    id: 'gk_penguin',
    promptEn: 'Which tuxedo-looking bird cannot fly in the sky, yet zooms swiftly underwater?',
    promptHi: 'सफ़ेद-काले कोट जैसा दिखने वाला कौन-सा पक्षी उड़ नहीं सकता पर पानी में तेज़ी से तैरता है?',
    optionsEn: ['Penguin', 'Flamingo', 'Ostrich', 'Pelican'],
    optionsHi: ['पेंगुइन', 'फ़्लेमिंगो', 'शुतुरमुर्ग', 'पेलिकन'],
    correctIndex: 0,
    funFactEn: 'Penguins use their flippers like underwater wings to torpedo through icy seas!',
    funFactHi: 'पेंगुइन अपने पंखों का इस्तेमाल पानी में तेज़ तैरने के लिए करते हैं!',
  },
  {
    id: 'gk_saturn',
    promptEn: 'Which famous ringed planet shimmers with dazzling rings of ice and rock?',
    promptHi: 'बर्फ़ और चट्टानों के सुंदर छल्लों (Rings) के लिए कौन-सा ग्रह मशहूर है?',
    optionsEn: ['Saturn', 'Mercury', 'Venus', 'Mars'],
    optionsHi: ['शनि (Saturn)', 'बुध', 'शुक्र', 'मंगल'],
    correctIndex: 0,
    funFactEn: 'Saturn’s wide rings stretch hundreds of thousands of kilometers across space!',
    funFactHi: 'शनि ग्रह के चारों ओर लाखों किलोमीटर चौड़े चमकीले छल्ले हैं!',
  },
];

const FILMY_BANK: QuizEntry[] = [
  {
    id: 'film_rrr',
    promptEn: 'Which high-energy Indian film dance song won the 2023 Oscar for Best Original Song?',
    promptHi: '2023 में किस भारतीय फ़िल्म के मशहूर गाने ने ऑस्कर (Oscar) जीता था?',
    optionsEn: ['Naatu Naatu (RRR)', 'Jai Ho', 'Chaiyya Chaiyya', 'Kesariya'],
    optionsHi: ['नाटू नाटू (RRR)', 'जय हो', 'छैया छैया', 'केसरिया'],
    correctIndex: 0,
    funFactEn: 'Naatu Naatu had audiences around the globe dancing!',
    funFactHi: 'RRR के "नाटू नाटू" गाने ने पूरी दुनिया को झूमने पर मजबूर कर दिया!',
  },
  {
    id: 'film_3idiots',
    promptEn: 'In "3 Idiots", what cheering mantra does Rancho repeat whenever trouble hits?',
    promptHi: 'फ़िल्म "3 ईडियट्स" में मुसीबत आने पर रैंचो कौन-सा मशहूर मंत्र बोलता है?',
    optionsEn: ['All Izz Well', 'Picture Abhi Baaki Hai', 'Hakuna Matata', 'Apna Time Aayega'],
    optionsHi: ['ऑल इज़ वेल', 'पिक्चर अभी बाकी है', 'हकुना मटाटा', 'अपना टाइम आएगा'],
    correctIndex: 0,
    funFactEn: 'Tap your heart and say "All Izz Well" before your next roll!',
    funFactHi: 'दिल पर हाथ रखो और बोलो—"ऑल इज़ वेल"!',
  },
  {
    id: 'film_lagaan',
    promptEn: 'In the Oscar-nominated classic "Lagaan", villagers challenge British officers to which sport?',
    promptHi: 'मशहूर फ़िल्म "लगान" में गाँव वाले अंग्रेज़ अफ़सरों को किस खेल में चुनौती देते हैं?',
    optionsEn: ['Hockey', 'Cricket', 'Football', 'Kabaddi'],
    optionsHi: ['हॉकी', 'क्रिकेट', 'फ़ुटबॉल', 'कबड्डी'],
    correctIndex: 1,
    funFactEn: 'Bhuvan’s village team learned cricket from scratch to win!',
    funFactHi: 'भुवन की टीम ने क्रिकेट सीखकर ऐतिहासिक जीत दर्ज की थी!',
  },
  {
    id: 'film_baahubali',
    promptEn: 'Which blockbuster film sparked the iconic question across India: "Katappa ne Baahubali ko kyun maara?"',
    promptHi: '"कटप्पा ने बाहुबली को क्यों मारा?" — यह मशहूर सवाल किस फ़िल्म से जुड़ा है?',
    optionsEn: ['Baahubali', 'KGF', 'Magadheera', 'Tanhaji'],
    optionsHi: ['बाहुबली', 'KGF', 'मगधीरा', 'तान्हाजी'],
    correctIndex: 0,
    funFactEn: 'Fans waited nearly two full years to uncover the secret in Part 2!',
    funFactHi: 'पूरी दुनिया ने दूसरे भाग तक इस राज़ का इंतज़ार किया था!',
  },
  {
    id: 'film_sholay',
    promptEn: 'Who plays the unforgettable comedic duo riding a motorcycle with a sidecar in "Sholay"?',
    promptHi: 'फ़िल्म "शोले" में साइडकार वाली बाइक पर "ये दोस्ती" गाते हुए कौन नज़र आते हैं?',
    optionsEn: ['Jai & Veeru', 'Raju & Shyam', 'Munna & Circuit', 'Karan & Arjun'],
    optionsHi: ['जय और वीरू', 'राजू और श्याम', 'मुन्ना और सर्किट', 'करण और अर्जुन'],
    correctIndex: 0,
    funFactEn: '"Yeh Dosti Hum Nahin Todenge" became India’s ultimate friendship anthem!',
    funFactHi: 'जय और वीरू की दोस्ती हिंदी सिनेमा की सबसे यादगार जोड़ी है!',
  },
  {
    id: 'film_chakde',
    promptEn: 'In "Chak De! India", coach Kabir Khan inspires the Indian women’s national team in which sport?',
    promptHi: 'फ़िल्म "चक दे! इंडिया" में कोच कबीर खान भारतीय महिला टीम को किस खेल में जीत दिलाते हैं?',
    optionsEn: ['Cricket', 'Field Hockey', 'Badminton', 'Wrestling'],
    optionsHi: ['क्रिकेट', 'हॉकी', 'बैडमिंटन', 'कुश्ती'],
    correctIndex: 1,
    funFactEn: '70 minutes on the clock — one unforgettable World Cup comeback!',
    funFactHi: '"सत्तर मिनट" वाले डायलॉग और हॉकी की जीत ने सबको जोश से भर दिया!',
  },
  {
    id: 'film_dangal',
    promptEn: 'Which inspiring sports hit tells the true story of the Phogat sisters winning gold on the mat?',
    promptHi: 'फ़ोगाट बहनों के कुश्ती मेडल की सच्ची कहानी पर बनी सुपरहिट फ़िल्म कौन-सी है?',
    optionsEn: ['Dangal', 'Sultan', 'Mary Kom', 'Bhaag Milkha Bhaag'],
    optionsHi: ['दंगल', 'सुल्तान', 'मैरी कॉम', 'भाग मिल्खा भाग'],
    correctIndex: 0,
    funFactEn: '"Mhaari chhoriyan chhoron se kam hain ke!" — pure goosebumps!',
    funFactHi: '"म्हारी छोरियाँ छोरों से कम हैं के!" — दंगल का यादगार संवाद!',
  },
  {
    id: 'film_herapheri',
    promptEn: 'Which comedy trio (Babu Bhaiya, Raju, and Shyam) created endless meme laughs in "Hera Pheri"?',
    promptHi: 'बाबू भैया, राजू और श्याम की सुपर-फ़नी तिकड़ी किस कॉमेडी फ़िल्म में है?',
    optionsEn: ['Hera Pheri', 'Golmaal', 'Dhamaal', 'Andaz Apna Apna'],
    optionsHi: ['हेरा फेरी', 'गोलमाल', 'धमाल', 'अंदाज़ अपना अपना'],
    correctIndex: 0,
    funFactEn: 'Star Garage & "Utha le re baba" remain timeless comedy gold!',
    funFactHi: 'बाबू भैया का "उठा ले रे बाबा" आज भी सबको हँसाता है!',
  },
  {
    id: 'film_znmd',
    promptEn: 'In "Zindagi Na Milegi Dobara", three best friends take an epic road trip across which country?',
    promptHi: '"ज़िंदगी ना मिलेगी दोबारा" में तीन दोस्त किस देश की शानदार रोड ट्रिप पर जाते हैं?',
    optionsEn: ['Spain', 'Italy', 'Switzerland', 'Australia'],
    optionsHi: ['स्पेन', 'इटली', 'स्विट्ज़रलैंड', 'ऑस्ट्रेलिया'],
    correctIndex: 0,
    funFactEn: 'From La Tomatina tomatoes to Costa Brava skydiving — pure adventure!',
    funFactHi: 'टोमाटीना फेस्टिवल से लेकर स्काईडाइविंग तक — पूरा सफ़र स्पेन में था!',
  },
  {
    id: 'film_jumanji',
    promptEn: 'Which Hollywood adventure movie features a magical board game that brings jungle dangers into the real world?',
    promptHi: 'किस मशहूर एडवेंचर फ़िल्म में एक जादुई बोर्ड गेम जंगल के खतरों को असली दुनिया में ले आता है?',
    optionsEn: ['Jumanji', 'Jurassic Park', 'Night at the Museum', 'Zathura'],
    optionsHi: ['जुमांजी (Jumanji)', 'जुरासिक पार्क', 'नाइट एट द म्यूज़ियम', 'ज़थुरा'],
    correctIndex: 0,
    funFactEn: 'Listen closely — you can almost hear the jungle drums on our board too!',
    funFactHi: 'ध्यान से सुनो—इस बोर्ड के ड्रम भी जुमांजी जैसी धड़कन जगाते हैं!',
  },
  {
    id: 'film_slumdog',
    promptEn: 'A.R. Rahman won two Oscars in 2009 for his electrifying score and which celebratory song?',
    promptHi: '2009 में ए.आर. रहमान ने किस जोश से भरे गाने के लिए ऑस्कर अवॉर्ड जीता था?',
    optionsEn: ['Jai Ho', 'Vande Mataram', 'Kun Faya Kun', 'Rang De Basanti'],
    optionsHi: ['जय हो', 'वंदे मातरम', 'कुन फाया कुन', 'रंग दे बसंती'],
    correctIndex: 0,
    funFactEn: 'Say "Jai Ho!" whenever you hit a mega boost!',
    funFactHi: 'जब बड़ा बूस्ट मिले तो दिल से बोलो—"जय हो!"',
  },
  {
    id: 'film_kantara',
    promptEn: 'Which celebrated South Indian hit brings coastal folklore, forest spirits, and "Varaha Roopam" to life?',
    promptHi: 'तटीय लोककथा, जंगल की रक्षा और "वराह रूपम" संगीत के लिए कौन-सी फ़िल्म मशहूर हुई?',
    optionsEn: ['Kantara', 'Pushpa', 'Vikram', 'Eega'],
    optionsHi: ['कांतारा', 'पुष्पा', 'विक्रम', 'ईगा'],
    correctIndex: 0,
    funFactEn: 'Kantara’s forest drums and climax captivated audiences worldwide!',
    funFactHi: 'कांतारा के लोक-संगीत और जंगल के रहस्य ने सबका दिल जीत लिया!',
  },
  {
    id: 'film_junglebook',
    promptEn: 'In "The Jungle Book", which brave man-cub befriends Baloo the bear and Bagheera the panther?',
    promptHi: '"द जंगल बुक" में भालू बलू और तेंदुए बघीरा का दोस्त बहादुर लड़का कौन है?',
    optionsEn: ['Mowgli', 'Tarzan', 'Simba', 'Aladdin'],
    optionsHi: ['मोगली', 'टार्ज़न', 'सिंबा', 'अलादीन'],
    correctIndex: 0,
    funFactEn: 'Chaddi pehen ke phool khila hai! Mowgli rules the jungle tracks!',
    funFactHi: '"जंगल-जंगल बात चली है, पता चला है..." मोगली सबका फेवरेट है!',
  },
  {
    id: 'film_ddlj',
    promptEn: 'Which iconic Bollywood romance gave us the famous dialogue: "Ja Simran ja, jee le apni zindagi"?',
    promptHi: '"जा सिमरन जा, जी ले अपनी ज़िंदगी!" — यह यादगार डायलॉग किस फ़िल्म का है?',
    optionsEn: ['DDLJ', 'Kuch Kuch Hota Hai', 'Kal Ho Naa Ho', 'Veer-Zaara'],
    optionsHi: ['दिलवाले दुल्हनिया ले जाएंगे', 'कुछ कुछ होता है', 'कल हो ना हो', 'वीर-ज़ारा'],
    correctIndex: 0,
    funFactEn: 'Running to catch that train became one of cinema’s most parodied scenes!',
    funFactHi: 'ट्रेन पकड़ने वाला वो सीन भारतीय सिनेमा का सबसे मशहूर क्लाइमेक्स है!',
  },
  {
    id: 'film_taare',
    promptEn: 'Which heartwarming movie celebrates young Ishaan’s painting talent and teacher Nikumbh’s encouragement?',
    promptHi: 'नन्हे ईशान की कलाकारी और निकुंभ सर के हौसले को दिखाने वाली प्यारी फ़िल्म कौन-सी है?',
    optionsEn: ['Taare Zameen Par', 'Chillar Party', 'Super 30', 'Iqbal'],
    optionsHi: ['तारे ज़मीन पर', 'चिल्लर पार्टी', 'सुपर 30', 'इकबाल'],
    correctIndex: 0,
    funFactEn: '"Bum Bum Bole" reminds us every kid shines in their own unique way!',
    funFactHi: '"बम बम बोले!" हर बच्चे में कोई न कोई अनोखा हुनर छिपा होता है!',
  },
  {
    id: 'film_lionking',
    promptEn: 'Which animated classic teaches "Hakuna Matata" — no worries for the rest of your days?',
    promptHi: 'किस मशहूर एनिमेटेड फ़िल्म में "हकुना मटाटा" गाकर बिना चिंता के जीना सिखाया गया है?',
    optionsEn: ['The Lion King', 'Madagascar', 'Kung Fu Panda', 'Finding Nemo'],
    optionsHi: ['द लायन किंग', 'मेडागास्कर', 'कुंग फ़ू पांडा', 'फ़ाइंडिंग नीमो'],
    correctIndex: 0,
    funFactEn: 'Timon, Pumbaa, and Simba turned Hakuna Matata into a forever mood!',
    funFactHi: 'टिमोन, पुंबा और सिंबा ने "हकुना मटाटा" को सबका पसंदीदा मंत्र बना दिया!',
  },
];

const VISUAL_BANK: QuizEntry[] = [
  {
    id: 'vis_taj',
    visualId: 'taj_mahal',
    promptEn: 'Visual ID: Name this iconic white marble wonder seen on the card!',
    promptHi: 'तस्वीर पहचानें: कार्ड पर दिख रहे इस प्रसिद्ध संगमरमर अजूबे का नाम बताएँ!',
    optionsEn: ['Taj Mahal', 'Hawa Mahal', 'Lotus Temple', 'Victoria Memorial'],
    optionsHi: ['ताजमहल', 'हवा महल', 'लोटस टेम्पल', 'विक्टोरिया मेमोरियल'],
    correctIndex: 0,
    funFactEn: 'Built in Agra along the Yamuna River, the Taj Mahal shines at sunrise!',
    funFactHi: 'आगरा में यमुना किनारे बना ताजमहल दुनिया के सात अजूबों में से एक है!',
  },
  {
    id: 'vis_eiffel',
    visualId: 'eiffel_tower',
    promptEn: 'Visual ID: Which world-famous iron landmark is shown in this picture?',
    promptHi: 'तस्वीर पहचानें: इस चित्र में दिख रही विश्व-प्रसिद्ध लोहे की मीनार कौन-सी है?',
    optionsEn: ['Big Ben', 'Eiffel Tower', 'CN Tower', 'Burj Khalifa'],
    optionsHi: ['बिग बेन', 'एफिल टावर', 'सीएन टावर', 'बुर्ज खलीफा'],
    correctIndex: 1,
    funFactEn: 'Standing 330 meters tall, the Eiffel Tower sparkles over Paris!',
    funFactHi: 'पेरिस का एफिल टावर फ्रांस की सबसे प्रसिद्ध पहचान है!',
  },
  {
    id: 'vis_pyramids',
    visualId: 'pyramids_giza',
    promptEn: 'Visual ID: Identify these ancient stone wonders rising from the desert!',
    promptHi: 'तस्वीर पहचानें: रेगिस्तान में खड़े इन प्राचीन पत्थरों के अजूबों को पहचानें!',
    optionsEn: ['Pyramids of Giza', 'Stonehenge', 'Machu Picchu', 'Petra'],
    optionsHi: ['गीज़ा के पिरामिड', 'स्टोनहेंज', 'माचू पिच्चू', 'पेट्रा'],
    correctIndex: 0,
    funFactEn: 'Over 4,500 years old, the Great Pyramids stand near Cairo, Egypt!',
    funFactHi: 'मिस्र के ये महान पिरामिड 4,500 साल से भी ज़्यादा पुराने हैं!',
  },
  {
    id: 'vis_tiger',
    visualId: 'bengal_tiger',
    promptEn: 'Visual ID: Which majestic striped wildlife hero is pictured here?',
    promptHi: 'तस्वीर पहचानें: चित्र में दिख रहा यह धारीदार जंगली जीव कौन है?',
    optionsEn: ['Royal Bengal Tiger', 'Snow Leopard', 'African Lion', 'Jaguar'],
    optionsHi: ['रॉयल बंगाल टाइगर', 'हिम तेंदुआ', 'अफ़्रीकी शेर', 'जगुआर'],
    correctIndex: 0,
    funFactEn: 'India’s national animal — no two tigers share identical stripe patterns!',
    funFactHi: 'बाघ भारत का राष्ट्रीय पशु है और हर बाघ की धारियाँ अनोखी होती हैं!',
  },
  {
    id: 'vis_peacock',
    visualId: 'indian_peacock',
    promptEn: 'Visual ID: Name this vibrant bird showing off its emerald tail feathers!',
    promptHi: 'तस्वीर पहचानें: रंग-बिरंगे पंख फैलाए इस सुंदर पक्षी का नाम बताएँ!',
    optionsEn: ['Indian Peacock', 'Macaw Parrot', 'Kingfisher', 'Flamingo'],
    optionsHi: ['भारतीय मोर (Peacock)', 'मकाऊ तोता', 'किंगफ़िशर', 'फ़्लेमिंगो'],
    correctIndex: 0,
    funFactEn: 'Peacocks dance joyfully whenever monsoon clouds gather!',
    funFactHi: 'मोर भारत का राष्ट्रीय पक्षी है और बारिश में पंख फैलाकर नाचता है!',
  },
  {
    id: 'vis_explorer',
    visualId: 'jungle_explorer',
    promptEn: 'Visual ID: Who is this Board Clash hero holding a glowing golden compass?',
    promptHi: 'तस्वीर पहचानें: सुनहरा कम्पास लिए हुए यह एडवेंचर हीरो कौन है?',
    optionsEn: ['Jungle Explorer', 'Space Astronaut', 'Deep Sea Diver', 'Chef Penguin'],
    optionsHi: ['जंगल एक्सप्लोरर', 'अंतरिक्ष यात्री', 'गोताखोर', 'शेफ़ पेंगुइन'],
    correctIndex: 0,
    funFactEn: 'Always trust your compass before leaping across Mystery Tiles!',
    funFactHi: 'सही दिशा सूचक हर एडवेंचर में जीत की राह दिखाता है!',
  },
  {
    id: 'vis_colosseum',
    visualId: 'colosseum',
    promptEn: 'Visual ID: Which ancient Roman arched arena is illustrated here?',
    promptHi: 'तस्वीर पहचानें: मेहराबों वाला यह प्राचीन रोमन अखाड़ा कौन-सा अजूबा है?',
    optionsEn: ['The Colosseum', 'Parthenon', 'Taj Mahal', 'Red Fort'],
    optionsHi: ['कोलोसियम (रोम)', 'पार्थेनन', 'ताजमहल', 'लाल किला'],
    correctIndex: 0,
    funFactEn: 'Built in Rome nearly 2,000 years ago, the Colosseum seats 50,000!',
    funFactHi: 'रोम का कोलोसियम दुनिया की सबसे प्रसिद्ध प्राचीन संरचनाओं में से एक है!',
  },
  {
    id: 'vis_liberty',
    visualId: 'statue_liberty',
    promptEn: 'Visual ID: Identify this harbor monument raising a golden torch!',
    promptHi: 'तस्वीर पहचानें: हाथ में सुनहरी मशाल उठाए इस प्रसिद्ध स्मारक को पहचानें!',
    optionsEn: ['Statue of Liberty', 'Christ the Redeemer', 'Spring Temple', 'Merlion'],
    optionsHi: ['स्टैच्यू ऑफ़ लिबर्टी', 'क्राइस्ट द रिडीमर', 'बुद्ध प्रतिमा', 'मरलायन'],
    correctIndex: 0,
    funFactEn: 'Designed with copper plates, time turned her iconic sea-green!',
    funFactHi: 'तांबे से बनी स्टैच्यू ऑफ़ लिबर्टी न्यूयॉर्क बंदरगाह पर खड़ी है!',
  },
  {
    id: 'vis_greatwall',
    visualId: 'great_wall',
    promptEn: 'Visual ID: Name this mighty stone fortress winding over green mountain ridges!',
    promptHi: 'तस्वीर पहचानें: पहाड़ों के ऊपर से गुज़रती इस विशाल पत्थर की दीवार को पहचानें!',
    optionsEn: ['Great Wall of China', 'Berlin Wall', 'Hadrian Wall', 'Kumbhalgarh Fort'],
    optionsHi: ['चीन की महान दीवार', 'बर्लिन की दीवार', 'हेड्रियन वॉल', 'कुंभलगढ़ किला'],
    correctIndex: 0,
    funFactEn: 'Stretching over 21,000 km, it snakes across misty peaks!',
    funFactHi: 'चीन की महान दीवार हजारों किलोमीटर लंबी ऐतिहासिक संरचना है!',
  },
  {
    id: 'vis_owl',
    visualId: 'snowy_owl',
    promptEn: 'Visual ID: Spot this night-sky bird with bright golden eyes!',
    promptHi: 'तस्वीर पहचानें: चमकती सुनहरी आँखों वाले इस रात के पक्षी को पहचानें!',
    optionsEn: ['Snowy Owl', 'Golden Eagle', 'Pelican', 'Puffin'],
    optionsHi: ['बर्फीला उल्लू (Owl)', 'सुनहरा बाज़', 'पेलिकन', 'पफ़िन'],
    correctIndex: 0,
    funFactEn: 'Owls can rotate their heads up to 270 degrees!',
    funFactHi: 'उल्लू अपनी गर्दन को लगभग 270 डिग्री तक घुमा सकता है!',
  },
  {
    id: 'vis_lion_rex',
    visualId: 'lion_rex',
    promptEn: 'Visual ID: Which crowned arena Boss appears on our board’s fiercest tiles?',
    promptHi: 'तस्वीर पहचानें: मुकुट पहने हुए बोर्ड का यह ताक़तवर बॉस कौन है?',
    optionsEn: ['Lion Rex', 'Frost Yeti', 'Pirate Crab', 'Robot Fox'],
    optionsHi: ['लायन रेक्स (Lion Rex)', 'फ़्रॉस्ट येती', 'समुद्री केकड़ा', 'रोबोट लोमड़ी'],
    correctIndex: 0,
    funFactEn: 'Keep a Shield armed when Lion Rex prowls near Tile 85!',
    funFactHi: 'जब लायन रेक्स आसपास हो, तो सुरक्षा कवच तैयार रखें!',
  },
  {
    id: 'vis_banana',
    visualId: 'banana_guardian',
    promptEn: 'Visual ID: Which sweet golden item fuels Fruit Slasher & Banana Rush?',
    promptHi: 'तस्वीर पहचानें: "बनाना रश" और "फ्रूट स्लैशर" में चमकने वाला यह फल कौन-सा है?',
    optionsEn: ['Golden Banana', 'Pineapple Crown', 'Coconut Shell', 'Dragon Fruit'],
    optionsHi: ['सुनहरा केला', 'अनानास', 'नारियल', 'ड्रैगन फ्रूट'],
    correctIndex: 0,
    funFactEn: 'Slice fast in Banana Rush—just dodge those red spike bombs!',
    funFactHi: 'स्लाइस करते वक्त बस लाल बम से बचकर रहना!',
  },
];

// Session-wide FIFO deduplication tracker so quizzes, riddles, GK, filmy, visuals & puzzles never repeat back-to-back
const recentShownOrderByCat = new Map<ChallengeSubCategory, string[]>();
const lastShownByCat = new Map<ChallengeSubCategory, string>();
const recentPuzzleOrder: string[] = [];
let lastServedCategory: ChallengeSubCategory | null = null;

function rememberPuzzleSig(sig: string) {
  if (!recentPuzzleOrder.includes(sig)) {
    recentPuzzleOrder.push(sig);
    if (recentPuzzleOrder.length > 75) {
      recentPuzzleOrder.shift();
    }
  }
}

function pickNonRepeatingFromBank(
  cat: 'riddle' | 'gk' | 'filmy' | 'visual',
  bank: QuizEntry[]
): QuizEntry {
  const history = recentShownOrderByCat.get(cat) ?? [];
  const cooldownWindow = Math.max(1, bank.length - 2);
  const recentSlice = new Set(history.slice(-cooldownWindow));
  const lastId = lastShownByCat.get(cat);

  let candidates = bank.filter((e) => !recentSlice.has(e.id));
  if (candidates.length === 0) {
    candidates = bank.filter((e) => e.id !== lastId);
  }
  if (candidates.length === 0) candidates = bank;

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  const nextHistory = [...history.filter((id) => id !== picked.id), picked.id];
  if (nextHistory.length > bank.length) {
    nextHistory.shift();
  }
  recentShownOrderByCat.set(cat, nextHistory);
  lastShownByCat.set(cat, picked.id);
  return picked;
}

function shuffleOptionsWithAnswer<T>(
  items: T[],
  correctIndex: number,
  seed: number
): { items: T[]; correctIndex: number } {
  const indexed = items.map((item, idx) => ({ item, isCorrect: idx === correctIndex }));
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

function buildCategorizedQuiz(
  subCategory: 'riddle' | 'gk' | 'filmy' | 'visual',
  tileNumber: number,
  level: number
): RiddleChallengeData {
  const bank =
    subCategory === 'gk'
      ? GK_BANK
      : subCategory === 'filmy'
      ? FILMY_BANK
      : subCategory === 'visual'
      ? VISUAL_BANK
      : RIDDLE_BANK;

  const entry = pickNonRepeatingFromBank(subCategory, bank);
  const seed =
    level * 997 + tileNumber * 131 + Math.floor(Math.random() * 10000);
  const paired = entry.optionsEn.map((en, i) => ({
    en,
    hi: entry.optionsHi[i] ?? en,
  }));
  const shuffled = shuffleOptionsWithAnswer(paired, entry.correctIndex, seed);

  const isLate = level >= 61;
  const isMid = level >= 21 && level < 61;

  return {
    kind: 'riddle',
    subCategory,
    visualId: entry.visualId,
    promptEn: entry.promptEn,
    promptHi: entry.promptHi,
    optionsEn: shuffled.items.map((p) => p.en),
    optionsHi: shuffled.items.map((p) => p.hi),
    correctIndex: shuffled.correctIndex,
    funFactEn: entry.funFactEn,
    funFactHi: entry.funFactHi,
    durationSec: isLate ? 12 : isMid ? 14 : 16,
    winSteps: isLate ? 5 : 4,
    winCoins: isLate ? 25 : isMid ? 20 : 15,
    loseSteps: isLate ? 4 : 3,
  };
}

export function buildRiddleChallenge(
  tileNumber: number,
  level: number
): RiddleChallengeData {
  return buildCategorizedQuiz('riddle', tileNumber, level);
}

export function buildPuzzleChallenge(
  tileNumber: number,
  level: number
): PuzzleChallengeData {
  const isLate = level >= 61;
  const isMid = level >= 21 && level < 61;
  const winSteps = isLate ? 5 : 4;
  const winCoins = isLate ? 25 : isMid ? 20 : 15;
  const loseSteps = isLate ? 5 : 3;
  const durationSec = isLate ? 11 : isMid ? 13 : 15;

  for (let attempt = 0; attempt < 16; attempt++) {
    const variant = (attempt + Math.floor(Math.random() * 6)) % 6;
    const seed =
      level * 733 + tileNumber * 53 + attempt * 97 + Math.floor(Math.random() * 5000);

    if (variant === 0) {
      const a = isLate
        ? 15 + Math.floor(Math.random() * 24)
        : isMid
        ? 9 + Math.floor(Math.random() * 16)
        : 4 + Math.floor(Math.random() * 11);
      const b = isLate
        ? 6 + Math.floor(Math.random() * 11)
        : isMid
        ? 4 + Math.floor(Math.random() * 9)
        : 2 + Math.floor(Math.random() * 7);
      const c = isLate ? 3 + Math.floor(Math.random() * 6) : 0;
      const ans = isLate ? a + b - c : a + b;
      const expr = isLate ? `${a} + ${b} - ${c} = ?` : `${a} + ${b} = ?`;
      const sig = `math_${expr}`;
      if (recentPuzzleOrder.includes(sig) && attempt < 13) continue;
      rememberPuzzleSig(sig);

      const shuffled = shuffleOptionsWithAnswer(
        [String(ans), String(ans - 2), String(ans + 3), String(ans + 1)],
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
      const start = 2 + Math.floor(Math.random() * 9);
      const step = isLate
        ? 4 + Math.floor(Math.random() * 5)
        : isMid
        ? 3 + Math.floor(Math.random() * 4)
        : 2 + Math.floor(Math.random() * 4);
      const n1 = start;
      const n2 = start + step;
      const n3 = start + step * 2;
      const n4 = start + step * 3;
      const ans = start + step * 4;
      const sig = `seq_${start}_${step}`;
      if (recentPuzzleOrder.includes(sig) && attempt < 13) continue;
      rememberPuzzleSig(sig);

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
      const sets = [
        { id: 'sym_ban', seq: '🍌 🍍 🍌 🍍 🍌 ?', ans: '🍍', wrong: ['🍌', '💣', '🪨'] },
        { id: 'sym_gem', seq: '💎 ⭐ 💎 ⭐ 💎 ?', ans: '⭐', wrong: ['💎', '🔥', '🧱'] },
        { id: 'sym_lion', seq: '🦁 🦊 🦁 🦊 🦁 ?', ans: '🦊', wrong: ['🦁', '🐸', '🐍'] },
        { id: 'sym_shd', seq: '⚡ 🛡️ ⚡ 🛡️ ⚡ ?', ans: '🛡️', wrong: ['⚡', '❄️', '🪙'] },
        { id: 'sym_dice', seq: '🎲 🏆 🎲 🏆 🎲 ?', ans: '🏆', wrong: ['🎲', '💣', '🪵'] },
        { id: 'sym_crown', seq: '👑 🪙 👑 🪙 👑 ?', ans: '🪙', wrong: ['👑', '🪨', '🌵'] },
        { id: 'sym_fire', seq: '🚀 🌟 🚀 🌟 🚀 ?', ans: '🌟', wrong: ['🚀', '🧊', '🧱'] },
      ];
      const available = sets.filter((s) => !recentPuzzleOrder.includes(s.id));
      if (available.length === 0 && attempt < 13) continue;
      const poolSets = available.length > 0 ? available : sets;
      const chosen = poolSets[Math.floor(Math.random() * poolSets.length)];
      rememberPuzzleSig(chosen.id);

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

    if (variant === 3) {
      // Missing Multiplier / Operator Puzzle
      const left = 3 + Math.floor(Math.random() * (isLate ? 7 : 5));
      const right = 2 + Math.floor(Math.random() * 5);
      const ans = left * right;
      const sig = `mul_${left}_${right}`;
      if (recentPuzzleOrder.includes(sig) && attempt < 13) continue;
      rememberPuzzleSig(sig);

      const shuffled = shuffleOptionsWithAnswer(
        [String(ans), String(ans + right), String(Math.max(2, ans - 3)), String(ans + 2)],
        0,
        seed
      );
      return {
        kind: 'puzzle',
        categoryLabel: 'Power Multiply',
        promptEn: `Crack the lock: ${left} × ${right} = ?`,
        promptHi: `ताला खोलें: ${left} × ${right} = ?`,
        options: shuffled.items,
        correctIndex: shuffled.correctIndex,
        durationSec,
        winSteps,
        winCoins,
        loseSteps,
      };
    }

    if (variant === 4) {
      // Jump Radar
      const from = 22 + Math.floor(Math.random() * 55);
      const delta = isLate
        ? 8 + Math.floor(Math.random() * 8)
        : 4 + Math.floor(Math.random() * 6);
      const to = from + delta;
      const sig = `jump_${from}_${delta}`;
      if (recentPuzzleOrder.includes(sig) && attempt < 13) continue;
      rememberPuzzleSig(sig);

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

    // Variant 5: Odd One Out Logic
    const oddSets = [
      { id: 'odd_fruit', ans: '🦁 Lion', same: ['🍌 Banana', '🥭 Mango', '🍍 Pineapple'] },
      { id: 'odd_sky', ans: '🐬 Dolphin', same: ['🦅 Eagle', '🦜 Parrot', '🦉 Owl'] },
      { id: 'odd_num', ans: '15', same: ['4', '10', '18'] },
      { id: 'odd_inst', ans: '🎲 Dice', same: ['🥁 Drum', '🎸 Guitar', '🎹 Piano'] },
      { id: 'odd_planet', ans: '🌙 Moon', same: ['🪐 Saturn', '🔴 Mars', '🌍 Earth'] },
      { id: 'odd_color', ans: '🔺 Triangle', same: ['🟡 Yellow', '🟢 Green', '🔵 Blue'] },
      { id: 'odd_vehicle', ans: '⛵ Sailboat', same: ['🚗 Car', '🚌 Bus', '🚂 Train'] },
      { id: 'odd_winter', ans: '☀️ Sunburst', same: ['❄️ Snowflake', '⛄ Snowman', '🧊 Ice Cube'] },
    ];
    const availableOdd = oddSets.filter((s) => !recentPuzzleOrder.includes(s.id));
    if (availableOdd.length === 0 && attempt < 13) continue;
    const poolOdd = availableOdd.length > 0 ? availableOdd : oddSets;
    const oddPick = poolOdd[Math.floor(Math.random() * poolOdd.length)];
    rememberPuzzleSig(oddPick.id);

    const shuffled = shuffleOptionsWithAnswer(
      [oddPick.ans, ...oddPick.same],
      0,
      seed
    );
    return {
      kind: 'puzzle',
      categoryLabel: 'Odd One Out',
      promptEn: 'Spot the Odd One Out fast!',
      promptHi: 'इनमें से अलग कौन है? जल्दी चुनें!',
      options: shuffled.items,
      correctIndex: shuffled.correctIndex,
      durationSec,
      winSteps,
      winCoins,
      loseSteps,
    };
  }

  return {
    kind: 'puzzle',
    categoryLabel: 'Speed Math',
    promptEn: 'Solve fast: 12 + 9 = ?',
    promptHi: 'जल्दी हल करें: 12 + 9 = ?',
    options: ['21', '19', '23', '20'],
    correctIndex: 0,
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
  void tileNumber;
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

export function buildClashChallenge(
  tileNumber: number,
  level: number,
  rivalName = 'Rival'
): ClashChallengeData {
  const isLate = level >= 61;
  const isMid = level >= 21 && level < 61;
  const useBlitzQuiz = (tileNumber + level + Math.floor(Math.random() * 2)) % 2 === 1;

  if (useBlitzQuiz) {
    const blitzPool: Array<'gk' | 'filmy' | 'visual' | 'riddle'> = [
      'visual',
      'gk',
      'filmy',
      'riddle',
    ];
    const subCat = blitzPool[Math.floor(Math.random() * blitzPool.length)];
    const quiz = buildCategorizedQuiz(subCat, tileNumber, level);
    lastServedCategory = subCat;

    return {
      kind: 'clash',
      rivalName,
      clashStyle: 'blitz',
      titleEn: `Rival Clash & Twist vs ${rivalName}!`,
      titleHi: `${rivalName} से ज़ोरदार टक्कर!`,
      promptEn: quiz.promptEn,
      promptHi: quiz.promptHi,
      durationSec: isLate ? 11 : 13,
      blitzQuiz: {
        subCategory: subCat,
        visualId: quiz.visualId,
        optionsEn: quiz.optionsEn,
        optionsHi: quiz.optionsHi,
        correctIndex: quiz.correctIndex,
        winSteps: isLate ? 4 : 3,
        winCoins: isLate ? 30 : 20,
        winRivalDelta: -3,
        loseSteps: isLate ? 4 : 3,
        loseCoins: 15,
      },
    };
  }

  const baseChance = isLate ? 0.54 : isMid ? 0.6 : 0.65;
  return {
    kind: 'clash',
    rivalName,
    clashStyle: 'duel',
    titleEn: `Rival Clash & Twist vs ${rivalName}!`,
    titleHi: `${rivalName} के साथ आमना-सामना!`,
    promptEn: `Pick your power move fast to outplay ${rivalName} and steal the lead!`,
    promptHi: `${rivalName} को पीछे धकेलने और बढ़त लेने के लिए तेज़ दांव चुनें!`,
    durationSec: 11,
    tactics: [
      {
        id: 'strike',
        labelEn: 'Turbo Strike',
        labelHi: 'टर्बो प्रहार',
        rewardEn: `+${isLate ? 5 : 4} Steps & +20 Coins`,
        rewardHi: `+${isLate ? 5 : 4} कदम और +20 सिक्के`,
        winChance: baseChance,
        winSteps: isLate ? 5 : 4,
        winCoins: 20,
        winRivalDelta: 0,
        loseSteps: 3,
        loseCoins: 0,
      },
      {
        id: 'steal',
        labelEn: 'Coin Steal',
        labelHi: 'कॉइन लूट',
        rewardEn: `+25 Coins & Rival -3`,
        rewardHi: `+25 सिक्के और राइवल -3`,
        winChance: Math.max(0.48, baseChance - 0.04),
        winSteps: 1,
        winCoins: 25,
        winRivalDelta: -3,
        loseSteps: 2,
        loseCoins: 15,
      },
      {
        id: 'ambush',
        labelEn: 'Push & Leap',
        labelHi: 'धक्का और छलांग',
        rewardEn: `+3 Steps & Rival -3`,
        rewardHi: `+3 कदम और राइवल -3`,
        winChance: Math.max(0.5, baseChance - 0.02),
        winSteps: 3,
        winCoins: 10,
        winRivalDelta: -3,
        loseSteps: 3,
        loseCoins: 10,
      },
    ],
  };
}

export function createChallengeForTile(
  kind: TileChallengeKind,
  tileNumber: number,
  level: number,
  rivalName = 'Rival'
): ActiveTileChallenge {
  if (kind === 'clash') {
    return {
      tileNumber,
      level,
      data: buildClashChallenge(tileNumber, level, rivalName),
    };
  }
  if (kind === 'risk') {
    return {
      tileNumber,
      level,
      data: buildRiskChallenge(tileNumber, level),
    };
  }

  // Rotate cleanly across all 5 brain/trivia/visual categories with ZERO back-to-back category repeats!
  const allCats: ChallengeSubCategory[] =
    kind === 'puzzle'
      ? ['puzzle', 'visual', 'gk', 'filmy', 'riddle']
      : ['riddle', 'gk', 'filmy', 'visual', 'puzzle'];

  const eligible = allCats.filter((c) => c !== lastServedCategory);
  const chosenCat = eligible[Math.floor(Math.random() * eligible.length)];
  lastServedCategory = chosenCat;

  if (chosenCat === 'puzzle') {
    return {
      tileNumber,
      level,
      data: buildPuzzleChallenge(tileNumber, level),
    };
  }

  return {
    tileNumber,
    level,
    data: buildCategorizedQuiz(chosenCat, tileNumber, level),
  };
}

export function getChallengePromptText(
  lang: VoiceLanguage,
  en: string,
  hi: string
): string {
  return lang === 'hi' ? hi : en;
}
