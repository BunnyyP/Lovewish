import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

// Load Firebase client config (non-secret public config used for Identity Toolkit token lookup)
const FIREBASE_CONFIG_PATH = path.join(process.cwd(), "firebase-applet-config.json");
let FIREBASE_API_KEY = "";
if (fs.existsSync(FIREBASE_CONFIG_PATH)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, "utf-8"));
    FIREBASE_API_KEY = parsed.apiKey || "";
  } catch {
    // Ignore parse error
  }
}

const ADMIN_OWNER_EMAIL = "technochilde@gmail.com";

// =========================================================================
// CRYPTOGRAPHY & SESSION HELPERS (Zero hardcoded secrets, scrypt + HMAC)
// =========================================================================

function getOrCreateHmacSecret(dbDir: string): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const secretFile = path.join(dbDir, ".hmac_secret");
  if (fs.existsSync(secretFile)) {
    const existing = fs.readFileSync(secretFile, "utf-8").trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  return generated;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  uid: string;
  email: string;
  role: "customer" | "super_admin";
  exp: number;
}

function signSessionToken(payload: Omit<TokenPayload, "exp">, secret: string, ttlSeconds = 7 * 24 * 3600): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string, secret: string): TokenPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  if (!timingSafeStringEqual(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as TokenPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

async function verifyFirebaseIdTokenWithGoogle(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
} | null> {
  if (!idToken || !FIREBASE_API_KEY) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as any;
    const user = json?.users?.[0];
    if (!user || !user.localId || !user.email) return null;
    return {
      uid: user.localId,
      email: String(user.email).toLowerCase(),
      emailVerified: Boolean(user.emailVerified),
      displayName: user.displayName,
    };
  } catch {
    return null;
  }
}

function sanitizeSafeUrl(url: unknown): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("default:")
  ) {
    return trimmed;
  }
  return "";
}

function sanitizeText(val: unknown, maxLen = 200): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

// =========================================================================
// OCCASION TEMPLATE BUILDER (Server-Safe, zero .jpg ES imports)
// =========================================================================

