import { OccasionSlug, SurpriseConfig, ThemeType } from '../types';
import { DEFAULT_MEDIA_ASSETS } from './defaultAssets';

export interface OccasionTemplatePreset {
  slug: OccasionSlug;
  label: string;
  headlinePrefix: string;
  badgeText: string;
  subheadline: string;
  buttonLabel: string;
  ceremonyTitle: string;
  ceremonySubtitle: string;
  bannerText: string;
  voucherLabel: string;
  vowLabel: string;
  footerQuote: string;
  defaultTheme: ThemeType;
  loveLetterTitle: string;
  loveLetterBody: (recipient: string, sender: string) => string;
  finaleMessageTitle: string;
  finaleMessageBody: string;
  finalePromise: string;
  showCakeSection: boolean;
}

export const OCCASION_PRESETS: Record<OccasionSlug, OccasionTemplatePreset> = {
  birthday: {
    slug: 'birthday',
    label: 'Birthday Surprise',
    headlinePrefix: 'Happy Birthday,',
    badgeText: 'A Celebration of You & Our Love',
    subheadline: 'Today the world is celebrating the most wonderful soul in it.',
    buttonLabel: 'Send Birthday Kisses & Love',
    ceremonyTitle: 'Blow Out The Candles 🎂',
    ceremonySubtitle: 'Tap the glowing candles to make a wish, switch cake flavors, ignite sparklers, and celebrate together!',
    bannerText: 'HAPPY♥BIRTHDAY',
    voucherLabel: 'Birthday Love Coupons 🎟️',
    vowLabel: 'My Birthday Vow To You:',
    footerQuote: 'May your birthday be as unforgettable and magical as you are.',
    defaultTheme: 'rose',
    loveLetterTitle: 'To the one who holds my heart,',
    loveLetterBody: (recipient) =>
      `From the very moment you walked into my life, every day turned into something softer, brighter, and infinitely more magical.\n\nYou make ordinary moments feel like poetry—the way your eyes light up when you laugh, the warmth in your gentle hugs after a long day, and the quiet comfort of just existing next to you.\n\nOn your birthday, ${recipient}, I just want you to know how deeply you are cherished, celebrated, and loved. Today, tomorrow, and every day after, I am so grateful to walk beside you. ❤️`,
    finaleMessageTitle: 'My Forever Promise To You 💍',
    finaleMessageBody:
      'May this year bring you all the endless happiness, gentle mornings, laughing fits, and dreams come true that your beautiful soul deserves. You are my favorite adventure and my safest haven.',
    finalePromise:
      'I promise to always hold your hand, make you laugh on rainy days, steal your hoodies, and love you more with every sunrise. Happy Birthday! 🎂✨',
    showCakeSection: true,
  },
  valentine: {
    slug: 'valentine',
    label: "Valentine's Day Surprise",
    headlinePrefix: "Happy Valentine's Day,",
    badgeText: "Our Heartfelt Valentine's Keepsake",
    subheadline: 'Every heartbeat, every whispered wish, and every dream belongs to you.',
    buttonLabel: 'Send Valentine Kisses 💋',
    ceremonyTitle: 'Make Our Valentine Wish ✨',
    ceremonySubtitle: 'Light our romantic wishes together, ignite golden sparklers, and seal a secret note from your heart!',
    bannerText: 'BE♥MY♥VALENTINE',
    voucherLabel: 'Romantic Date Coupons 🎟️',
    vowLabel: "My Valentine's Promise:",
    footerQuote: 'You are my favorite love story, today and every Valentine to come.',
    defaultTheme: 'sensual-passion',
    loveLetterTitle: 'My Dearest Valentine,',
    loveLetterBody: (recipient) =>
      `Loving you is the easiest, sweetest thing my heart has ever known.\n\nWith you, ${recipient}, even quiet evenings feel like a romantic movie. Thank you for turning my world into warmth, laughter, and endless affection.\n\nToday is just another excuse to remind you that out of all the souls in the universe, my heart chose you—and it keeps choosing you every single day. ❤️🌹`,
    finaleMessageTitle: 'You Are My Forever Valentine 🌹',
    finaleMessageBody:
      'No bouquet of roses or box of chocolates could ever measure up to the joy you bring into my life. Thank you for being my partner in love and laughter.',
    finalePromise:
      'I promise to keep wooing you, holding you close under the stars, and writing new chapters of romance with you forever. ❤️',
    showCakeSection: true,
  },
  'marriage-anniversary': {
    slug: 'marriage-anniversary',
    label: 'Marriage Anniversary Surprise',
    headlinePrefix: 'Happy Anniversary,',
    badgeText: 'Celebrating Our Sacred Journey Together',
    subheadline: 'Another year of marriage, shared laughter, and growing deeper in love.',
    buttonLabel: 'Send Anniversary Love 💍',
    ceremonyTitle: 'Toast To Our Forever Years 🥂',
    ceremonySubtitle: 'Celebrate our anniversary milestone, seal a wish for our next year together, and watch our special surprise!',
    bannerText: 'HAPPY♥ANNIVERSARY',
    voucherLabel: 'Marriage Love Vouchers 🎟️',
    vowLabel: 'My Anniversary Vow:',
    footerQuote: 'Growing older beside you is the greatest blessing of my life.',
    defaultTheme: 'couple-love',
    loveLetterTitle: 'To My Beloved Spouse & Forever Partner,',
    loveLetterBody: (recipient) =>
      `Looking back at the day we said "I do," I never imagined how much richer, deeper, and sweeter life could become beside you.\n\n${recipient}, thank you for every shared cup of morning tea, every hand held through challenges, and every quiet smile across the room that still makes my heart skip.\n\nHappy Marriage Anniversary, my love. Here is to all the years behind us and a lifetime of grace ahead. 💍✨`,
    finaleMessageTitle: 'Still Choosing You Every Morning 💍',
    finaleMessageBody:
      'Through every season, our bond has grown stronger, kinder, and more radiant. You are my home, my peace, and my greatest joy.',
    finalePromise:
      'I promise to keep honoring our vows, cherishing the little moments, and loving you endlessly through every anniversary to come. 🥂❤️',
    showCakeSection: true,
  },
  'love-anniversary': {
    slug: 'love-anniversary',
    label: 'Love Anniversary Surprise',
    headlinePrefix: 'Happy Love Anniversary,',
    badgeText: 'Celebrating Our Beautiful Love Story',
    subheadline: 'Every month, every day, and every memory with you is pure magic.',
    buttonLabel: 'Send Endless Love 💖',
    ceremonyTitle: 'Celebrate Our Love Milestone ✨',
    ceremonySubtitle: 'Ignite sparklers for our journey, seal your secret wish for us, and unlock our celebration surprise!',
    bannerText: 'FOREVER♥TOGETHER',
    voucherLabel: 'Couple Date Coupons 🎟️',
    vowLabel: 'My Promise For Our Journey:',
    footerQuote: 'Every day since we met has been my favorite chapter.',
    defaultTheme: 'crimson',
    loveLetterTitle: 'To My Favorite Person in the World,',
    loveLetterBody: (recipient) =>
      `Time flies when I am busy falling more in love with you.\n\nFrom our very first conversation to this exact moment, ${recipient}, you have painted my life in the brightest colors. You understand me without words and make me feel cherished in ways I never dreamed possible.\n\nHappy Love Anniversary, sweetheart. Thank you for being mine. ❤️💫`,
    finaleMessageTitle: 'To Many More Adventures Together ✨',
    finaleMessageBody:
      'Every Polaroid, every late-night call, and every inside joke has woven a love story I would live a thousand times over.',
    finalePromise:
      'I promise to protect your smile, cheer loudest for your dreams, and love you deeper with each passing anniversary. 💖',
    showCakeSection: true,
  },
  proposal: {
    slug: 'proposal',
    label: 'Proposal Surprise',
    headlinePrefix: 'My Heart Has A Question,',
    badgeText: 'A Once-in-a-Lifetime Confession of Love',
    subheadline: 'Before you read the final surprise, take a journey through everything you mean to me.',
    buttonLabel: 'Send My Heartbeat 💓',
    ceremonyTitle: 'Seal Our Forever Promise 💍',
    ceremonySubtitle: 'Make a wish for our future together, spark the lights, and open the final treasure box at the end!',
    bannerText: 'WILL♥YOU♥BE♥MINE',
    voucherLabel: 'Forever Promises 🎟️',
    vowLabel: 'My Forever Question & Vow:',
    footerQuote: 'My heart knew it was you from the very beginning.',
    defaultTheme: 'celestial-stardust',
    loveLetterTitle: 'Read This Slowly With All My Heart,',
    loveLetterBody: (recipient) =>
      `I have tried a hundred times to put into words what you mean to me, yet every sentence feels too small for how completely you have captured my soul.\n\n${recipient}, with you I am brave, gentle, understood, and truly happy. When I picture my future—every sunrise, every milestone, every quiet Sunday—I only ever see you standing beside me.\n\nScroll to the very end and unwrap the final gift box when you are ready... 💍✨`,
    finaleMessageTitle: 'Will You Spend Forever With Me? 💍',
    finaleMessageBody:
      'Every path I have walked led me straight to you. I want to build a lifetime of laughter, home, and unwavering devotion by your side.',
    finalePromise:
      'I promise to love you fiercely, listen gently, stand beside you in every storm, and cherish you forever. Say yes to our forever? 💍❤️',
    showCakeSection: true,
  },
  'special-occasion': {
    slug: 'special-occasion',
    label: 'Special Occasion Surprise',
    headlinePrefix: 'Celebrating You,',
    badgeText: 'Crafted Exclusively With Love & Gratitude',
    subheadline: 'A dedicated keepsake created to celebrate how extraordinary you are.',
    buttonLabel: 'Send Warm Wishes ✨',
    ceremonyTitle: 'Make A Special Celebration Wish 🌟',
    ceremonySubtitle: 'Light the celebration sparklers, seal your heartfelt wish, and unlock the surprise treasure!',
    bannerText: 'CELEBRATE♥WITH♥LOVE',
    voucherLabel: 'Special Treat Vouchers 🎟️',
    vowLabel: 'My Heartfelt Dedication:',
    footerQuote: 'You deserve every bit of joy, magic, and celebration today.',
    defaultTheme: 'sunset',
    loveLetterTitle: 'For Someone Truly Unforgettable,',
    loveLetterBody: (recipient) =>
      `Some moments in life deserve more than a quick text—they deserve a whole world built just to make you smile.\n\n${recipient}, thank you for bringing light, kindness, and unforgettable memories into my life. Every memory in this keepsake was chosen to remind you how deeply appreciated you are.\n\nTake your time, enjoy the music, and unwrap every little surprise waiting for you. ✨💛`,
    finaleMessageTitle: 'Here Is To Your Brightest Chapter ✨',
    finaleMessageBody:
      'May every door open with grace, may every smile return to you tenfold, and may you always feel how loved you truly are.',
    finalePromise:
      'No matter the season or milestone, I will always be cheering for you with all my heart. 🌟❤️',
    showCakeSection: true,
  },
};

