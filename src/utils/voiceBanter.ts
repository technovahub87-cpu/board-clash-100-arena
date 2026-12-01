export type BanterPersona = 'cartoon' | 'host' | 'tease' | 'dramatic' | 'cheer';

export interface BanterLine {
  en: string;
  hi: string;
  persona?: BanterPersona;
}

export const PLAYER_WIN_BANTER: BanterLine[] = [
  {
    en: 'Balle balle! Big brain rocket mode—the challenger did not see that coming!',
    hi: 'बल्ले बल्ले! तेज़ दिमाग़ का रॉकेट... प्रतिद्वंद्वी के तो होश ही उड़ गए!',
    persona: 'cheer',
  },
  {
    en: 'Haha! Smooth move, superstar! Wave bye-bye to the other player!',
    hi: 'हाहा! लाजवाब चाल सुपरस्टार... दूसरे खिलाड़ी को टाटा बाय-बाय बोल दो!',
    persona: 'cartoon',
  },
  {
    en: 'Chak de! Spot-on answer—extra steps and shiny coins straight to your pocket!',
    hi: 'चक दे! बिल्कुल सटीक जवाब... कदम भी बढ़े और चमकते सिक्के सीधे जेब में!',
    persona: 'host',
  },
  {
    en: 'Whoa, pure genius! Did someone eat double almonds for breakfast?',
    hi: 'वाह उस्ताद! आज सुबह डबल बादाम खाकर आए हो क्या... कमाल कर दिया!',
    persona: 'tease',
  },
  {
    en: 'Victory hop! Team Red is sweating buckets right now!',
    hi: 'शानदार छलांग! उधर राइवल का पसीना छूट रहा होगा भाई!',
    persona: 'cheer',
  },
  {
    en: 'Wait... are you secretly a walking encyclopedia? Total respect!',
    hi: 'अरे वाह! चलते-फिरते कंप्यूटर हो क्या... एक सेकंड में बाज़ी मार ली!',
    persona: 'cartoon',
  },
  {
    en: 'Clap clap clap! Even the jungle lion just stood up and cheered!',
    hi: 'तालियाँ रुकनी नहीं चाहिए! जंगल के शेर ने भी सलाम ठोक दिया!',
    persona: 'host',
  },
  {
    en: 'Bingo! Sharp as a laser—zero hesitation, hundred percent celebration!',
    hi: 'सुपर से भी ऊपर! क्या फटाफट निशाना लगाया है भाई!',
    persona: 'cheer',
  },
  {
    en: 'Ding ding ding! Right answer just unlocked the express highway!',
    hi: 'टिंग टिंग टिंग! सही जवाब ने तो सीधा रॉकेट रास्ता खोल दिया!',
    persona: 'cartoon',
  },
  {
    en: 'Chef’s kiss! That answer was crisper than hot morning samosas!',
    hi: 'वाह भाई वाह! गरमा-गरम समोसे जैसा करारा जवाब था!',
    persona: 'tease',
  },
  {
    en: 'Unstoppable! That opponent is still stuck reading word number one!',
    hi: 'गज़ब की रफ़्तार! उधर चैलेंजर अभी तक पहला शब्द ही पढ़ रहे हैं!',
    persona: 'tease',
  },
  {
    en: 'Boom shakalaka! Brainpower level nine thousand—arena crowd goes wild!',
    hi: 'धमाका नंबर वन! दिमाग़ की बत्ती ऐसी जली कि पूरा मैदान झूम उठा!',
    persona: 'cheer',
  },
  {
    en: 'Ta-da! That was smoother than butter on warm toast!',
    hi: 'ता-दा! मक्खन जैसी चिकनी चाल... किसी को भनक तक नहीं लगी!',
    persona: 'cartoon',
  },
];

export const PLAYER_CLASH_STEAL_BANTER: BanterLine[] = [
  {
    en: 'Sneaky clash win! You just outpaced the challenger in pure arcade style!',
    hi: 'ज़बरदस्त टक्कर! आपने तो प्रतिद्वंद्वी को स्टाइल में धूल चटा दी!',
    persona: 'tease',
  },
  {
    en: 'Yoink! Bonus coins grabbed—and the boss just took a surprise detour back!',
    hi: 'खटाक! बोनस सिक्के भी लपके... और राइवल को पीछे भी धकेला!',
    persona: 'cartoon',
  },
  {
    en: 'Haha! Sorry, challenger—the express lane belongs to the hero today!',
    hi: 'हाहा! माफ़ करना बॉस... ये एक्सप्रेस लेन तो चैंपियन की पक्की है!',
    persona: 'tease',
  },
  {
    en: 'Plot twist! The other player brought a spoon to a cannon duel!',
    hi: 'फ़िल्मी ट्विस्ट! दूसरा खिलाड़ी खाली हाथ आया और हार कर गया!',
    persona: 'cartoon',
  },
  {
    en: 'Checkmate on the tiles! That clash victory was pure blockbuster cinema!',
    hi: 'बिल्कुल ब्लॉकबस्टर जीत! आमने-सामने की टक्कर में तख्ता पलट दिया!',
    persona: 'host',
  },
  {
    en: 'Ouch for Team Red, jackpot for you! Coins snatched nice and clean!',
    hi: 'उधर लगा करंट, और आपके हिस्से आया तगड़ा जैकपॉट!',
    persona: 'cheer',
  },
  {
    en: 'Whoosh! Right past their nose and zooming straight up the leaderboard!',
    hi: 'सन्न से बगल से निकल गए! चैलेंजर बस आँखें मलता रह गया!',
    persona: 'cartoon',
  },
  {
    en: 'Ka-boom! Opponent gameplan dismantled in three seconds flat!',
    hi: 'धमाकेदार पछाड़! तीन सेकंड में राइवल का सारा प्लान हवा कर दिया!',
    persona: 'dramatic',
  },
  {
    en: 'Ring the bell! Pocket picked cleanly and trophy points stacked!',
    hi: 'बजाओ घंटी! जेब से सिक्के भी उड़ाए और रेस में बाज़ी भी मार ली!',
    persona: 'cheer',
  },
];