function buildInitialServerConfig(params: {
  categorySlug: string;
  recipientName: string;
  senderName: string;
  occasionDate?: string;
  relationshipNote?: string;
}) {
  const recipient = params.recipientName || "My Sweetheart";
  const sender = params.senderName || "Your Favorite Person";
  const occasionDate = params.occasionDate || new Date().toISOString().split("T")[0];

  const presets: Record<string, any> = {
    birthday: {
      occasionTitle: "Birthday Surprise",
      occasionBadge: "A Celebration of You & Our Love",
      occasionHeadlinePrefix: "Happy Birthday,",
      occasionSubheadline: "Today the world is celebrating the most wonderful soul in it.",
      occasionButtonLabel: "Send Birthday Kisses & Love",
      occasionCeremonyTitle: "Blow Out The Candles 🎂",
      occasionCeremonySubtitle: "Tap the glowing candles to make a wish, switch cake flavors, ignite sparklers, and celebrate together!",
      occasionBannerText: "HAPPY♥BIRTHDAY",
      occasionVoucherLabel: "Birthday Love Coupons 🎟️",
      occasionVowLabel: "My Birthday Vow To You:",
      occasionFooterQuote: "May your birthday be as unforgettable and magical as you are.",
      theme: "rose",
      loveLetterTitle: "To the one who holds my heart,",
      loveLetterBody: `On your birthday, ${recipient}, I just want you to know how deeply you are cherished, celebrated, and loved. Today, tomorrow, and every day after, I am so grateful to walk beside you. ❤️`,
      finaleMessageTitle: "My Forever Promise To You 💍",
      finaleMessageBody: "May this year bring you endless happiness, gentle mornings, and dreams come true.",
      finalePromise: "I promise to always hold your hand, make you laugh on rainy days, and love you more with every sunrise. Happy Birthday! 🎂✨",
    },
    valentine: {
      occasionTitle: "Valentine's Day Surprise",
      occasionBadge: "Our Heartfelt Valentine's Keepsake",
      occasionHeadlinePrefix: "Happy Valentine's Day,",
      occasionSubheadline: "Every heartbeat, every whispered wish, and every dream belongs to you.",
      occasionButtonLabel: "Send Valentine Kisses 💋",
      occasionCeremonyTitle: "Make Our Valentine Wish ✨",
      occasionCeremonySubtitle: "Light our romantic wishes together, ignite golden sparklers, and seal a secret note!",
      occasionBannerText: "BE♥MY♥VALENTINE",
      occasionVoucherLabel: "Romantic Date Coupons 🎟️",
      occasionVowLabel: "My Valentine's Promise:",
      occasionFooterQuote: "You are my favorite love story, today and every Valentine to come.",
      theme: "sensual-passion",
      loveLetterTitle: "My Dearest Valentine,",
      loveLetterBody: `Loving you is the sweetest thing my heart has ever known, ${recipient}. Out of all the souls in the universe, my heart chose you. ❤️🌹`,
      finaleMessageTitle: "You Are My Forever Valentine 🌹",
      finaleMessageBody: "No bouquet of roses could ever measure up to the joy you bring into my life.",
      finalePromise: "I promise to keep wooing you, holding you close under the stars, and loving you endlessly. ❤️",
    },
    "marriage-anniversary": {
      occasionTitle: "Marriage Anniversary Surprise",
      occasionBadge: "Celebrating Our Sacred Journey Together",
      occasionHeadlinePrefix: "Happy Anniversary,",
      occasionSubheadline: "Another year of marriage, shared laughter, and growing deeper in love.",
      occasionButtonLabel: "Send Anniversary Love 💍",
      occasionCeremonyTitle: "Toast To Our Forever Years 🥂",
      occasionCeremonySubtitle: "Celebrate our anniversary milestone, seal a wish for our next year together, and watch our special surprise!",
      occasionBannerText: "HAPPY♥ANNIVERSARY",
      occasionVoucherLabel: "Marriage Love Vouchers 🎟️",
      occasionVowLabel: "My Anniversary Vow:",
      occasionFooterQuote: "Growing older beside you is the greatest blessing of my life.",
      theme: "couple-love",
      loveLetterTitle: "To My Beloved Spouse & Forever Partner,",
      loveLetterBody: `Looking back at the day we said "I do," ${recipient}, thank you for every shared laugh and quiet smile. Happy Marriage Anniversary! 💍✨`,
      finaleMessageTitle: "Still Choosing You Every Morning 💍",
      finaleMessageBody: "Through every season, our bond has grown stronger, kinder, and more radiant.",
      finalePromise: "I promise to keep honoring our vows and loving you endlessly through every anniversary to come. 🥂❤️",
    },
    "love-anniversary": {
      occasionTitle: "Love Anniversary Surprise",
      occasionBadge: "Celebrating Our Beautiful Love Story",
      occasionHeadlinePrefix: "Happy Love Anniversary,",
      occasionSubheadline: "Every month, every day, and every memory with you is pure magic.",
      occasionButtonLabel: "Send Endless Love 💖",
      occasionCeremonyTitle: "Celebrate Our Love Milestone ✨",
      occasionCeremonySubtitle: "Ignite sparklers for our journey, seal your secret wish for us, and unlock our celebration surprise!",
      occasionBannerText: "FOREVER♥TOGETHER",
      occasionVoucherLabel: "Couple Date Coupons 🎟️",
      occasionVowLabel: "My Promise For Our Journey:",
      occasionFooterQuote: "Every day since we met has been my favorite chapter.",
      theme: "crimson",
      loveLetterTitle: "To My Favorite Person in the World,",
      loveLetterBody: `From our very first conversation to this moment, ${recipient}, you have painted my life in the brightest colors. ❤️💫`,
      finaleMessageTitle: "To Many More Adventures Together ✨",
      finaleMessageBody: "Every memory and inside joke has woven a love story I would live a thousand times over.",
      finalePromise: "I promise to protect your smile and love you deeper with each passing anniversary. 💖",
    },
    proposal: {
      occasionTitle: "Proposal Surprise",
      occasionBadge: "A Once-in-a-Lifetime Confession of Love",
      occasionHeadlinePrefix: "My Heart Has A Question,",
      occasionSubheadline: "Take a journey through everything you mean to me before opening the final surprise.",
      occasionButtonLabel: "Send My Heartbeat 💓",
      occasionCeremonyTitle: "Seal Our Forever Promise 💍",
      occasionCeremonySubtitle: "Make a wish for our future together, spark the lights, and open the final treasure box!",
      occasionBannerText: "WILL♥YOU♥BE♥MINE",
      occasionVoucherLabel: "Forever Promises 🎟️",
      occasionVowLabel: "My Forever Question & Vow:",
      occasionFooterQuote: "My heart knew it was you from the very beginning.",
      theme: "celestial-stardust",
      loveLetterTitle: "Read This Slowly With All My Heart,",
      loveLetterBody: `${recipient}, when I picture my future—every sunrise and quiet Sunday—I only ever see you standing beside me. Scroll to the end when you are ready... 💍✨`,
      finaleMessageTitle: "Will You Spend Forever With Me? 💍",
      finaleMessageBody: "Every path I walked led me straight to you. I want to build a lifetime of laughter and love beside you.",
      finalePromise: "I promise to love you fiercely, stand beside you always, and cherish you forever. Will you be mine forever? 💍❤️",
    },
    "special-occasion": {
      occasionTitle: "Special Occasion Surprise",
      occasionBadge: "Crafted Exclusively With Love & Gratitude",
      occasionHeadlinePrefix: "Celebrating You,",
      occasionSubheadline: "A dedicated keepsake created to celebrate how extraordinary you are.",
      occasionButtonLabel: "Send Warm Wishes ✨",
      occasionCeremonyTitle: "Make A Special Celebration Wish 🌟",
      occasionCeremonySubtitle: "Light the celebration sparklers, seal your heartfelt wish, and unlock the surprise treasure!",
      occasionBannerText: "CELEBRATE♥WITH♥LOVE",
      occasionVoucherLabel: "Special Treat Vouchers 🎟️",
      occasionVowLabel: "My Heartfelt Dedication:",
      occasionFooterQuote: "You deserve every bit of joy, magic, and celebration today.",
      theme: "sunset",
      loveLetterTitle: "For Someone Truly Unforgettable,",
      loveLetterBody: `${recipient}, some moments deserve a whole world built just to make you smile. Thank you for bringing so much light into my life. ✨💛`,
      finaleMessageTitle: "Here Is To Your Brightest Chapter ✨",
      finaleMessageBody: "May every door open with grace and may you always feel how appreciated you truly are.",
      finalePromise: "No matter the season or milestone, I will always be cheering for you with all my heart. 🌟❤️",
    },
  };

  const p = presets[params.categorySlug] || presets.birthday;
  const noteSuffix = params.relationshipNote ? `\n\n${params.relationshipNote}` : "";

  return {
    occasionCategory: params.categorySlug,
    occasionTitle: p.occasionTitle,
    occasionBadge: p.occasionBadge,
    occasionHeadlinePrefix: p.occasionHeadlinePrefix,
    occasionSubheadline: p.occasionSubheadline,
    occasionButtonLabel: p.occasionButtonLabel,
    occasionCeremonyTitle: p.occasionCeremonyTitle,
    occasionCeremonySubtitle: p.occasionCeremonySubtitle,
    occasionBannerText: p.occasionBannerText,
    occasionVoucherLabel: p.occasionVoucherLabel,
    occasionVowLabel: p.occasionVowLabel,
    occasionFooterQuote: p.occasionFooterQuote,
    showCakeSection: true,
    siteLockEnabled: false,
    siteLockPassword: "",
    recipientName: recipient,
    recipientNickname: "My Favorite Soul ✨",
    senderName: sender,
    birthdayDate: occasionDate,
    relationshipStartDate: "2022-06-14",
    customizationPassword: "",
    theme: p.theme,
    viewMode: "scroll",
    loveLetterTitle: p.loveLetterTitle,
    loveLetterBody: `${p.loveLetterBody}${noteSuffix}`,
    secretWishPrompt: "Close your eyes, make a heartfelt wish, and seal it here...",
    finaleMessageTitle: p.finaleMessageTitle,
    finaleMessageBody: p.finaleMessageBody,
    finalePromise: p.finalePromise,
    polaroids: [
      {
        id: "p1",
        url: "default:cafe",
        caption: "Where our favorite memories began ☕💫",
        date: "Sweet Beginning",
        location: "Little Corner Cafe",
        noteOnBack: "The second you smiled, I felt like I had found my favorite place in the world.",
      },
      {
        id: "p2",
        url: "default:stargazing",
        caption: "Stargazing & late night talks 🌌",
        date: "Starlit Night",
        location: "Under the open sky",
        noteOnBack: "We talked for hours about everything and nothing, and I never wanted the night to end.",
      },
      {
        id: "p3",
        url: "default:roadtrip",
        caption: "Golden hour drive together 🌅",
        date: "Golden Memories",
        location: "Open road",
        noteOnBack: "Singing our favorite songs with the windows down—pure magic in one frame.",
      },
      {
        id: "p4",
        url: "default:roses",
        caption: "Always worth celebrating 🌹❤️",
        date: occasionDate,
        location: "In my heart",
        noteOnBack: "Every single moment beside you is a treasure I hold close.",
      },
    ],
    reasons: [
      { id: "r1", title: "Your Contagious Smile", message: "The effortless way your whole face lights up whenever you get excited.", icon: "Heart" },
      { id: "r2", title: "How Safe You Make Me Feel", message: "Just hearing your voice melts away all the noise in the world.", icon: "ShieldHeart" },
      { id: "r3", title: "Your Kind & Gentle Heart", message: "The warmth you show every day inspires me more than words can express.", icon: "Sparkles" },
      { id: "r4", title: "Our Inside Jokes", message: "We can exchange one look across a room and immediately burst out laughing.", icon: "Smile" },
      { id: "r5", title: "Your Warmest Hugs", message: "The kind of hugs where you squeeze a little tighter before letting go.", icon: "Flame" },
      { id: "r6", title: "The Way You Love Me", message: "Patiently, genuinely, and with all your heart. I never take it for granted.", icon: "Crown" },
    ],
    coupons: [
      { id: "c1", title: "Unlimited Free Hugs & Cuddles", description: "Redeemable anytime for endless warm hugs and cozy comfort.", icon: "Heart", redeemed: false, code: "LOVE-CUDDLE-99" },
      { id: "c2", title: "Midnight Sweet Treat Run", description: "Your choice of dessert or snack delivered with love.", icon: "IceCream", redeemed: false, code: "SWEET-TREAT-01" },
      { id: "c3", title: "Movie Night — Your Pick", description: "You choose the movie, grab the blanket, and snacks are on me.", icon: "Film", redeemed: false, code: "CINEMA-PASS-22" },
      { id: "c4", title: "1-Hour Relaxation & Massage", description: "A calm pampering session with soothing music.", icon: "Sparkles", redeemed: false, code: "VIP-RELAX-77" },
      { id: "c5", title: "Candlelight Dinner Date", description: "Our table for two is yours to schedule anytime.", icon: "Award", redeemed: false, code: "DINNER-VIP-08" },
      { id: "c6", title: "Breakfast in Bed Deluxe", description: "Warm coffee or tea and your favorite breakfast served right to you.", icon: "Coffee", redeemed: false, code: "MORNING-LOVE-10" },
    ],
    bgMusicEnabled: true,
    bgMusicAutoPlay: true,
    musicType: "synth",
    musicYoutubeUrl: "",
    musicAudioUrl: "",
    musicAudioName: "",
    bgMusicStartTime: 0,
    bgMusicEndTime: 0,
    bgMusicDuration: 0,
    bgMusicLoop: true,
    introMusicEnabled: true,
    introMusicType: "happy_birthday_chime",
    introMusicStartTime: 0,
    introMusicEndTime: 6,
    introMusicDuration: 6,
    introMusicAutoPlayDelay: 0,
    introMusicAutoMute: true,
    introMusicAudioUrl: "",
    introMusicAudioName: "",
    introMusicYoutubeUrl: "",
    celebrationVideoType: "default",
    celebrationVideoUrl: "",
    celebrationVideoName: "",
    celebrationVideoAutoplay: true,
    celebrationVideoDuration: 15,
    surpriseBoxMediaType: "image",
    surpriseBoxMediaUrl: "default:roses",
    surpriseBoxMediaName: "Romantic Keepsake",
    surpriseBoxMediaCaption: `You are the greatest treasure in my life, ${recipient}. ❤️✨`,
    surpriseBoxYoutubeUrl: "",
    surpriseBoxAutoplayVideo: true,
    sealedWish: "",
    sealedWishDate: "",
    sealedWishesHistory: [],
    mediaLibrary: [],
  };
}

// =========================================================================
// PERSISTENT DATABASE STORE (data/db/store.json)
// =========================================================================

interface StoreData {
  adminPasscodeHash: string | null;
  admins: Array<{ uid: string; email: string; name: string; role: "super_admin"; createdAt: string }>;
  users: Array<{
    uid: string;
    email: string;
    fullName: string;
    mobile?: string;
    role: "customer" | "super_admin";
    status: "pending" | "active" | "suspended" | "deactivated";
    passwordHash?: string;
    createdAt: string;
    updatedAt: string;
  }>;
  categories: any[];
  packages: any[];
  orders: any[];
  payments: any[];
  surpriseProjects: any[];
  platformSettings: any;
  activityLogs: any[];
  setupTokens: Record<string, { uid: string; orderCode?: string; expiresAt: number }>;
  mediaOwners: Record<string, string>; // filename -> ownerUid
}