export function buildSurpriseConfigForOccasion(params: {
  occasionSlug: OccasionSlug;
  recipientName: string;
  senderName: string;
  occasionDate?: string;
  relationshipStartDate?: string;
  relationshipNote?: string;
}): SurpriseConfig {
  const preset = OCCASION_PRESETS[params.occasionSlug] || OCCASION_PRESETS.birthday;
  const recipient = params.recipientName.trim() || 'My Sweetheart';
  const sender = params.senderName.trim() || 'Your Favorite Person';
  const occasionDate = params.occasionDate || new Date().toISOString().split('T')[0];

  const letterBody = params.relationshipNote?.trim()
    ? `${preset.loveLetterBody(recipient, sender)}\n\n${params.relationshipNote.trim()}`
    : preset.loveLetterBody(recipient, sender);

  return {
    occasionCategory: preset.slug,
    occasionTitle: preset.label,
    occasionBadge: preset.badgeText,
    occasionHeadlinePrefix: preset.headlinePrefix,
    occasionSubheadline: preset.subheadline,
    occasionButtonLabel: preset.buttonLabel,
    occasionCeremonyTitle: preset.ceremonyTitle,
    occasionCeremonySubtitle: preset.ceremonySubtitle,
    occasionBannerText: preset.bannerText,
    occasionVoucherLabel: preset.voucherLabel,
    occasionVowLabel: preset.vowLabel,
    occasionFooterQuote: preset.footerQuote,
    showCakeSection: preset.showCakeSection,
    siteLockEnabled: false,
    siteLockPassword: '',
    recipientName: recipient,
    recipientNickname: 'My Favorite Soul ✨',
    senderName: sender,
    birthdayDate: occasionDate,
    relationshipStartDate: params.relationshipStartDate || '2022-06-14',
    customizationPassword: '',
    theme: preset.defaultTheme,
    viewMode: 'scroll',
    loveLetterTitle: preset.loveLetterTitle,
    loveLetterBody: letterBody,
    secretWishPrompt: 'Close your eyes, make a heartfelt wish, and seal it here...',
    finaleMessageTitle: preset.finaleMessageTitle,
    finaleMessageBody: preset.finaleMessageBody,
    finalePromise: preset.finalePromise,
    polaroids: [
      {
        id: 'p1',
        url: DEFAULT_MEDIA_ASSETS.memoryCafeImg,
        caption: 'Where our favorite memories began ☕💫',
        date: 'Sweet Beginning',
        location: 'Little Corner Cafe',
        noteOnBack: 'The second you smiled, I felt like I had found my favorite place in the world.',
      },
      {
        id: 'p2',
        url: DEFAULT_MEDIA_ASSETS.memoryStargazingImg,
        caption: 'Stargazing & late night talks 🌌',
        date: 'Starlit Night',
        location: 'Under the open sky',
        noteOnBack: 'We talked for hours about everything and nothing, and I never wanted the night to end.',
      },
      {
        id: 'p3',
        url: DEFAULT_MEDIA_ASSETS.memoryRoadtripImg,
        caption: 'Golden hour drive together 🌅',
        date: 'Golden Memories',
        location: 'Open road',
        noteOnBack: 'Singing our favorite songs with the windows down—pure magic in one frame.',
      },
      {
        id: 'p4',
        url: DEFAULT_MEDIA_ASSETS.surpriseRosesImg,
        caption: 'Always worth celebrating 🌹❤️',
        date: occasionDate,
        location: 'In my heart',
        noteOnBack: 'Every single moment beside you is a treasure I hold close.',
      },
    ],
    reasons: [
      {
        id: 'r1',
        title: 'Your Contagious Smile',
        message: 'The effortless way your whole face lights up whenever you get excited about something sweet.',
        icon: 'Heart',
      },
      {
        id: 'r2',
        title: 'How Safe You Make Me Feel',
        message: 'Just hearing your voice melts away all the noise in the world.',
        icon: 'ShieldHeart',
      },
      {
        id: 'r3',
        title: 'Your Kind & Gentle Heart',
        message: 'The warmth you show every day inspires me more than words can express.',
        icon: 'Sparkles',
      },
      {
        id: 'r4',
        title: 'Our Inside Jokes',
        message: 'We can exchange one look across a room and immediately burst out laughing.',
        icon: 'Smile',
      },
      {
        id: 'r5',
        title: 'Your Warmest Hugs',
        message: 'The kind of hugs where you squeeze a little tighter before letting go.',
        icon: 'Flame',
      },
      {
        id: 'r6',
        title: 'The Way You Care',
        message: 'Patiently, genuinely, and with all your heart. I never take it for granted.',
        icon: 'Crown',
      },
    ],
    coupons: [
      {
        id: 'c1',
        title: 'Unlimited Free Hugs & Cuddles',
        description: 'Redeemable anytime for endless warm hugs and cozy comfort. No expiration date!',
        icon: 'Heart',
        redeemed: false,
        code: 'LOVE-CUDDLE-99',
      },
      {
        id: 'c2',
        title: 'Dessert or Midnight Treat Run',
        description: 'Your favorite dessert or snack delivered with love and zero questions asked.',
        icon: 'IceCream',
        redeemed: false,
        code: 'SWEET-TREAT-01',
      },
      {
        id: 'c3',
        title: 'Movie & Cozy Night — Your Pick',
        description: 'You choose the film, grab the softest blanket, and snacks are on me.',
        icon: 'Film',
        redeemed: false,
        code: 'CINEMA-PASS-22',
      },
      {
        id: 'c4',
        title: '1-Hour Relaxation & Shoulder Massage',
        description: 'A calm pampering session with soothing music and total relaxation.',
        icon: 'Sparkles',
        redeemed: false,
        code: 'VIP-RELAX-77',
      },
      {
        id: 'c5',
        title: 'Dream Candlelight Dinner Date',
        description: 'Dressed up or casual—our table for two is yours to schedule anytime.',
        icon: 'Award',
        redeemed: false,
        code: 'DINNER-VIP-08',
      },
      {
        id: 'c6',
        title: 'Breakfast in Bed Deluxe',
        description: 'Warm coffee or tea and your favorite breakfast served right to you.',
        icon: 'Coffee',
        redeemed: false,
        code: 'MORNING-LOVE-10',
      },
    ],
    bgMusicEnabled: true,
    bgMusicAutoPlay: true,
    musicType: 'synth',
    musicYoutubeUrl: '',
    musicAudioUrl: '',
    musicAudioName: '',
    bgMusicStartTime: 0,
    bgMusicEndTime: 0,
    bgMusicDuration: 0,
    bgMusicLoop: true,
    introMusicEnabled: true,
    introMusicType: 'happy_birthday_chime',
    introMusicStartTime: 0,
    introMusicEndTime: 6,
    introMusicDuration: 6,
    introMusicAutoPlayDelay: 0,
    introMusicAutoMute: true,
    introMusicAudioUrl: '',
    introMusicAudioName: '',
    introMusicYoutubeUrl: '',
    celebrationVideoType: 'default',
    celebrationVideoUrl: '',
    celebrationVideoName: '',
    celebrationVideoAutoplay: true,
    celebrationVideoDuration: 15,
    surpriseBoxMediaType: 'image',
    surpriseBoxMediaUrl: DEFAULT_MEDIA_ASSETS.surpriseRosesImg,
    surpriseBoxMediaName: 'Romantic Keepsake',
    surpriseBoxMediaCaption: `You are the greatest treasure in my life, ${recipient}. ❤️✨`,
    surpriseBoxYoutubeUrl: '',
    surpriseBoxAutoplayVideo: true,
    sealedWish: '',
    sealedWishDate: '',
    sealedWishesHistory: [],
    mediaLibrary: [],
  };
}