export const PLAYER_HIT_BANTER: BanterLine[] = [
  {
    en: 'Oof! Watch your step—someone behind you is giggling already!',
    hi: 'अरे रे! संभलकर भाई... पीछे से राइवल खी-खी कर रहा है!',
    persona: 'cartoon',
  },
  {
    en: 'Whoopsie-daisy! Even legends trip on a cheeky jungle vine!',
    hi: 'उफ़्फ़! बड़े-बड़े खिलाड़ी भी कभी-कभी केले के छिलके पर फिसल जाते हैं!',
    persona: 'cartoon',
  },
  {
    en: 'Ouch! Shake off the dust—and smash them on the very next roll!',
    hi: 'ओह हो! धूल झाड़ो... अगली बारी में पूरा हिसाब सूद समेत वसूलेंगे!',
    persona: 'cheer',
  },
  {
    en: 'Yikes! That stung a bit—time for a turbo hero comeback!',
    hi: 'अरे बाप रे! थोड़ा झटका लगा... पर अब टर्बो वापसी पक्की है!',
    persona: 'dramatic',
  },
  {
    en: 'Haha, gravity tested your sneakers! Spoiler: gravity won this round!',
    hi: 'हाहा! धरती ने आज आपके जूतों का टेस्ट ले लिया... थोड़ा संभल के!',
    persona: 'tease',
  },
  {
    en: 'Plot twist! That tile packed a spicy kick—payback time next turn!',
    hi: 'अरे वाह रे किस्मत! अगली चाल में डबल धमाका करके बदला लेंगे!',
    persona: 'tease',
  },
  {
    en: 'Squeak! Who left a sneaky banana peel right in the middle of the lane?!',
    hi: 'चूँ! किस शैतान ने बीच सड़क पर केले का छिलका रख दिया भाई?!',
    persona: 'cartoon',
  },
  {
    en: 'Bloop! Tiny reverse gear—good thing comebacks are completely free!',
    hi: 'टुप! छोटा-सा रिवर्स गियर लग गया... पर असली खेल तो अभी बाकी है!',
    persona: 'cartoon',
  },
  {
    en: 'Uh oh, wrong turn! Even GPS gets dizzy inside this wild jungle!',
    hi: 'अरे बाप रे! इस जादुई जंगल में तो जीपीएस भी रास्ता भूल जाता है!',
    persona: 'tease',
  },
  {
    en: 'Keep smiling, champ! One lucky six erases that tiny bump in a flash!',
    hi: 'मुस्कुराते रहो चैंपियन! एक छक्का मारते ही सारा नुकसान गायब हो जाएगा!',
    persona: 'cheer',
  },
  {
    en: 'Boing backwards! Consider that a running warm-up for a giant leap!',
    hi: 'छोटी सी गुगली पड़ गई! कोई बात नहीं, अब लंबा छक्का मारकर आगे निकलेंगे!',
    persona: 'host',
  },
];

export const PLAYER_LION_BANTER: BanterLine[] = [
  {
    en: 'Roaaar! Careful! That jungle lion mistook your token for spicy lunch!',
    hi: 'गुर्र्र! संभलो भाई... शेरू ने तो आपको गरमा-गरम नाश्ता समझ लिया था!',
    persona: 'dramatic',
  },
  {
    en: 'Chomp alert! King of the Jungle says nobody passes without paying toll!',
    hi: 'बचाओ! जंगल के राजा ने रास्ता रोककर चार कदम पीछे का टिकट काट दिया!',
    persona: 'cartoon',
  },
  {
    en: 'Yikes, razor claws! Next time pack a golden shield for Lion Rex!',
    hi: 'अरे बाप रे! शेर के पंजे से बचना है तो अगली बार कवच पहन के आना!',
    persona: 'dramatic',
  },
  {
    en: 'Whoa! That big kitty definitely woke up before his morning tea!',
    hi: 'हाय दइया! लगता है शेर आज बिना चाय पिए ही मैदान में उतर आया है!',
    persona: 'cartoon',
  },
  {
    en: 'Snap! You dodged the big bite—shake it off and sprint twice as fast!',
    hi: 'खटाक! बाल-बाल बचे शेर की दहाड़ से... अब दोगुनी तेज़ी से भागो!',
    persona: 'cheer',
  },
  {
    en: 'Grrr! Lion patrol caught you speeding—four tiles back for a breather!',
    hi: 'गुर्र्र! जंगल पुलिस शेरू ने ओवरस्पीड पकड़ ली... थोड़ा पीछे हटना पड़ा!',
    persona: 'tease',
  },
];

export const PLAYER_MUD_BANTER: BanterLine[] = [
  {
    en: 'Splat! Bubble bloop! Welcome to the stickiest mud spa on Earth!',
    hi: 'छपाक! गुड़गुड़! दुनिया के सबसे चिपचिपे कीचड़ स्पा में मुफ़्त की डुबकी!',
    persona: 'cartoon',
  },
  {
    en: 'Squish squelch! Looks like your sneakers just gained fifty kilos!',
    hi: 'फँस गए भाई! कीचड़ ने तो आपके जूते पचास किलो के बना दिए!',
    persona: 'tease',
  },
  {
    en: 'Bloop! Down you sink—and pop! Back out with mud right on your nose!',
    hi: 'डुबकी लग गई! कीचड़ से बाहर निकले... पर नाक पर पूरी मिट्टी लग गई!',
    persona: 'cartoon',
  },
  {
    en: 'Whoa, quicksand prank! Next roll carries a sticky mud slowdown!',
    hi: 'अरे रे! दलदल ने टाँग पकड़ ली... अगली चाल थोड़ी धीमी रहेगी!',
    persona: 'dramatic',
  },
  {
    en: 'Free mud facial stamped! Scrub those boots clean and sprint right back!',
    hi: 'कीचड़ फ़ेशियल हो गया! चलो जल्दी जूते झाड़ो और रॉकेट बन जाओ!',
    persona: 'tease',
  },
  {
    en: 'Glug glug! Who ordered chocolate soup right under Tile turf?!',
    hi: 'गुड़गुड़! यहाँ किसने चॉकलेट कीचड़ का स्विमिंग पूल बना दिया भाई?!',
    persona: 'cartoon',
  },
];