function createInitialSeedStore(): StoreData {
  const now = new Date().toISOString();
  return {
    adminPasscodeHash: null,
    admins: [
      {
        uid: "admin_technochilde",
        email: ADMIN_OWNER_EMAIL,
        name: "Platform Owner",
        role: "super_admin",
        createdAt: now,
      },
    ],
    users: [],
    categories: [
      {
        id: "cat_birthday",
        slug: "birthday",
        name: "Birthday Surprise",
        tagline: "Candles, secret wishes, polaroids & singing celebration",
        description: "Wax seal envelope intro, interactive blowable 4-flavor cake, 6-second intro music transition, memory clothesline, love jar, coupons & gift box reveal.",
        icon: "Cake",
        basePrice: 499,
        defaultTheme: "rose",
        isActive: true,
        sortOrder: 1,
        features: ["Interactive Blowable Cake", "6s Intro + Background Song", "Polaroid Flip Gallery", "Secret Wish Vault"],
        updatedAt: now,
      },
      {
        id: "cat_valentine",
        slug: "valentine",
        name: "Valentine's Day Surprise",
        tagline: "Candlelit romance, love coupons & heartfelt keepsakes",
        description: "Deep romantic themes, floating rose petals, interactive couple touch aura, love jar reasons & redeemable date coupons.",
        icon: "Heart",
        basePrice: 599,
        defaultTheme: "sensual-passion",
        isActive: true,
        sortOrder: 2,
        features: ["14 Romantic Themes", "Redeemable Date Coupons", "Custom Audio & Video", "Private Share Link"],
        updatedAt: now,
      },
      {
        id: "cat_marriage_anniv",
        slug: "marriage-anniversary",
        name: "Marriage Anniversary Surprise",
        tagline: "Honor your vows, milestones & cherished years together",
        description: "Celebrate your wedding anniversary with live time-together counter, vows letter, photo timeline & surprise video box.",
        icon: "Gem",
        basePrice: 699,
        defaultTheme: "couple-love",
        isActive: true,
        sortOrder: 3,
        features: ["Live Milestone Counter", "Vows Parchment Letter", "Memory Timeline", "Celebration Video Modal"],
        updatedAt: now,
      },
      {
        id: "cat_love_anniv",
        slug: "love-anniversary",
        name: "Love Anniversary",
        tagline: "Every month & year of your love story in one magic link",
        description: "Tailored for dating anniversaries with custom couple songs, secret scratch-off notes & interactive couple vouchers.",
        icon: "Sparkles",
        basePrice: 549,
        defaultTheme: "crimson",
        isActive: true,
        sortOrder: 4,
        features: ["Live Relationship Timer", "Scratch-off Secret Note", "Custom Song Upload", "Mobile & Desktop Ready"],
        updatedAt: now,
      },
      {
        id: "cat_proposal",
        slug: "proposal",
        name: "Proposal Surprise",
        tagline: "Lead up to your unforgettable 'Will You Be Mine?' moment",
        description: "Build suspense chapter by chapter—from heartfelt confession letter and shared memories to the final ring/video gift reveal.",
        icon: "Crown",
        basePrice: 799,
        defaultTheme: "celestial-stardust",
        isActive: true,
        sortOrder: 5,
        features: ["Stardust Proposal Theme", "Storybook Journey Flow", "Grand Gift Box Finale", "Optional Lock Screen"],
        updatedAt: now,
      },
      {
        id: "cat_special",
        slug: "special-occasion",
        name: "Other Special Occasions",
        tagline: "Graduations, apologies, long-distance love & milestones",
        description: "Fully flexible digital keepsake for any heartfelt occasion with customizable headlines, banners, photos, audio & video.",
        icon: "Gift",
        basePrice: 499,
        defaultTheme: "sunset",
        isActive: true,
        sortOrder: 6,
        features: ["Fully Custom Headlines", "Media Folder Vault", "Instant Link Sharing", "Zero Recipient Login"],
        updatedAt: now,
      },
    ],
    packages: [
      {
        id: "pkg_silver",
        name: "Sweet Keepsake",
        description: "Everything you need for a memorable personalized surprise link.",
        price: 499,
        maxPhotos: 8,
        maxVideos: 1,
        customAudio: true,
        validityDays: 180,
        isActive: true,
        isPopular: false,
        features: [
          "1 Custom Surprise Project & Unique URL",
          "Up to 8 Memory Polaroids",
          "Custom Intro & Background Music",
          "All 14 Themes & Interactive Animations",
          "6 Months Active Cloud Hosting",
        ],
        updatedAt: now,
      },
      {
        id: "pkg_gold",
        name: "Romantic Signature",
        description: "Our most loved package with celebration video & unlimited love notes.",
        price: 799,
        maxPhotos: 20,
        maxVideos: 3,
        customAudio: true,
        validityDays: 365,
        isActive: true,
        isPopular: true,
        features: [
          "1 Custom Surprise Project & Regeneratable URL",
          "Up to 20 Memory Polaroids",
          "Celebration Video + Gift Box Video",
          "Media Folder Vault (MP3, MP4, Photos)",
          "1 Year Active Cloud Hosting + Priority Support",
        ],
        updatedAt: now,
      },
      {
        id: "pkg_royal",
        name: "Forever Royal Edition",
        description: "Maximum media capacity and lifetime keepsake hosting.",
        price: 1299,
        maxPhotos: 50,
        maxVideos: 10,
        customAudio: true,
        validityDays: 3650,
        isActive: true,
        isPopular: false,
        features: [
          "Extended Multi-Media Vault Capacity",
          "Up to 50 Memory Polaroids",
          "Multiple HD Videos & Custom Audio Clips",
          "Optional Partner Passcode Lock",
          "Lifetime Cloud Keepsake Preservation",
        ],
        updatedAt: now,
      },
    ],
    orders: [],
    payments: [],
    surpriseProjects: [],
    platformSettings: {
      brandName: "LoveWish",
      tagline: "Personalized Digital Surprises Crafted With Love",
      upiId: "lovewish.pay@upi",
      upiQrUrl: "",
      upiMerchantName: "LoveWish Surprises",
      paymentInstructions:
        "1. Open Google Pay, PhonePe, Paytm, BHIM, or any UPI app and scan the QR code or tap Pay via UPI App.\n2. Verify the account holder name and exact payable amount before confirming.\n3. Enter your 12-digit UTR / UPI Reference Number and upload your payment screenshot.\n4. Your dashboard login credentials are activated only after Super Admin manually verifies your payment.",
      supportEmail: "support@lovewish.in",
      supportPhone: "+91 98765 43210",
      whatsappNumber: "919876543210",
      heroBannerTitle: "Turn Your Favorite Memories Into A Living Love Story",
      heroBannerSubtitle:
        "Design an interactive, music-filled digital surprise for Birthdays, Valentine's Day, Anniversaries, and Proposals — delivered in one private sharing link.",
      updatedAt: now,
    },
    activityLogs: [],
    setupTokens: {},
    mediaOwners: {},
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", true);
  app.use(express.json({ limit: "55mb" }));
  app.use(express.urlencoded({ extended: true, limit: "55mb" }));

  const DATA_DIR = path.join(process.cwd(), "data");
  const DB_DIR = path.join(DATA_DIR, "db");
  const STORE_FILE = path.join(DB_DIR, "store.json");
  const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const HMAC_SECRET = getOrCreateHmacSecret(DB_DIR);

  let store: StoreData;
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf-8"));
      const defaults = createInitialSeedStore();
      store = {
        ...defaults,
        ...parsed,
        platformSettings: { ...defaults.platformSettings, ...(parsed.platformSettings || {}) },
        setupTokens: parsed.setupTokens || {},
        mediaOwners: parsed.mediaOwners || {},
      };
    } catch {
      store = createInitialSeedStore();
    }
  } else {
    store = createInitialSeedStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf-8");
  }

  function persistStore() {
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf-8");
    fs.renameSync(tmp, STORE_FILE);
  }

  function logActivity(params: {
    actorUid: string;
    actorEmail?: string;
    actorRole: string;
    action: string;
    targetType?: string;
    targetId?: string;
    details?: string;
  }) {
    store.activityLogs.unshift({
      id: `log_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      details: params.details,
      createdAt: new Date().toISOString(),
    });
    if (store.activityLogs.length > 500) {
      store.activityLogs = store.activityLogs.slice(0, 500);
    }
  }

  function extractBearerToken(req: express.Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    return authHeader.slice(7).trim();
  }

  function authenticateRequest(req: express.Request): TokenPayload | null {
    const token = extractBearerToken(req);
    if (!token) return null;
    return verifySessionToken(token, HMAC_SECRET);
  }

  const requireCustomerOrAdmin: express.RequestHandler = (req, res, next) => {
    const payload = authenticateRequest(req);
    if (!payload) {
      return res.status(401).json({ success: false, error: "Authentication required" });
    }
    if (payload.role === "customer") {
      const user = store.users.find((u) => u.uid === payload.uid);
      if (!user) return res.status(401).json({ success: false, error: "Account not found" });
      if (user.status !== "active") {
        return res.status(403).json({
          success: false,
          error:
            user.status === "pending"
              ? "Your account is awaiting Super Admin payment verification."
              : `Your account is currently ${user.status}. Please contact support.`,
        });
      }
    }
    (req as any).authUser = payload;
    next();
  };

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    const payload = authenticateRequest(req);
    if (!payload || payload.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "Super Admin access required" });
    }
    (req as any).authUser = payload;
    next();
  };

  // =========================================================================
  // HEALTH
  // =========================================================================
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "LoveWish SaaS", timestamp: new Date().toISOString() });
  });

  // =========================================================================
  // MEDIA UPLOAD & STREAMING (Auth/Order gated writes, public read streaming)
  // =========================================================================
  const ALLOWED_MIME_EXT: Record<string, { ext: string; type: "audio" | "video" | "image" }> = {
    "audio/mpeg": { ext: ".mp3", type: "audio" },
    "audio/mp3": { ext: ".mp3", type: "audio" },
    "audio/wav": { ext: ".wav", type: "audio" },
    "audio/ogg": { ext: ".ogg", type: "audio" },
    "audio/mp4": { ext: ".m4a", type: "audio" },
    "audio/x-m4a": { ext: ".m4a", type: "audio" },
    "audio/aac": { ext: ".aac", type: "audio" },
    "video/mp4": { ext: ".mp4", type: "video" },
    "video/webm": { ext: ".webm", type: "video" },
    "video/quicktime": { ext: ".mov", type: "video" },
    "image/jpeg": { ext: ".jpg", type: "image" },
    "image/jpg": { ext: ".jpg", type: "image" },
    "image/png": { ext: ".png", type: "image" },
    "image/webp": { ext: ".webp", type: "image" },
    "image/gif": { ext: ".gif", type: "image" },
  };

  const ALLOWED_EXT_FALLBACK: Record<string, "audio" | "video" | "image"> = {
    ".mp3": "audio",
    ".wav": "audio",
    ".ogg": "audio",
    ".m4a": "audio",
    ".aac": "audio",
    ".mp4": "video",
    ".webm": "video",
    ".mov": "video",
    ".m4v": "video",
    ".jpg": "image",
    ".jpeg": "image",
    ".png": "image",
    ".webp": "image",
    ".gif": "image",
  };

  app.post("/api/upload-media", (req, res) => {
    try {
      const { name, data, type, orderId, orderAccessToken } = req.body;
      const authPayload = authenticateRequest(req);

      // Authorize either authenticated user/admin OR valid order checkout proof upload (image only)
      let ownerUid = authPayload?.uid || "";
      let isCheckoutScreenshot = false;
      if (!authPayload) {
        if (orderId && orderAccessToken) {
          const order = store.orders.find((o) => o.id === orderId && o.orderAccessToken === orderAccessToken);
          if (!order) {
            return res.status(401).json({ success: false, error: "Invalid order upload authorization" });
          }
          ownerUid = order.customerUid;
          isCheckoutScreenshot = true;
        } else {
          return res.status(401).json({ success: false, error: "Please log in to upload media files" });
        }
      }

      if (!data || !name || typeof data !== "string" || typeof name !== "string") {
        return res.status(400).json({ success: false, error: "Missing file data or name" });
      }

      const rawExt = path.extname(name).toLowerCase();
      const mimeLower = typeof type === "string" ? type.toLowerCase().split(";")[0] : "";
      const mappedMime = ALLOWED_MIME_EXT[mimeLower];
      const extCategory = ALLOWED_EXT_FALLBACK[rawExt];

      if (!mappedMime && !extCategory) {
        return res.status(400).json({ success: false, error: "Unsupported media format. Allowed: MP3, WAV, M4A, MP4, WebM, MOV, JPG, PNG, WebP." });
      }

      const finalExt = rawExt && ALLOWED_EXT_FALLBACK[rawExt] ? rawExt : mappedMime?.ext || ".bin";
      const mediaKind = extCategory || mappedMime?.type || "image";

      if (isCheckoutScreenshot && mediaKind !== "image") {
        return res.status(400).json({ success: false, error: "Only image screenshots are accepted for payment proof." });
      }

      const base64Data = data.includes(",") ? data.split(",")[1] : data;
      const buffer = Buffer.from(base64Data, "base64");
      if (buffer.length === 0 || buffer.length > 48 * 1024 * 1024) {
        return res.status(400).json({ success: false, error: "File size must be under 45 MB" });
      }

      const rand = crypto.randomBytes(6).toString("hex");
      const safeBase = name.replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 20);
      const safeFilename = `${Date.now()}_${rand}_${safeBase}${finalExt}`;
      const filePath = path.join(UPLOADS_DIR, safeFilename);

      fs.writeFileSync(filePath, buffer);
      store.mediaOwners[safeFilename] = ownerUid;
      persistStore();

      return res.json({
        success: true,
        url: `/api/media/${safeFilename}`,
        filename: safeFilename,
        name: path.basename(name),
        type: mediaKind,
        size: buffer.length,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "Failed to save media upload" });
    }
  });

  // HTTP 206 Byte-Range streaming preserved verbatim for mobile/desktop audio & video reliability
  app.get("/api/media/:filename", (req, res) => {
    try {
      const filename = path.basename(req.params.filename);
      const filePath = path.join(UPLOADS_DIR, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).send("Media file not found");
      }

      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: Record<string, string> = {
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".ogg": "audio/ogg",
        ".m4a": "audio/mp4",
        ".aac": "audio/aac",
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
        ".m4v": "video/mp4",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".gif": "image/gif",
      };

      const contentType = mimeTypes[ext] || "application/octet-stream";

      if (range) {
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunkSize = end - start + 1;
        const fileStream = fs.createReadStream(filePath, { start, end });

        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunkSize,
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=31536000",
        });

        fileStream.pipe(res);
      } else {
        res.writeHead(200, {
          "Content-Length": fileSize,
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=31536000",
        });

        fs.createReadStream(filePath).pipe(res);
      }
    } catch {
      res.status(500).send("Error streaming media");
    }
  });

  app.get("/api/media-list", requireCustomerOrAdmin, (req, res) => {
    try {
      const authUser = (req as any).authUser as TokenPayload;
      if (!fs.existsSync(UPLOADS_DIR)) {
        return res.json({ success: true, files: [] });
      }

      const fileNames = fs.readdirSync(UPLOADS_DIR);
      const files = fileNames
        .filter((fn) => !fn.startsWith("."))
        .filter((fn) => {
          if (authUser.role === "super_admin") return true;
          return store.mediaOwners[fn] === authUser.uid;
        })
        .map((fn) => {
          const filePath = path.join(UPLOADS_DIR, fn);
          const stat = fs.statSync(filePath);
          const ext = path.extname(fn).toLowerCase();
          const type = ALLOWED_EXT_FALLBACK[ext] || "image";
          const cleanName = fn.replace(/^\d+_[a-f0-9]+_/, "").replace(/^\d+_/, "");

          return {
            id: fn,
            filename: fn,
            name: cleanName || fn,
            type,
            url: `/api/media/${fn}`,
            size: stat.size,
            uploadedAt: stat.mtime.toISOString(),
          };
        })
        .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

      return res.json({ success: true, files });
    } catch {
      return res.status(500).json({ success: false, error: "Failed to list media files" });
    }
  });

  app.delete("/api/media/:filename", requireCustomerOrAdmin, (req, res) => {
    try {
      const authUser = (req as any).authUser as TokenPayload;
      const filename = path.basename(req.params.filename);
      const owner = store.mediaOwners[filename];
      if (authUser.role !== "super_admin" && owner !== authUser.uid) {
        return res.status(403).json({ success: false, error: "Not authorized to delete this media file" });
      }
      const filePath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      delete store.mediaOwners[filename];
      persistStore();
      return res.json({ success: true, message: "File deleted successfully" });
    } catch {
      return res.status(500).json({ success: false, error: "Failed to delete file" });
    }
  });

  // =========================================================================
  // PUBLIC CATALOG, ORDERING & UPI PAYMENT ROUTES
  // =========================================================================
  app.get("/api/public/bootstrap", (_req, res) => {
    const activeCategories = store.categories
      .filter((c) => c.isActive)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const activePackages = store.packages
      .filter((p) => p.isActive)
      .sort((a, b) => a.price - b.price);

    return res.json({
      success: true,
      categories: activeCategories,
      packages: activePackages,
      settings: store.platformSettings,
    });
  });

  app.post("/api/public/orders", (req, res) => {
    const customerName = sanitizeText(req.body.customerName, 120);
    const customerMobile = sanitizeText(req.body.customerMobile, 30);
    const customerEmail = sanitizeText(req.body.customerEmail, 200).toLowerCase();
    const partnerName = sanitizeText(req.body.partnerName, 120);
    const categoryId = sanitizeText(req.body.categoryId, 128);
    const packageId = sanitizeText(req.body.packageId, 128);
    const occasionDate = sanitizeText(req.body.occasionDate, 40);
    const relationshipNote = sanitizeText(req.body.relationshipNote, 1000);

    if (!customerName || customerMobile.length < 7 || !partnerName || !categoryId || !packageId) {
      return res.status(400).json({
        success: false,
        error: "Please fill in your name, mobile number, partner name, occasion category, and package.",
      });
    }

    const category = store.categories.find((c) => c.id === categoryId && c.isActive);
    const pkg = store.packages.find((p) => p.id === packageId && p.isActive);
    if (!category || !pkg) {
      return res.status(400).json({ success: false, error: "Selected category or package is unavailable." });
    }

    // Authoritative server-calculated amount
    const authoritativeAmount = Number(pkg.price);
    const now = new Date().toISOString();

    // Find or create pending customer account (NEVER auto-activate!)
    let customer = store.users.find(
      (u) =>
        (customerEmail && u.email === customerEmail) ||
        (u.mobile && u.mobile === customerMobile)
    );

    if (!customer) {
      const uid = `cust_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      customer = {
        uid,
        email: customerEmail || `${customerMobile.replace(/[^0-9]/g, "")}@customer.lovewish.local`,
        fullName: customerName,
        mobile: customerMobile,
        role: "customer",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(customer);
    }

    const orderId = `ord_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const orderCode = `LW-${new Date().getFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const orderAccessToken = crypto.randomBytes(24).toString("hex");
    const paymentId = `pay_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const order = {
      id: orderId,
      orderCode,
      customerUid: customer.uid,
      customerName,
      customerMobile,
      customerEmail: customer.email,
      partnerName,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      packageId: pkg.id,
      packageName: pkg.name,
      occasionDate,
      relationshipNote,
      amount: authoritativeAmount,
      currency: "INR",
      status: "pending_payment",
      paymentStatus: "pending",
      orderAccessToken,
      createdAt: now,
      updatedAt: now,
    };

    const payment = {
      id: paymentId,
      orderId,
      orderCode,
      customerUid: customer.uid,
      customerName,
      customerMobile,
      amount: authoritativeAmount,
      method: "upi",
      upiId: store.platformSettings.upiId,
      utrNumber: "",
      screenshotUrl: "",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    store.payments.unshift(payment);
    logActivity({
      actorUid: customer.uid,
      actorEmail: customer.email,
      actorRole: "customer",
      action: "ORDER_CREATED",
      targetType: "order",
      targetId: orderId,
      details: `${orderCode} for ${category.name} (${pkg.name}) — ₹${authoritativeAmount}`,
    });
    persistStore();

    return res.json({
      success: true,
      order,
      payment,
      orderAccessToken,
    });
  });

  app.get("/api/public/orders/:orderId", (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 128);
    const tokenParam = sanitizeText(req.query.token, 128);
    const authUser = authenticateRequest(req);

    const order = store.orders.find((o) => o.id === orderId || o.orderCode === orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    const isOwnerOrAdmin =
      (authUser && (authUser.role === "super_admin" || authUser.uid === order.customerUid)) ||
      (tokenParam && order.orderAccessToken && timingSafeStringEqual(tokenParam, order.orderAccessToken));

    if (!isOwnerOrAdmin) {
      return res.status(403).json({ success: false, error: "Invalid order access token" });
    }

    const payment = store.payments.find((p) => p.orderId === order.id);
    const { orderAccessToken: _hidden, ...safeOrder } = order;
    return res.json({
      success: true,
      order: safeOrder,
      payment,
      settings: store.platformSettings,
    });
  });

  app.post("/api/public/orders/:orderId/payment-proof", (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 128);
    const accessToken = sanitizeText(req.body.accessToken, 128);
    const utrNumber = sanitizeText(req.body.utrNumber, 100);
    const screenshotUrl = sanitizeSafeUrl(req.body.screenshotUrl);
    const authUser = authenticateRequest(req);

    const order = store.orders.find((o) => o.id === orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    const isAuthorized =
      (authUser && (authUser.role === "super_admin" || authUser.uid === order.customerUid)) ||
      (accessToken && order.orderAccessToken && timingSafeStringEqual(accessToken, order.orderAccessToken));

    if (!isAuthorized) {
      return res.status(403).json({ success: false, error: "Not authorized to submit proof for this order" });
    }

    if (!utrNumber && !screenshotUrl) {
      return res.status(400).json({
        success: false,
        error: "Please enter a UPI transaction / UTR reference number or upload a payment screenshot.",
      });
    }

    const payment = store.payments.find((p) => p.orderId === order.id);
    if (!payment) {
      return res.status(404).json({ success: false, error: "Payment record not found" });
    }

    if (payment.status === "verified" || order.status === "approved" || order.status === "cancelled") {
      return res.status(400).json({ success: false, error: "This order cannot accept new payment proofs." });
    }

    const now = new Date().toISOString();
    payment.utrNumber = utrNumber || payment.utrNumber;
    if (screenshotUrl) payment.screenshotUrl = screenshotUrl;
    payment.status = "submitted";
    payment.updatedAt = now;

    // CRITICAL: Keep customer account pending until Super Admin verifies payment!
    order.status = "payment_submitted";
    order.paymentStatus = "submitted";
    order.updatedAt = now;

    logActivity({
      actorUid: order.customerUid,
      actorEmail: order.customerEmail,
      actorRole: "customer",
      action: "UPI_PROOF_SUBMITTED",
      targetType: "payment",
      targetId: payment.id,
      details: `UTR: ${utrNumber || "Screenshot only"} for ${order.orderCode}`,
    });
    persistStore();

    return res.json({
      success: true,
      order,
      payment,
    });
  });

  // =========================================================================
  // PUBLIC UNIQUE SURPRISE SHARING ROUTE (/s/:shareId) — ZERO PII, NO LOGIN
  // =========================================================================
  app.get("/api/public/surprises/:shareId", (req, res) => {
    const shareId = sanitizeText(req.params.shareId, 128);
    const project = store.surpriseProjects.find((p) => p.shareId === shareId || p.id === shareId);
    if (!project) {
      return res.status(404).json({ success: false, error: "Surprise link not found" });
    }

    const owner = store.users.find((u) => u.uid === project.ownerUid);
    if (!project.isActive || !project.isPublic || (owner && owner.status !== "active")) {
      return res.status(403).json({
        success: false,
        error: "This surprise link is currently deactivated or awaiting activation.",
      });
    }

    project.viewCount = (project.viewCount || 0) + 1;
    persistStore();

    // Strip customizationPassword & mediaLibrary metadata before sending to recipient
    const safeConfig = {
      ...project.config,
      customizationPassword: "",
      mediaLibrary: [],
    };

    return res.json({
      success: true,
      project: {
        id: project.id,
        shareId: project.shareId,
        categoryId: project.categoryId,
        categorySlug: project.categorySlug,
        title: project.title,
        isPublic: project.isPublic,
        isActive: project.isActive,
        viewCount: project.viewCount,
        config: safeConfig,
      },
    });
  });

  app.post("/api/public/surprises/:shareId/interact", (req, res) => {
    const shareId = sanitizeText(req.params.shareId, 128);
    const project = store.surpriseProjects.find((p) => p.shareId === shareId || p.id === shareId);
    if (!project || !project.isActive || !project.isPublic) {
      return res.status(404).json({ success: false, error: "Surprise link is inactive or not found" });
    }

    const { coupons, sealedWish, sealedWishDate } = req.body;
    if (Array.isArray(coupons)) {
      project.config.coupons = coupons.slice(0, 30);
    }
    if (typeof sealedWish === "string" && sealedWish.trim()) {
      const cleanWish = sealedWish.trim().slice(0, 500);
      const dateStr = sanitizeText(sealedWishDate, 60) || new Date().toLocaleDateString();
      project.config.sealedWish = cleanWish;
      project.config.sealedWishDate = dateStr;
      const history = Array.isArray(project.config.sealedWishesHistory)
        ? project.config.sealedWishesHistory
        : [];
      project.config.sealedWishesHistory = [{ id: `${Date.now()}`, wish: cleanWish, date: dateStr }, ...history.slice(0, 20)];
    }

    project.updatedAt = new Date().toISOString();
    persistStore();

    return res.json({
      success: true,
      config: project.config,
    });
  });

  // =========================================================================
  // AUTHENTICATION ROUTES (Customer + Verified Firebase Exchange + Setup)
  // =========================================================================
  app.post("/api/auth/login", (req, res) => {
    const identifier = sanitizeText(req.body.identifier, 200).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!identifier || !password) {
      return res.status(400).json({ success: false, error: "Email/mobile and password are required." });
    }

    const user = store.users.find(
      (u) =>
        u.email.toLowerCase() === identifier ||
        (u.mobile && u.mobile.replace(/\s+/g, "") === identifier.replace(/\s+/g, ""))
    );

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, error: "Invalid login credentials." });
    }

    if (user.status === "pending") {
      return res.status(403).json({
        success: false,
        error: "Your payment is still pending Super Admin verification. Access unlocks once approved.",
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        error: `Your account is ${user.status}. Please contact LoveWish support.`,
      });
    }

    const token = signSessionToken({ uid: user.uid, email: user.email, role: "customer" }, HMAC_SECRET);
    return res.json({
      success: true,
      token,
      user: {
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
      },
    });
  });

  app.post("/api/auth/firebase-exchange", async (req, res) => {
    const { idToken, roleHint } = req.body;
    const verified = await verifyFirebaseIdTokenWithGoogle(idToken);
    if (!verified || !verified.emailVerified) {
      return res.status(401).json({
        success: false,
        error: "Could not verify Google account credentials. Ensure email is verified.",
      });
    }

    const emailLower = verified.email.toLowerCase();
    const isBootstrappedAdmin =
      emailLower === ADMIN_OWNER_EMAIL ||
      store.admins.some((a) => a.email.toLowerCase() === emailLower);

    if (roleHint === "admin") {
      if (!isBootstrappedAdmin) {
        return res.status(403).json({
          success: false,
          error: "This Google account is not authorized as a Super Admin.",
        });
      }
      const token = signSessionToken(
        { uid: verified.uid, email: emailLower, role: "super_admin" },
        HMAC_SECRET
      );
      return res.json({
        success: true,
        token,
        user: {
          uid: verified.uid,
          email: emailLower,
          fullName: verified.displayName || "Super Admin",
          role: "super_admin",
          status: "active",
        },
      });
    }

    // Customer login via Google
    const existingCustomer = store.users.find((u) => u.email.toLowerCase() === emailLower);
    if (!existingCustomer) {
      return res.status(404).json({
        success: false,
        error: "No verified LoveWish customer order was found for this email. Place an order or log in with your credentials.",
      });
    }

    if (existingCustomer.status !== "active") {
      return res.status(403).json({
        success: false,
        error:
          existingCustomer.status === "pending"
            ? "Your order payment is awaiting Super Admin verification."
            : `Your account is ${existingCustomer.status}.`,
      });
    }

    const token = signSessionToken(
      { uid: existingCustomer.uid, email: existingCustomer.email, role: "customer" },
      HMAC_SECRET
    );
    return res.json({
      success: true,
      token,
      user: {
        uid: existingCustomer.uid,
        email: existingCustomer.email,
        fullName: existingCustomer.fullName,
        mobile: existingCustomer.mobile,
        role: "customer",
        status: existingCustomer.status,
      },
    });
  });

  app.get("/api/auth/setup-info", (req, res) => {
    const token = sanitizeText(req.query.token, 128);
    const entry = store.setupTokens[token];
    if (!entry || entry.expiresAt < Date.now()) {
      return res.status(404).json({ success: false, error: "This password setup link is invalid or has expired." });
    }
    const user = store.users.find((u) => u.uid === entry.uid);
    if (!user) {
      return res.status(404).json({ success: false, error: "Customer account not found." });
    }
    return res.json({
      success: true,
      email: user.email,
      mobile: user.mobile || "",
      fullName: user.fullName,
      orderCode: entry.orderCode || "",
    });
  });

  app.post("/api/auth/complete-setup", (req, res) => {
    const token = sanitizeText(req.body.token, 128);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: "Password must be at least 6 characters long." });
    }

    const entry = store.setupTokens[token];
    if (!entry || entry.expiresAt < Date.now()) {
      return res.status(400).json({ success: false, error: "Setup link is invalid or expired." });
    }

    const user = store.users.find((u) => u.uid === entry.uid);
    if (!user) {
      return res.status(404).json({ success: false, error: "Customer account not found." });
    }
    if (user.status !== "active") {
      return res.status(403).json({ success: false, error: "Account is not active." });
    }

    user.passwordHash = hashPassword(password);
    user.updatedAt = new Date().toISOString();
    delete store.setupTokens[token];
    persistStore();

    const sessionToken = signSessionToken({ uid: user.uid, email: user.email, role: "customer" }, HMAC_SECRET);
    return res.json({
      success: true,
      sessionToken,
      user: {
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
      },
    });
  });

  app.post("/api/auth/change-password", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: "New password must be at least 6 characters." });
    }

    const user = store.users.find((u) => u.uid === authUser.uid);
    if (!user) return res.status(404).json({ success: false, error: "Account not found." });

    if (user.passwordHash && !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(400).json({ success: false, error: "Current password is incorrect." });
    }

    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    persistStore();

    return res.json({ success: true, message: "Password updated successfully." });
  });

  app.post("/api/auth/request-reset", (req, res) => {
    const identifier = sanitizeText(req.body.identifier, 200).toLowerCase();
    const user = store.users.find(
      (u) => u.email.toLowerCase() === identifier || (u.mobile && u.mobile === identifier)
    );
    if (user) {
      logActivity({
        actorUid: user.uid,
        actorEmail: user.email,
        actorRole: "customer",
        action: "PASSWORD_RESET_REQUESTED",
        targetType: "user",
        targetId: user.uid,
        details: `Customer requested password reset for ${identifier}`,
      });
      persistStore();
    }
    return res.json({
      success: true,
      message:
        "If an active account matches that email/mobile, your reset request has been logged for Super Admin or Firebase email reset.",
    });
  });

  // =========================================================================
  // CUSTOMER DASHBOARD & PROJECT ROUTES (Strict Tenant Isolation)
  // =========================================================================
  app.get("/api/customer/dashboard", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const user = store.users.find((u) => u.uid === authUser.uid);
    if (!user) return res.status(404).json({ success: false, error: "Profile not found" });

    const orders = store.orders
      .filter((o) => o.customerUid === authUser.uid)
      .map(({ orderAccessToken: _t, ...rest }) => rest);
    const payments = store.payments
      .filter((p) => p.customerUid === authUser.uid)
      .map(({ setupToken: _s, ...rest }) => rest);
    const projects = store.surpriseProjects.filter((p) => p.ownerUid === authUser.uid);

    return res.json({
      success: true,
      user: {
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
      },
      orders,
      payments,
      projects,
    });
  });

  app.put("/api/customer/profile", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const user = store.users.find((u) => u.uid === authUser.uid);
    if (!user) return res.status(404).json({ success: false, error: "Profile not found" });

    const fullName = sanitizeText(req.body.fullName, 120);
    const mobile = sanitizeText(req.body.mobile, 30);
    if (fullName) user.fullName = fullName;
    if (mobile) user.mobile = mobile;
    user.updatedAt = new Date().toISOString();
    persistStore();

    return res.json({
      success: true,
      user: {
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
      },
    });
  });

  app.get("/api/customer/projects/:projectId", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const project = store.surpriseProjects.find((p) => p.id === req.params.projectId);
    if (!project) return res.status(404).json({ success: false, error: "Project not found" });
    if (project.ownerUid !== authUser.uid && authUser.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "Access denied to another customer's project" });
    }
    return res.json({ success: true, project });
  });

  app.put("/api/customer/projects/:projectId", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const project = store.surpriseProjects.find((p) => p.id === req.params.projectId);
    if (!project) return res.status(404).json({ success: false, error: "Project not found" });
    if (project.ownerUid !== authUser.uid && authUser.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "Access denied" });
    }
    if (!project.isActive && authUser.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "This project has been deactivated by admin." });
    }

    const { title, isPublic, config } = req.body;
    if (typeof title === "string" && title.trim()) {
      project.title = sanitizeText(title, 200);
    }
    if (typeof isPublic === "boolean") {
      project.isPublic = isPublic;
    }
    if (config && typeof config === "object") {
      project.config = {
        ...project.config,
        ...config,
      };
    }
    project.updatedAt = new Date().toISOString();
    persistStore();

    return res.json({ success: true, project });
  });

  app.post("/api/customer/projects/:projectId/regenerate-share", requireCustomerOrAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const project = store.surpriseProjects.find((p) => p.id === req.params.projectId);
    if (!project) return res.status(404).json({ success: false, error: "Project not found" });
    if (project.ownerUid !== authUser.uid && authUser.role !== "super_admin") {
      return res.status(403).json({ success: false, error: "Access denied" });
    }

    project.shareId = `lw_${crypto.randomBytes(9).toString("base64url")}`;
    project.updatedAt = new Date().toISOString();
    persistStore();
    return res.json({ success: true, project });
  });

  // =========================================================================
  // SUPER ADMIN AUTH & MANAGEMENT ROUTES (Strictly Admin Only)
  // =========================================================================
  app.get("/api/admin/bootstrap-status", (_req, res) => {
    res.json({
      success: true,
      hasClaimedPasscode: Boolean(store.adminPasscodeHash),
      hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE),
    });
  });

  app.post("/api/admin/claim", (req, res) => {
    if (store.adminPasscodeHash || process.env.ADMIN_PASSCODE) {
      return res.status(403).json({ success: false, error: "Admin passcode has already been configured." });
    }
    const email = sanitizeText(req.body.email, 200).toLowerCase();
    const passcode = typeof req.body.passcode === "string" ? req.body.passcode : "";

    if (email !== ADMIN_OWNER_EMAIL) {
      return res.status(403).json({
        success: false,
        error: `Admin setup claim requires the platform owner email (${ADMIN_OWNER_EMAIL}).`,
      });
    }
    if (passcode.length < 8) {
      return res.status(400).json({ success: false, error: "Admin passcode must be at least 8 characters." });
    }

    store.adminPasscodeHash = hashPassword(passcode);
    logActivity({
      actorUid: "admin_technochilde",
      actorEmail: email,
      actorRole: "super_admin",
      action: "ADMIN_PASSCODE_CLAIMED",
      details: "Super Admin initial passcode configured securely.",
    });
    persistStore();

    const token = signSessionToken(
      { uid: "admin_technochilde", email, role: "super_admin" },
      HMAC_SECRET
    );
    return res.json({
      success: true,
      token,
      user: {
        uid: "admin_technochilde",
        email,
        fullName: "Super Admin",
        role: "super_admin",
        status: "active",
      },
    });
  });

  app.post("/api/admin/login", (req, res) => {
    const passcode = typeof req.body.passcode === "string" ? req.body.passcode : "";
    if (!passcode) {
      return res.status(400).json({ success: false, error: "Passcode is required." });
    }

    const envPasscode = process.env.ADMIN_PASSCODE;
    let valid = false;
    if (envPasscode && timingSafeStringEqual(passcode, envPasscode)) {
      valid = true;
    } else if (store.adminPasscodeHash && verifyPassword(passcode, store.adminPasscodeHash)) {
      valid = true;
    }

    if (!valid) {
      return res.status(401).json({ success: false, error: "Invalid Super Admin passcode." });
    }

    const token = signSessionToken(
      { uid: "admin_technochilde", email: ADMIN_OWNER_EMAIL, role: "super_admin" },
      HMAC_SECRET
    );
    return res.json({
      success: true,
      token,
      user: {
        uid: "admin_technochilde",
        email: ADMIN_OWNER_EMAIL,
        fullName: "Super Admin",
        role: "super_admin",
        status: "active",
      },
    });
  });

  app.get("/api/admin/overview", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const totalRevenue = store.payments
      .filter((p) => p.status === "verified")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const kpis = {
      totalCustomers: store.users.length,
      totalOrders: store.orders.length,
      totalRevenue,
      pendingPayments: store.payments.filter((p) => p.status === "pending" || p.status === "submitted").length,
      approvedPayments: store.payments.filter((p) => p.status === "verified").length,
      rejectedPayments: store.payments.filter((p) => p.status === "rejected" || p.status === "refunded").length,
      activeSurpriseLinks: store.surpriseProjects.filter((p) => p.isActive && p.isPublic).length,
    };

    const safeCustomers = store.users.map(({ passwordHash: _pw, ...rest }) => rest);
    const safeOrders = store.orders.map(({ orderAccessToken: _t, ...rest }) => rest);

    return res.json({
      success: true,
      user: {
        uid: authUser.uid,
        email: authUser.email,
        fullName: "Super Admin",
        role: "super_admin",
        status: "active",
      },
      kpis,
      customers: safeCustomers,
      orders: safeOrders,
      payments: store.payments,
      categories: store.categories.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
      packages: store.packages.sort((a, b) => a.price - b.price),
      projects: store.surpriseProjects,
      settings: store.platformSettings,
      activityLogs: store.activityLogs.slice(0, 150),
    });
  });

  app.post("/api/admin/payments/:paymentId/review", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const payment = store.payments.find((p) => p.id === req.params.paymentId);
    if (!payment) return res.status(404).json({ success: false, error: "Payment not found" });

    const order = store.orders.find((o) => o.id === payment.orderId);
    if (!order) return res.status(404).json({ success: false, error: "Linked order not found" });

    const action = req.body.action as "verify" | "reject" | "refund";
    const adminNote = sanitizeText(req.body.adminNote, 500);
    const utrNumber = sanitizeText(req.body.utrNumber, 100);
    const now = new Date().toISOString();

    if (utrNumber) payment.utrNumber = utrNumber;
    if (adminNote) payment.adminNote = adminNote;
    payment.verifiedBy = authUser.uid;
    payment.verifiedAt = now;
    payment.updatedAt = now;

    if (action === "verify") {
      payment.status = "verified";
      order.status = "approved";
      order.paymentStatus = "verified";
      order.updatedAt = now;

      const customer = store.users.find((u) => u.uid === order.customerUid);
      if (customer) {
        customer.status = "active";
        customer.updatedAt = now;
      }

      // Create SurpriseProject if none yet linked
      let project = store.surpriseProjects.find((p) => p.orderId === order.id);
      if (!project) {
        const projectId = `proj_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
        const shareId = `lw_${crypto.randomBytes(9).toString("base64url")}`;
        const initialConfig = buildInitialServerConfig({
          categorySlug: order.categorySlug,
          recipientName: order.partnerName,
          senderName: order.customerName,
          occasionDate: order.occasionDate,
          relationshipNote: order.relationshipNote,
        });

        project = {
          id: projectId,
          shareId,
          ownerUid: order.customerUid,
          orderId: order.id,
          categoryId: order.categoryId,
          categorySlug: order.categorySlug,
          title: `${order.partnerName}'s ${order.categoryName}`,
          isPublic: true,
          isActive: true,
          config: initialConfig,
          viewCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        store.surpriseProjects.unshift(project);
        order.projectId = projectId;
      }

      // Issue one-time password setup token (valid 72 hours)
      const setupToken = crypto.randomBytes(20).toString("hex");
      store.setupTokens[setupToken] = {
        uid: order.customerUid,
        orderCode: order.orderCode,
        expiresAt: Date.now() + 72 * 3600 * 1000,
      };
      const setupLink = `/setup-password?token=${setupToken}`;
      payment.setupToken = setupToken;

      logActivity({
        actorUid: authUser.uid,
        actorEmail: authUser.email,
        actorRole: "super_admin",
        action: "PAYMENT_VERIFIED",
        targetType: "payment",
        targetId: payment.id,
        details: `Verified ₹${payment.amount} for ${order.orderCode}. Activated ${order.customerName} & created project ${project.shareId}.`,
      });
      persistStore();

      return res.json({
        success: true,
        payment,
        order,
        project,
        setupLink,
      });
    } else if (action === "reject" || action === "refund") {
      payment.status = action === "refund" ? "refunded" : "rejected";
      order.status = action === "refund" ? "cancelled" : "rejected";
      order.paymentStatus = payment.status;
      order.updatedAt = now;

      logActivity({
        actorUid: authUser.uid,
        actorEmail: authUser.email,
        actorRole: "super_admin",
        action: action === "refund" ? "PAYMENT_REFUNDED" : "PAYMENT_REJECTED",
        targetType: "payment",
        targetId: payment.id,
        details: `${payment.status.toUpperCase()} for ${order.orderCode}. Note: ${adminNote || "None"}`,
      });
      persistStore();

      return res.json({
        success: true,
        payment,
        order,
      });
    }

    return res.status(400).json({ success: false, error: "Invalid review action" });
  });

  app.put("/api/admin/customers/:uid/status", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const customer = store.users.find((u) => u.uid === req.params.uid);
    if (!customer) return res.status(404).json({ success: false, error: "Customer not found" });

    const status = req.body.status;
    if (!["pending", "active", "suspended", "deactivated"].includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid status" });
    }

    customer.status = status;
    customer.updatedAt = new Date().toISOString();

    // If suspended/deactivated, disable public links automatically
    if (status === "suspended" || status === "deactivated") {
      store.surpriseProjects
        .filter((p) => p.ownerUid === customer.uid)
        .forEach((p) => {
          p.isActive = false;
        });
    } else if (status === "active") {
      store.surpriseProjects
        .filter((p) => p.ownerUid === customer.uid)
        .forEach((p) => {
          p.isActive = true;
        });
    }

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "CUSTOMER_STATUS_UPDATED",
      targetType: "user",
      targetId: customer.uid,
      details: `Set ${customer.fullName} status to ${status}`,
    });
    persistStore();

    const { passwordHash: _pw, ...safeCustomer } = customer;
    return res.json({ success: true, customer: safeCustomer });
  });

  app.post("/api/admin/customers/:uid/reset-password", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const customer = store.users.find((u) => u.uid === req.params.uid);
    if (!customer) return res.status(404).json({ success: false, error: "Customer not found" });

    const token = crypto.randomBytes(20).toString("hex");
    store.setupTokens[token] = {
      uid: customer.uid,
      expiresAt: Date.now() + 72 * 3600 * 1000,
    };

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "ADMIN_RESET_LINK_ISSUED",
      targetType: "user",
      targetId: customer.uid,
      details: `Generated password setup/reset link for ${customer.fullName}`,
    });
    persistStore();

    return res.json({ success: true, setupLink: `/setup-password?token=${token}` });
  });

  app.put("/api/admin/orders/:orderId", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const order = store.orders.find((o) => o.id === req.params.orderId);
    if (!order) return res.status(404).json({ success: false, error: "Order not found" });

    const status = req.body.status;
    if (!["pending_payment", "payment_submitted", "approved", "rejected", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid order status" });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "ORDER_STATUS_UPDATED",
      targetType: "order",
      targetId: order.id,
      details: `${order.orderCode} -> ${status}`,
    });
    persistStore();
    return res.json({ success: true, order });
  });

  app.post("/api/admin/categories", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const { id, slug, name, tagline, description, icon, basePrice, defaultTheme, isActive, sortOrder, features } = req.body;
    if (!name || !slug) return res.status(400).json({ success: false, error: "Name and slug are required" });

    const now = new Date().toISOString();
    let cat = id ? store.categories.find((c) => c.id === id) : null;
    if (cat) {
      cat.slug = sanitizeText(slug, 80);
      cat.name = sanitizeText(name, 120);
      cat.tagline = sanitizeText(tagline, 200);
      cat.description = sanitizeText(description, 1000);
      cat.icon = sanitizeText(icon, 40) || "Heart";
      cat.basePrice = Number(basePrice) || 0;
      cat.defaultTheme = sanitizeText(defaultTheme, 60) || "rose";
      cat.isActive = typeof isActive === "boolean" ? isActive : true;
      cat.sortOrder = Number(sortOrder) || 1;
      cat.features = Array.isArray(features) ? features.slice(0, 12) : cat.features;
      cat.updatedAt = now;
    } else {
      cat = {
        id: `cat_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        slug: sanitizeText(slug, 80),
        name: sanitizeText(name, 120),
        tagline: sanitizeText(tagline, 200),
        description: sanitizeText(description, 1000),
        icon: sanitizeText(icon, 40) || "Sparkles",
        basePrice: Number(basePrice) || 499,
        defaultTheme: sanitizeText(defaultTheme, 60) || "rose",
        isActive: typeof isActive === "boolean" ? isActive : true,
        sortOrder: Number(sortOrder) || store.categories.length + 1,
        features: Array.isArray(features) ? features.slice(0, 12) : [],
        updatedAt: now,
      };
      store.categories.push(cat);
    }

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "CATEGORY_SAVED",
      targetType: "category",
      targetId: cat.id,
      details: `${cat.name} (₹${cat.basePrice}, active=${cat.isActive})`,
    });
    persistStore();
    return res.json({ success: true, category: cat });
  });

  app.delete("/api/admin/categories/:id", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    store.categories = store.categories.filter((c) => c.id !== req.params.id);
    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "CATEGORY_DELETED",
      targetType: "category",
      targetId: req.params.id,
    });
    persistStore();
    return res.json({ success: true });
  });

  app.post("/api/admin/packages", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const { id, name, description, price, maxPhotos, maxVideos, customAudio, validityDays, isActive, isPopular, features } = req.body;
    if (!name || typeof price !== "number") {
      return res.status(400).json({ success: false, error: "Package name and valid numeric price are required" });
    }
    const now = new Date().toISOString();
    let pkg = id ? store.packages.find((p) => p.id === id) : null;
    if (pkg) {
      pkg.name = sanitizeText(name, 120);
      pkg.description = sanitizeText(description, 500);
      pkg.price = Number(price);
      pkg.maxPhotos = Number(maxPhotos) || 10;
      pkg.maxVideos = Number(maxVideos) || 1;
      pkg.customAudio = typeof customAudio === "boolean" ? customAudio : true;
      pkg.validityDays = Number(validityDays) || 365;
      pkg.isActive = typeof isActive === "boolean" ? isActive : true;
      pkg.isPopular = Boolean(isPopular);
      pkg.features = Array.isArray(features) ? features.slice(0, 15) : pkg.features;
      pkg.updatedAt = now;
    } else {
      pkg = {
        id: `pkg_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        name: sanitizeText(name, 120),
        description: sanitizeText(description, 500),
        price: Number(price),
        maxPhotos: Number(maxPhotos) || 10,
        maxVideos: Number(maxVideos) || 1,
        customAudio: typeof customAudio === "boolean" ? customAudio : true,
        validityDays: Number(validityDays) || 365,
        isActive: typeof isActive === "boolean" ? isActive : true,
        isPopular: Boolean(isPopular),
        features: Array.isArray(features) ? features.slice(0, 15) : [],
        updatedAt: now,
      };
      store.packages.push(pkg);
    }

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "PACKAGE_SAVED",
      targetType: "package",
      targetId: pkg.id,
      details: `${pkg.name} (₹${pkg.price})`,
    });
    persistStore();
    return res.json({ success: true, package: pkg });
  });

  app.delete("/api/admin/packages/:id", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    store.packages = store.packages.filter((p) => p.id !== req.params.id);
    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "PACKAGE_DELETED",
      targetType: "package",
      targetId: req.params.id,
    });
    persistStore();
    return res.json({ success: true });
  });

  app.put("/api/admin/settings", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const s = req.body;
    store.platformSettings = {
      ...store.platformSettings,
      brandName: sanitizeText(s.brandName, 100) || store.platformSettings.brandName,
      tagline: sanitizeText(s.tagline, 200),
      upiId: sanitizeText(s.upiId, 120) || store.platformSettings.upiId,
      upiQrUrl: typeof s.upiQrUrl === "string" ? sanitizeSafeUrl(s.upiQrUrl) : store.platformSettings.upiQrUrl,
      upiMerchantName: sanitizeText(s.upiMerchantName, 120) || store.platformSettings.upiMerchantName,
      paymentInstructions:
        typeof s.paymentInstructions === "string"
          ? sanitizeText(s.paymentInstructions, 2000)
          : store.platformSettings.paymentInstructions,
      supportEmail: sanitizeText(s.supportEmail, 150),
      supportPhone: sanitizeText(s.supportPhone, 40),
      whatsappNumber: sanitizeText(s.whatsappNumber, 40),
      heroBannerTitle: sanitizeText(s.heroBannerTitle, 200),
      heroBannerSubtitle: sanitizeText(s.heroBannerSubtitle, 400),
      updatedAt: new Date().toISOString(),
    };

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "PLATFORM_SETTINGS_UPDATED",
      targetType: "settings",
      targetId: "public",
      details: `Updated UPI (${store.platformSettings.upiId}) & website branding`,
    });
    persistStore();
    return res.json({ success: true, settings: store.platformSettings });
  });

  app.put("/api/admin/projects/:projectId", requireAdmin, (req, res) => {
    const authUser = (req as any).authUser as TokenPayload;
    const project = store.surpriseProjects.find((p) => p.id === req.params.projectId);
    if (!project) return res.status(404).json({ success: false, error: "Project not found" });

    if (typeof req.body.isActive === "boolean") project.isActive = req.body.isActive;
    if (typeof req.body.isPublic === "boolean") project.isPublic = req.body.isPublic;
    project.updatedAt = new Date().toISOString();

    logActivity({
      actorUid: authUser.uid,
      actorEmail: authUser.email,
      actorRole: "super_admin",
      action: "PROJECT_STATUS_UPDATED",
      targetType: "project",
      targetId: project.id,
      details: `Active=${project.isActive}, Public=${project.isPublic}`,
    });
    persistStore();
    return res.json({ success: true, project });
  });

  // =========================================================================
  // VITE / STATIC PRODUCTION SERVING
  // =========================================================================
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LoveWish SaaS Server running on port ${PORT}`);
  });
}

startServer();