export const PLAYER_BOOST_BANTER: BanterLine[] = [
  {
    en: 'Balle balle! Turbo shoes on—catch me if you dare, challenger!',
    hi: 'बल्ले बल्ले! टर्बो चप्पल पहनकर उड़ चले... पकड़ सको तो पकड़ लो!',
    persona: 'cheer',
  },
  {
    en: 'Boing-boing express! Coming through straight up the leaderboard!',
    hi: 'कंगारू जंप! रास्ता दो, सुपरस्टार एक्सप्रेस सबसे आगे निकल रही है!',
    persona: 'cartoon',
  },
  {
    en: 'Zoom zoom! The other player needs giant binoculars to spot you now!',
    hi: 'ज़ूम ज़ूम! अब तो दूसरे खिलाड़ी को दूरबीन लगाकर ढूँढना पड़ेगा!',
    persona: 'tease',
  },
  {
    en: 'Masala turbo overdrive! Buckle up—Tile one hundred is in sight!',
    hi: 'मसाला टर्बो मोड ऑन! सीटबेल्ट बाँध लो... मंज़िल बिल्कुल पास है!',
    persona: 'host',
  },
  {
    en: 'Sparkle blast! Golden coins and supersonic steps raining from the sky!',
    hi: 'चमकदार धमाका! सोने के सिक्कों और रॉकेट कदमों की बारिश हो गई!',
    persona: 'cheer',
  },
  {
    en: 'Spring power! Did someone hide a bouncy trampoline under that tile?',
    hi: 'गज़ब उछाल! लगता है टाइल के नीचे जादुई स्प्रिंग छिपा हुआ था!',
    persona: 'cartoon',
  },
  {
    en: 'Superstar stride! That green boost just flipped the whole match!',
    hi: 'हीरो वाली छलांग! इस हरे बूस्ट ने तो पूरा गेम ही पलट दिया!',
    persona: 'host',
  },
  {
    en: 'Vroom vroom! Clear the runway—a champion rocket just took off!',
    hi: 'व्रूम व्रूम! रनवे साफ़ कर दो... आज सुपरफास्ट एक्सप्रेस दौड़ रही है!',
    persona: 'cartoon',
  },
];

export const RIVAL_TRAPPED_BANTER: BanterLine[] = [
  {
    en: 'Haha! Look at the challenger slip and slide—instant karma strikes!',
    hi: 'हाहा! देखो प्रतिद्वंद्वी कैसे फिसलकर गुलाटी खा गया... मज़ा आ गया!',
    persona: 'tease',
  },
  {
    en: 'Oopsie for Team Red! Somebody check if their steering wheel fell off!',
    hi: 'अरे वाह! बॉस का पोपट हो गया... पूरा रास्ता बिल्कुल साफ़ है!',
    persona: 'cartoon',
  },
  {
    en: 'Yes! That sneaky opponent hit a snare—step on the gas right now!',
    hi: 'शाबाश! राइवल जाल में अटक गया... अब टॉप गियर लगा दो भाई!',
    persona: 'cheer',
  },
  {
    en: 'Busted! The other player just booked a scenic reverse tour!',
    hi: 'पकड़ा गया! दूसरा खिलाड़ी अब उल्टी गिनती गिनते हुए पीछे जा रहा है!',
    persona: 'tease',
  },
  {
    en: 'Hahaha! Did the challenger forget their jungle glasses at home today?',
    hi: 'हाहाहा! लगता है आज कंप्यूटर भाई घर पर चश्मा भूल आए हैं!',
    persona: 'cartoon',
  },
  {
    en: 'Comedy gold! Their grand masterplan just did a belly flop!',
    hi: 'पूरी कॉमेडी हो गई! टीम बी का सारा प्लान पानी में बह गया!',
    persona: 'tease',
  },
  {
    en: 'Ding dong! Free reverse ticket stamped straight for the challenger!',
    hi: 'टिंग टोंग! चैलेंजर को मुफ़्त में पीछे जाने का वीआईपी टिकट मिल गया!',
    persona: 'cartoon',
  },
  {
    en: 'Whoa, what a tumble! Someone call the comedy referee right now!',
    hi: 'अरे वाह! क्या शानदार गुलाटी मारी है सामने वाले ने... हाहाहा!',
    persona: 'tease',
  },
  {
    en: 'Sweet relief! Your rival blinked for one second and stepped in trouble!',
    hi: 'मज़ा आ गया! पलक झपकते ही राइवल सीधे गड्ढे में जा गिरा!',
    persona: 'cheer',
  },
  {
    en: 'Look ma, no brakes! Team Red is sliding backwards in slow motion!',
    hi: 'ब्रेक फेल हो गए! प्रतिद्वंद्वी तो धुआँ छोड़कर उल्टा भाग रहा है!',
    persona: 'cartoon',
  },
];

export const RIVAL_LION_BANTER: BanterLine[] = [
  {
    en: 'Roar! Good kitty! Jungle King just sent the challenger packing!',
    hi: 'शाबाश शेरू! जंगल के राजा ने राइवल को चार कदम पीछे खदेड़ दिया!',
    persona: 'cheer',
  },
  {
    en: 'Chomp! That opponent forgot rule one—never poke a grumpy lion!',
    hi: 'खटाक! दूसरा खिलाड़ी भूल गया कि सोते हुए शेर की पूँछ पर पैर नहीं रखते!',
    persona: 'tease',
  },
  {
    en: 'Haha! Watch them sprint backwards faster than those lion fangs!',
    hi: 'हाहा! शेर की दहाड़ सुनते ही प्रतिद्वंद्वी के तो तोते उड़ गए!',
    persona: 'cartoon',
  },
  {
    en: 'Lion Rex says: No entry for sneaky rivals in my jungle!',
    hi: 'शेर ने साफ बोल दिया... मेरे इलाके में चालाक राइवल की नो एंट्री!',
    persona: 'dramatic',
  },
  {
    en: 'Mega roar! Even the jungle lion is secretly cheering for Team Hero!',
    hi: 'ज़बरदस्त दहाड़! लगता है आज शेरू भी हमारी ही टीम में खेल रहा है!',
    persona: 'cheer',
  },
  {
    en: 'Crunch! Boss Kitty just gave the challenger an express ticket back!',
    hi: 'धमाका! शेर जी ने बॉस को मुफ़्त में उल्टे पाँव वापस भेज दिया!',
    persona: 'cartoon',
  },
];

export const RIVAL_MUD_BANTER: BanterLine[] = [
  {
    en: 'Splat! Team Red dove nose-first into the mud swamp! Hahaha!',
    hi: 'छपाक! चैलेंजर सीधा नाक के बल कीचड़ में धँस गया... हाहाहा!',
    persona: 'cartoon',
  },
  {
    en: 'Bubble bloop! Your challenger looks like a muddy chocolate statue now!',
    hi: 'गुड़गुड़! कीचड़ से निकलते ही राइवल पूरा मिट्टी का पुतला बन गया!',
    persona: 'tease',
  },
  {
    en: 'Sticky mud penalty for the other player! Now zoom way out in front!',
    hi: 'दूसरा खिलाड़ी कीचड़ में फँस गया! अब मौक़ा है... फटाफट आगे निकल जाओ!',
    persona: 'cheer',
  },
  {
    en: 'Squish! Free mud facial for the boss—plus a minus two slowdown!',
    hi: 'फँस गया रे! बॉस को मुफ़्त में कीचड़ का फ़ेशियल और धीमा पासा मिला!',
    persona: 'cartoon',
  },
  {
    en: 'Oh snap! Heavy mud boots on the opponent—leave them in the dust!',
    hi: 'क्या बात है! प्रतिद्वंद्वी के पैरों में कीचड़ लग गया—चलो अब रफ़्तार बढ़ाओ!',
    persona: 'tease',
  },
];

export const RIVAL_SURGE_BANTER: BanterLine[] = [
  {
    en: 'Hey! Who poured rocket fuel in the challenger’s tank? Chase them down!',
    hi: 'अरे देखो! प्रतिद्वंद्वी को टर्बो किसने पिला दिया? जल्दी पीछा करो!',
    persona: 'dramatic',
  },
  {
    en: 'Whoa, Team Red got lucky! Show them who really owns this arena!',
    hi: 'ओह हो! दूसरे खिलाड़ी की किस्मत चमक गई... अब अपनी असली ताक़त दिखाओ!',
    persona: 'dramatic',
  },
  {
    en: 'Careful! That opponent is sneaking ahead—drop a mega six next roll!',
    hi: 'ध्यान से! राइवल चुपके से आगे सरक रहा है... तगड़ा छक्का मारो!',
    persona: 'tease',
  },
  {
    en: 'Uh oh... the challenger drank double masala chai! Power-ups ready!',
    hi: 'अरे बाप रे, कंप्यूटर भाई तेज़ भाग रहे हैं... अब पावर-अप निकालने का वक़्त है!',
    persona: 'cartoon',
  },
  {
    en: 'No way! Look at them flexing! Wait till we launch our turbo combo!',
    hi: 'अरे वाह! बॉस बड़े इतरा रहे हैं... अभी हम छक्के से जवाब देते हैं!',
    persona: 'tease',
  },
  {
    en: 'Heads up, champ! Rival caught a lucky gust—time to overtake fast!',
    hi: 'होशियार चैंपियन! चैलेंजर आगे बढ़ रहा है... अभी ओवरटेक करना है!',
    persona: 'host',
  },
  {
    en: 'Alarm bells! The other player is eyeing the crown—stay razor sharp!',
    hi: 'सावधान! टीम बी ताज के करीब आ रही है... बिल्कुल ढील मत छोड़ना!',
    persona: 'dramatic',
  },
];

export const SHIELD_BANTER: BanterLine[] = [
  {
    en: 'Clang! Nice try, trap—Golden Shield says not on my watch!',
    hi: 'खटाक! बढ़िया कोशिश जाल... पर सुरक्षा कवच के आगे कोई नहीं टिकता!',
    persona: 'cheer',
  },
  {
    en: 'Sparkle block! Zero damage, pure champion swagger!',
    hi: 'चमकदार बचाव! एक खरोंच भी नहीं आई—पूरी शान से आगे बढ़ो!',
    persona: 'cartoon',
  },
  {
    en: 'Haha! That hazard bounced off your shield like a rubber ducky!',
    hi: 'हाहा! ख़तरा तो रबर की गेंद की तरह टकराकर वापस भाग गया!',
    persona: 'tease',
  },
  {
    en: 'Boink! Shield armor held strong—better luck next century, trap!',
    hi: 'टिंग! कवच ने पूरा झटका रोक लिया... जाल जी, अगली बार आना!',
    persona: 'cartoon',
  },
  {
    en: 'Denied! Golden shield turned a scary trap into victory confetti!',
    hi: 'मना है भाई! कवच ने मुसीबत को सीधे जश्न में बदल दिया!',
    persona: 'host',
  },
];

export const CHAIN_REACTION_BANTER: BanterLine[] = [
  {
    en: 'Hold everything! Double plot twist—the landing tile just woke up too!',
    hi: 'अरे रुकिए! डबल ट्विस्ट... उतरते ही एक और नया धमाका खुल गया!',
    persona: 'host',
  },
  {
    en: 'Whoa, chain reaction! Out of one wild ride straight into another surprise!',
    hi: 'बाप रे बाप! एक झटके या छलांग के ठीक बाद एक और सरप्राइज़!',
    persona: 'dramatic',
  },
  {
    en: 'Hold your dice! Board magic just chained two twists back to back!',
    hi: 'पासा संभालो! एक ही चाल में लगातार दो-दो कारनामे हो रहे हैं!',
    persona: 'host',
  },
  {
    en: 'Unbelievable! That destination tile had a secret sequel waiting for you!',
    hi: 'गज़ब हो गया! मंज़िल पर उतरते ही कहानी का पार्ट टू शुरू हो गया!',
    persona: 'cartoon',
  },
  {
    en: 'No breather allowed! Straight from one surprise into fireworks chaos!',
    hi: 'साँस भी मत लो! एक कमाल से निकलते ही दूसरा धमाका सामने आ गया!',
    persona: 'dramatic',
  },
];

export const SURPRISE_REVEAL_BANTER: BanterLine[] = [
  {
    en: 'Secret tile alert! Nobody saw that sneaky twist coming right there!',
    hi: 'गुप्त सरप्राइज़! इस नंबर पर ऐसा धमाका किसी ने नहीं सोचा था!',
    persona: 'host',
  },
  {
    en: 'Surprise trapdoor unlocked! Brace yourself for pure jungle chaos!',
    hi: 'जादुई ताला खुल गया! तैयार हो जाइए एक अनोखे सरप्राइज़ के लिए!',
    persona: 'dramatic',
  },
  {
    en: 'Wait for it... That innocent tile was wearing a disguise!',
    hi: 'ज़रा ठहरो... ये सीधा-सादा नंबर तो भेष बदलकर बैठा था!',
    persona: 'tease',
  },
  {
    en: 'Ooh! Secret button clicked! Let us see what pops out of the box!',
    hi: 'ओहो! गुप्त बटन दब गया! देखते हैं पिटारे से क्या निकलता है!',
    persona: 'cartoon',
  },
  {
    en: 'Mystery alert! Even the referee did not warn us about this tile!',
    hi: 'कमाल का सरप्राइज़! रेफरी ने तो पहले बताया ही नहीं था भाई!',
    persona: 'host',
  },
  {
    en: 'Ta-da! Hidden treasure stash or cheeky prank? Zooming in right now!',
    hi: 'ता-दा! अंदर सोने का ख़ज़ाना है या शरारत? अभी ज़ूम करके देखते हैं!',
    persona: 'cartoon',
  },
  {
    en: 'Plot twist radar beeping! Something wild just woke up beneath you!',
    hi: 'अरे बाप रे! पैरों के नीचे से तो कोई जादुई पिटारा निकल आया!',
    persona: 'dramatic',
  },
  {
    en: 'Shhh... Hear that tick-tock? Secret tile magic just came alive!',
    hi: 'सुनो ज़रा... इस शांत दिखने वाले नंबर में जादू जाग उठा है!',
    persona: 'host',
  },
];

export const PLAYER_PORTAL_BANTER: BanterLine[] = [
  {
    en: 'Zoom! Starlight warp portal—see you on the sunny side!',
    hi: 'ज़ूऊऊम! जादुई पोर्टल खुल गया... दूसरी तरफ़ मिलते हैं!',
    persona: 'cartoon',
  },
  {
    en: 'Beam me up! Instant sci-fi teleport right across the arena!',
    hi: 'टेलीपोर्ट ऑन! पलक झपकते ही बोर्ड के उस पार पहुँच गए!',
    persona: 'host',
  },
  {
    en: 'Whoosh! Secret shortcut unlocked—bye-bye jungle traffic jam!',
    hi: 'फुर्रर्र! जादुई शॉर्टकट मिल गया... सारा ट्रैफ़िक पीछे छूट गया!',
    persona: 'cheer',
  },
  {
    en: 'Swirl and pop! Portal travel faster than a shooting star!',
    hi: 'चक्कर खा के सीधा जंप! ये जादुई द्वार तो बिजली से भी तेज़ है!',
    persona: 'cartoon',
  },
  {
    en: 'Abracadabra! One cosmic hop and half the board vanished behind you!',
    hi: 'आबरा का डाबरा! एक जादुई छलांग में आधा मैदान पार कर लिया!',
    persona: 'cheer',
  },
];

export const RIVAL_PORTAL_BANTER: BanterLine[] = [
  {
    en: 'Whoa! The challenger vanished into a warp ring—keep your eyes wide open!',
    hi: 'अरे देखो! प्रतिद्वंद्वी जादुई द्वार में गायब हो गया... नज़र बनाए रखो!',
    persona: 'dramatic',
  },
  {
    en: 'Warp alert! Team Red hopped through space—time to launch our comeback!',
    hi: 'पोर्टल अलर्ट! राइवल अंतरिक्ष शॉर्टकट से निकल गया... अब बड़ा पासा फेंको!',
    persona: 'tease',
  },
  {
    en: 'Zoop! That sneaky rival dove into a glowing ring—hope it loops backwards!',
    hi: 'ज़ूप! दूसरा खिलाड़ी चमकते घेरे में कूद गया—देखते हैं कहाँ जाकर गिरता है!',
    persona: 'cartoon',
  },
];

export const RIDDLE_START_BANTER: BanterLine[] = [
  {
    en: 'Brain teaser spotlight! Crack it fast and rocket ahead!',
    hi: 'पहेली का वक़्त! फटाफट दिमाग़ चलाओ और आगे छलांग लगाओ!',
    persona: 'host',
  },
  {
    en: 'Riddle rush! Beat that ticking clock before time runs out!',
    hi: 'दिमाग़ की बत्ती जलाओ! घड़ी टिक-टिक कर रही है, सही जवाब चुनो!',
    persona: 'host',
  },
  {
    en: 'Pop quiz fever! One smart tap sends your token flying!',
    hi: 'क्विज़ शो शुरू! सही उत्तर देते ही शानदार बढ़त मिलेगी!',
    persona: 'cheer',
  },
];

export const PUZZLE_START_BANTER: BanterLine[] = [
  {
    en: 'Speed puzzle showdown! Smash the clock for bonus forward steps!',
    hi: 'तेज़ पज़ल मुकाबला! घड़ी से पहले हल करो और आगे उड़ चलो!',
    persona: 'host',
  },
  {
    en: 'Logic lock engaged! Crack the code and sprint up the board!',
    hi: 'दिमागी ताला सामने है! फटाफट कोड तोड़ो और छलांग मारो!',
    persona: 'dramatic',
  },
  {
    en: 'Quick brain spark! Spot the winning match right now!',
    hi: 'जल्दी सोचो चैंपियन! सही पैटर्न पकड़ते ही बोनस पक्का!',
    persona: 'cheer',
  },
];

export const RISK_START_BANTER: BanterLine[] = [
  {
    en: 'Risk or safe! Play it cool—or flip the golden coin of destiny?',
    hi: 'रिस्क या सेफ़?! छोटा कदम चुनो या बड़े जैकपॉट के लिए सिक्का उछालो!',
    persona: 'host',
  },
  {
    en: 'Crossroads moment! Brave dare or steady hop—your call, champ!',
    hi: 'दिल थाम लो! सुरक्षित रास्ता या तूफ़ानी दांव... फैसला आपका!',
    persona: 'dramatic',
  },
];

export const CLASH_START_BANTER: BanterLine[] = [
  {
    en: 'Rival Clash showdown! Outsmart them and steal the spotlight!',
    hi: 'सीधी टक्कर! आज तो प्रतिद्वंद्वी को पछाड़कर ही दम लेना है!',
    persona: 'dramatic',
  },
  {
    en: 'Duel bell rings! Drop your slickest move and knock them back!',
    hi: 'मुकाबले की घंटी बज गई! ज़ोरदार दांव चलकर राइवल को पीछे धकेलो!',
    persona: 'host',
  },
];

export const MINIGAME_START_BANTER: BanterLine[] = [
  {
    en: 'Arcade fever! Smash this 15-second rush to rocket forward!',
    hi: 'आर्केड धमाका! यह छोटा गेम जीतकर सीधे आगे छलांग लगाओ!',
    persona: 'cheer',
  },
  {
    en: 'Mini-game portal open! Fingers ready—show off those lightning reflexes!',
    hi: 'मिनी गेम शुरू! उंगलियाँ तैयार रखो... आज हाई स्कोर तोड़ना है!',
    persona: 'cartoon',
  },
];

export const MINIGAME_WIN_BANTER: BanterLine[] = [
  {
    en: 'Woohoo! Arcade superstar! Massive coins and fireworks unlocked!',
    hi: 'हुर्रे! मिनी गेम के बादशाह बन गए! ढेर सारे सिक्के मिले!',
    persona: 'cheer',
  },
  {
    en: 'High score legend! Even the arcade cabinet is throwing confetti!',
    hi: 'कमाल कर दिया! आर्केड मशीन भी खुशी से नाच उठी भाई!',
    persona: 'cartoon',
  },
  {
    en: 'Bullseye! Lightning reflexes, zero mercy, total arcade victory!',
    hi: 'सटीक निशाना! क्या फुर्ती दिखाई है भाई—ज़बरदस्त जीत!',
    persona: 'host',
  },
  {
    en: 'Boom! Masterclass complete! Grab that shiny trophy and keep flying!',
    hi: 'धमाका! आर्केड चैलेंज में सौ में सौ नंबर ले आए चैंपियन!',
    persona: 'cheer',
  },
];

export const MINIGAME_FAIL_BANTER: BanterLine[] = [
  {
    en: 'Ooh, so close! Shake it off—you will crush the next arcade rush!',
    hi: 'अरे बस थोड़ा सा चूक गए! कोई बात नहीं, अगली बार पक्का जीतेंगे!',
    persona: 'cartoon',
  },
  {
    en: 'Whoops! That cheeky obstacle got lucky—revenge time next round!',
    hi: 'उफ़्फ़! ज़रा-सा फिसल गए—अगले राउंड में धमाकेदार बदला लेंगे!',
    persona: 'tease',
  },
];

export const TRIPLE_SIX_PLAYER_BANTER: BanterLine[] = [
  {
    en: 'Three sixes?! Too greedy! All three rolls just went poof!',
    hi: 'तीन छक्के एक साथ?! ज़्यादा लालच भारी पड़ गया... बारी गोल हो गई!',
    persona: 'cartoon',
  },
  {
    en: 'Haha, hat-trick crash! Even the dice yelled: slow down, hero!',
    hi: 'हाहा, हैट-ट्रिक क्रैश! पासे ने भी बोल दिया... थोड़ा धीरे चलो हीरो!',
    persona: 'tease',
  },
  {
    en: 'Kaboom! Triple six overload! Zero steps on the board this turn!',
    hi: 'धड़ाम! तीन छक्कों का ओवरलोड! ये बारी तो हवा में उड़ गई!',
    persona: 'dramatic',
  },
  {
    en: 'Whoa there, speedster! Three sixes just melted the dice gearbox!',
    hi: 'अरे रुक जाओ रफ़्तार के राजा! तीन छक्कों से तो गाड़ी ही गर्म हो गई!',
    persona: 'cartoon',
  },
  {
    en: 'Oof! Hat-trick heartbreak! Next time park safely after two sixes!',
    hi: 'अरे यार! दो छक्कों पर ही रुक जाते तो काम बन जाता... हाहा!',
    persona: 'tease',
  },
];

export const TRIPLE_SIX_RIVAL_BANTER: BanterLine[] = [
  {
    en: 'Hahaha! Three sixes crash! The challenger got way too greedy!',
    hi: 'हाहाहा! तीन छक्कों का धमाका! राइवल के लालच ने उसी को डुबो दिया!',
    persona: 'tease',
  },
  {
    en: 'Bye-bye turn! Triple six explosion straight to zero for Team Red!',
    hi: 'बाय-बाय चाल! दूसरा खिलाड़ी तीन छक्के मारकर शून्य बटा सन्नाटा हो गया!',
    persona: 'cartoon',
  },
  {
    en: 'Oopsie! They broke the speedometer with three sixes! Comedy gold!',
    hi: 'अरे वाह! प्रतिद्वंद्वी ने तीन छक्के मारकर अपनी ही गाड़ी पंचर कर ली!',
    persona: 'tease',
  },
  {
    en: 'Music to my ears! The opponent rolled a hat-trick of sixes and crashed!',
    hi: 'वाह भाई वाह! कंप्यूटर भाई ने खुद ही अपने पैरों पर कुल्हाड़ी मार ली!',
    persona: 'cheer',
  },
  {
    en: 'Popcorn time! Watch the boss lose all eighteen steps in one puff!',
    hi: 'पॉपकॉर्न लाओ भाई! बॉस की पूरी मेहनत एक पल में धुआँ बन गई!',
    persona: 'cartoon',
  },
];

export const PLAYER_WIND_BANTER: BanterLine[] = [
  {
    en: 'Wheee! Jungle express wind! Hold tight onto your hat!',
    hi: 'हुर्रे! तेज़ जंगली हवा के साथ उड़ चले... अपनी टोपी संभालो भाई!',
    persona: 'cheer',
  },
  {
    en: 'Whoosh! First-class airline ticket straight across the board!',
    hi: 'ज़ूऊऊम! बिना टिकट के सीधी हवाई सवारी मिल गई!',
    persona: 'cartoon',
  },
  {
    en: 'Turbo breeze incoming! Look at all those tiles flying below you!',
    hi: 'तेज़ आँधी आ गई! देखो कैसे हवा में उड़कर सफ़र कट रहा है!',
    persona: 'host',
  },
  {
    en: 'Hold tight! Jungle cyclone just gave our champion giant wings!',
    hi: 'कस के पकड़ लो! जंगली हवा ने तो पूरा मैच ही उड़ा दिया!',
    persona: 'dramatic',
  },
  {
    en: 'Look up in the sky! Bird? Plane? Nope—it is our flying hero!',
    hi: 'आसमान में देखो! चिड़िया है या जहाज़? अरे ये तो हमारा हीरो उड़ रहा है!',
    persona: 'cartoon',
  },
];

export const RIVAL_WIND_TAILWIND_BANTER: BanterLine[] = [
  {
    en: 'Hey! The wind just gave the challenger a free boost! Hunt them down!',
    hi: 'अरे देखो! हवा ने प्रतिद्वंद्वी को मुफ़्त में आगे उड़ा दिया... जल्दी पीछा करो!',
    persona: 'dramatic',
  },
  {
    en: 'Whoosh! Lucky breeze pushed Team Red ahead—roll big next turn!',
    hi: 'अरे रे! हवा ने राइवल को आगे धकेल दिया... अब बड़ा पासा फेंको!',
    persona: 'tease',
  },
  {
    en: 'No fair, wind! Giving the other player a free taxi? We will catch up!',
    hi: 'चीटिंग है हवा जी! दूसरे खिलाड़ी को मुफ़्त टैक्सी दे दी? हम अभी पकड़ लेंगे!',
    persona: 'cartoon',
  },
  {
    en: 'Hold on! Wind express dropped the boss ahead—time for our turbo surge!',
    hi: 'अरे हवा ने तो चैलेंजर को लिफ़्ट दे दी—अब हमारी टर्बो चाल की बारी है!',
    persona: 'host',
  },
];

export const RIVAL_WIND_HEADWIND_BANTER: BanterLine[] = [
  {
    en: 'Haha! Whoosh! That gust blew the challenger right backwards!',
    hi: 'हाहा! तेज़ हवा ने राइवल को पीछे उड़ा कर फेंक दिया!',
    persona: 'cartoon',
  },
  {
    en: 'Reverse gear! Even the jungle wind is cheering on Team Hero today!',
    hi: 'रिवर्स गियर! आज तो हवा भी आपके साथ टीम बनाकर खेल रही है!',
    persona: 'cheer',
  },
  {
    en: 'Bye-bye lead! Team Red just got blown backwards in slow motion!',
    hi: 'बाय-बाय बढ़त! प्रतिद्वंद्वी तो उड़कर उल्टा पीछे जा गिरा!',
    persona: 'tease',
  },
  {
    en: 'Wind slap! Look at the other player sailing the wrong direction... hahaha!',
    hi: 'हवा का ज़ोरदार झोंका! बॉस तो उल्टी दिशा में उड़ चला... हाहाहा!',
    persona: 'cartoon',
  },
];

export const NEAR_MISS_BANTER: BanterLine[] = [
  {
    en: 'Too big! Need an exact roll for Tile one hundred—stay cool!',
    hi: 'अरे ज़रा ज़्यादा आ गया! सौ पर जाने के लिए बिल्कुल सटीक नंबर चाहिए!',
    persona: 'host',
  },
  {
    en: 'Whoa, hit the brakes! Overshot Tile 100 by one inch—next roll is yours!',
    hi: 'ब्रेक मारो भाई! सौ नंबर बस एक कदम से निकल गया... अगली बारी पक्की!',
    persona: 'cartoon',
  },
  {
    en: 'Tease of the century! The crown winked and said: exact number please!',
    hi: 'क्या मज़ाक है! ताज ने आंख मारकर बोला... बिल्कुल सही गिनती लाओ!',
    persona: 'tease',
  },
  {
    en: 'So close you can smell the gold coins! Aim exact next throw!',
    hi: 'सिक्कों की खुशबू यहीं से आ रही है! बस अगली बार सटीक पासा फेंकना!',
    persona: 'cheer',
  },
];

export const FINAL_STRETCH_BANTER: BanterLine[] = [
  {
    en: 'Almost at one hundred! Every single tile counts now—heartbeat mode on!',
    hi: 'हम सौ के बहुत पास हैं! अब धड़कनें तेज़ और हर कदम कीमती है!',
    persona: 'dramatic',
  },
  {
    en: 'Final stretch alert! Heartbeat drums rolling—finish like a champion!',
    hi: 'आखिरी मोड़ आ गया! दिल की धड़कन तेज़... अब जीतकर ही रुकना!',
    persona: 'host',
  },
  {
    en: 'Tile 100 is right in sight! Dodge those sneaky traps on the home stretch!',
    hi: 'सौ नंबर सामने चमक रहा है! बस आखिरी जालों से बचके निकलना!',
    persona: 'dramatic',
  },
];

export const BOSS_TWIST_BANTER: BanterLine[] = [
  {
    en: 'Uh oh! The Boss just dropped a sneaky arena trick—eyes wide open!',
    hi: 'अरे देखो! महाबली बॉस ने शरारती जाल बिछा दिया... सावधान रहना!',
    persona: 'dramatic',
  },
  {
    en: 'Boss twist incoming! New danger planted right on the path ahead!',
    hi: 'बॉस का ट्विस्ट आ गया! आगे के रास्ते में नया ख़तरा रख दिया गया है!',
    persona: 'host',
  },
  {
    en: 'Cheeky Boss move! Too bad champions love a dramatic plot twist!',
    hi: 'बॉस की चालाकी तो देखो! पर असली चैंपियन ऐसे ट्विस्ट से नहीं डरते!',
    persona: 'tease',
  },
];

export const VICTORY_BANTER: BanterLine[] = [
  {
    en: 'Yay! Tile one hundred conquered! Cue the golden coin rain party!',
    hi: 'हुर्रे! सौ नंबर फ़तेह! चलो सोने के सिक्कों की बारिश शुरू करो!',
    persona: 'cheer',
  },
  {
    en: 'Champion of the arena! Fireworks, applause, and glory belong to you!',
    hi: 'मैदान के असली विजेता! आतिशबाज़ी और तालियाँ सिर्फ़ आपके नाम!',
    persona: 'host',
  },
  {
    en: 'What a finish! Wave to the crowd—you smashed every twist on the board!',
    hi: 'क्या शानदार अंत था! भीड़ को हाथ हिलाओ... आपने हर ट्विस्ट जीत लिया!',
    persona: 'cheer',
  },
  {
    en: 'Unbelievable victory! Tell the challenger to practice harder for round two!',
    hi: 'लाजवाब जीत! प्रतिद्वंद्वी से बोलो... अगली बार थोड़ी और प्रैक्टिस करके आए!',
    persona: 'tease',
  },
];

export const BOSS_VICTORY_BANTER: BanterLine[] = [
  {
    en: 'Boom! You toppled the Arena Boss! Let the royal fireworks roar!',
    hi: 'धमाका! आपने महाबली बॉस को धूल चटा दी! शाही आतिशबाज़ी शुरू!',
    persona: 'host',
  },
  {
    en: 'Boss defeated in legendary style! Gold coins raining from the sky!',
    hi: 'बॉस चित्त हो गया! आसमान से जीत और सिक्कों की बरसात हो रही है!',
    persona: 'cheer',
  },
  {
    en: 'Hail the new ruler of the jungle! Even Boss Lion Rex bowed down!',
    hi: 'नए चैंपियन की जय हो! आज तो बॉस ने भी हार मानकर सलाम ठोक दिया!',
    persona: 'dramatic',
  },
];

export const DEFEAT_BANTER: BanterLine[] = [
  {
    en: 'Oh no! Team Red sneaked onto Tile 100 first—hit rematch for sweet revenge!',
    hi: 'ओह हो! राइवल पहले सौ पर पहुँच गया... अभी रीमैच दबाकर बदला लो!',
    persona: 'dramatic',
  },
  {
    en: 'Photo finish heartbreak! One tiny roll away—let us run it straight back!',
    hi: 'अरे बस एक कदम दूर थे! चलो तुरंत नया मुकाबला शुरू करते हैं!',
    persona: 'cartoon',
  },
  {
    en: 'The challenger stole this round—warm up that dice hand and crush them next match!',
    hi: 'इस बार प्रतिद्वंद्वी बाज़ी ले गया... अगली चाल में पूरा हिसाब चुकता करेंगे!',
    persona: 'cheer',
  },
];
