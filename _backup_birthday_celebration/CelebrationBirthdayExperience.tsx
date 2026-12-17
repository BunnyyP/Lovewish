import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Flame,
  Mic,
  MicOff,
  RefreshCw,
  Gift,
  Heart,
  Camera,
  Ticket,
  PartyPopper,
  Calendar,
  Share2,
  Check,
  Wand2,
  ArrowRight,
  RotateCcw,
  Film,
  Maximize2,
  X,
} from 'lucide-react';
import { LoveCoupon, SurpriseConfig } from '../../types';
import { sound } from '../../utils/audio';
import { fireFireworks, fireHeartConfetti } from '../../utils/confetti';
import { DEFAULT_MEDIA_ASSETS, resolveAssetUrl } from '../../utils/defaultAssets';
import { dataUrlToBlobUrl, getGoogleDriveEmbedUrl, isGoogleDriveUrl } from '../../utils/media';
import { AudioController } from '../AudioController';
import { PhotoBoothMode } from '../PhotoBoothMode';
import { VinylVoiceNotePlayer } from '../VoiceNoteStudio';
import { CelebrationVideoModal } from '../CelebrationVideoModal';
import { generateProjectShareUrl, generateShareUrl } from '../../utils/storage';

interface CelebrationBirthdayExperienceProps {
  config: SurpriseConfig;
  readOnlyRecipient?: boolean;
  shareId?: string;
  onUpdateCoupons?: (coupons: LoveCoupon[]) => void;
  onSaveWish?: (wish: string) => void;
  onSavePhotoBoothStrip?: (strip: { id: string; url: string; caption: string; createdAt: string }) => void;
  onOpenCustomizer?: () => void;
  previewSkipIntro?: boolean;
}

const CAKE_FLAVORS = [
  {
    id: 'strawberry-cream',
    label: 'Strawberry Cream',
    frosting: 'from-pink-200 via-rose-100 to-pink-200',
    drip: '#F43F5E',
    accent: '#EC4899',
  },
  {
    id: 'confetti-vanilla',
    label: 'Vanilla Confetti',
    frosting: 'from-amber-50 via-yellow-50 to-orange-100',
    drip: '#F59E0B',
    accent: '#8B5CF6',
  },
  {
    id: 'chocolate-fudge',
    label: 'Chocolate Fudge',
    frosting: 'from-amber-900 via-stone-800 to-amber-950',
    drip: '#78350F',
    accent: '#F59E0B',
  },
  {
    id: 'blueberry-pastel',
    label: 'Lavender Berry',
    frosting: 'from-violet-200 via-purple-100 to-sky-100',
    drip: '#8B5CF6',
    accent: '#3B82F6',
  },
] as const;

const BALLOON_PALETTES = [
  'from-pink-400 to-rose-500 border-pink-300',
  'from-violet-400 to-purple-500 border-violet-300',
  'from-sky-400 to-blue-500 border-sky-300',
  'from-amber-400 to-orange-400 border-amber-300',
  'from-rose-400 to-orange-400 border-peach-300',
];

function extractYouTubeEmbed(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1` : null;
}

function getCountdownParts(targetIso?: string, birthdayDate?: string) {
  const now = Date.now();
  let target = targetIso ? Date.parse(targetIso) : NaN;
  if (!Number.isFinite(target) && birthdayDate) {
    const parsed = new Date(`${birthdayDate}T00:00:00`);
    const candidate = new Date(new Date().getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
    target = candidate > now ? candidate : new Date(new Date().getFullYear() + 1, parsed.getMonth(), parsed.getDate()).getTime();
  }
  if (!Number.isFinite(target) || target <= now) {
    return { days: 0, hours: 0, mins: 0, secs: 0, arrived: true };
  }
  const diff = Math.floor((target - now) / 1000);
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    mins: Math.floor((diff % 3600) / 60),
    secs: diff % 60,
    arrived: false,
  };
}

export function CelebrationBirthdayExperience({
  config,
  readOnlyRecipient = false,
  shareId,
  onUpdateCoupons,
  onSaveWish,
  onSavePhotoBoothStrip,
  onOpenCustomizer,
  previewSkipIntro = false,
}: CelebrationBirthdayExperienceProps) {
  const exp = config.experience || {};
  const [enteredParty, setEnteredParty] = useState(previewSkipIntro);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Cake & Candles state
  const candleTotal = Math.max(3, Math.min(9, exp.candleCount || 5));
  const [selectedFlavor, setSelectedFlavor] = useState<string>(exp.cakeFlavor || 'strawberry-cream');
  const [litCandles, setLitCandles] = useState<boolean[]>(() => Array(candleTotal).fill(true));
  const [allCandlesBlown, setAllCandlesBlown] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [cakeSliced, setCakeSliced] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  // Balloons state
  const balloonMessages = useMemo(() => {
    const list = exp.wishBalloonMessages && exp.wishBalloonMessages.length > 0
      ? exp.wishBalloonMessages
      : [
          'Endless laughter all year long',
          'Every secret dream comes true',
          'Spontaneous joy & cozy mornings',
          'Warm hugs whenever you need one',
          'Your happiest chapter starts today',
        ];
    return list;
  }, [exp.wishBalloonMessages]);
  const [poppedBalloons, setPoppedBalloons] = useState<number[]>([]);

  // Gift box, Letter wish & Photo lightbox state
  const [giftOpened, setGiftOpened] = useState(false);
  const [wishInput, setWishInput] = useState(config.sealedWish || '');
  const [wishSaved, setWishSaved] = useState(Boolean(config.sealedWish));
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showPhotoBooth, setShowPhotoBooth] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(exp.birthdayCountdownIso, config.birthdayDate)
  );

  // Mic cleanup refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    setLitCandles(Array(candleTotal).fill(true));
    setAllCandlesBlown(false);
  }, [candleTotal]);

  useEffect(() => {
    if (exp.cakeFlavor) {
      setSelectedFlavor(exp.cakeFlavor);
    }
  }, [exp.cakeFlavor]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown(getCountdownParts(exp.birthdayCountdownIso, config.birthdayDate));
    }, 1000);
    return () => clearInterval(t);
  }, [exp.birthdayCountdownIso, config.birthdayDate]);

  useEffect(() => {
    document.title = `Happy Birthday, ${config.recipientName} · The Celebration Experience`;
  }, [config.recipientName]);

  const stopMic = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    micStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    micStreamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicListening(false);
  };

  useEffect(() => () => stopMic(), []);

  useEffect(() => {
    if (litCandles.length > 0 && litCandles.every((lit) => !lit) && !allCandlesBlown) {
      setAllCandlesBlown(true);
      sound.playCelebrationPop();
      fireHeartConfetti();
      setTimeout(() => fireFireworks(), 350);
      stopMic();
    }
  }, [litCandles, allCandlesBlown]);

  const enterCelebration = (withMusic: boolean) => {
    sound.primeAudio();
    setEnteredParty(true);
    fireHeartConfetti();
    if (withMusic && config.bgMusicEnabled !== false) {
      sound.setThemeAtmosphere('lullaby');
      sound.setMusicMode(config.musicType || 'synth');
      if ((config.musicType === 'upload' || config.musicType === 'url') && config.musicAudioUrl) {
        sound.setCustomAudio(config.musicAudioUrl);
      }
      sound.startBackgroundMusic({
        startTime: config.bgMusicStartTime ?? 0,
        endTime: config.bgMusicEndTime ?? 0,
        loop: config.bgMusicLoop !== false,
      });
    }
  };

  const toggleCandle = (idx: number) => {
    setLitCandles((prev) => {
      const next = [...prev];
      if (next[idx]) sound.playBlowCandle();
      else sound.playSparkleChime();
      next[idx] = !next[idx];
      return next;
    });
  };

  const blowAllCandles = () => {
    sound.playBlowCandle();
    setLitCandles(Array(candleTotal).fill(false));
  };

  const relightCandles = () => {
    sound.playSparkleChime();
    setLitCandles(Array(candleTotal).fill(true));
    setAllCandlesBlown(false);
  };

  const toggleMicBlow = async () => {
    sound.primeAudio();
    if (micListening) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      setMicListening(true);
      const buffer = new Uint8Array(analyser.frequencyBinCount);
      const scan = () => {
        analyser.getByteFrequencyData(buffer);
        const avg = buffer.reduce((a, b) => a + b, 0) / buffer.length;
        if (avg > 44) {
          blowAllCandles();
          stopMic();
          return;
        }
        animFrameRef.current = requestAnimationFrame(scan);
      };
      scan();
    } catch {
      setMicListening(false);
    }
  };

  const popBalloon = (idx: number) => {
    if (poppedBalloons.includes(idx)) return;
    sound.playPop();
    fireHeartConfetti();
    setPoppedBalloons((prev) => [...prev, idx]);
  };

  const handleSaveWishSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!wishInput.trim()) return;
    setWishSaved(true);
    sound.playSparkleChime();
    onSaveWish?.(wishInput.trim());
  };

  const handleRedeemCoupon = (id: string) => {
    if (!onUpdateCoupons) return;
    sound.playCelebrationPop();
    fireHeartConfetti();
    const updated = (config.coupons || []).map((c) =>
      c.id === id ? { ...c, redeemed: true, redeemedDate: new Date().toLocaleDateString() } : c
    );
    onUpdateCoupons(updated);
  };

  const handleCopyShare = () => {
    const url = shareId ? generateProjectShareUrl(shareId) : generateShareUrl(config);
    navigator.clipboard.writeText(url);
    setCopiedShare(true);
    sound.playSparkleChime();
    setTimeout(() => setCopiedShare(false), 2600);
  };

  const flavorMeta = CAKE_FLAVORS.find((f) => f.id === selectedFlavor) || CAKE_FLAVORS[0];
  const photos = (config.polaroids || []).filter((p) => Boolean(p.url?.trim()));
  const ytGiftUrl = config.surpriseBoxMediaType === 'youtube' ? extractYouTubeEmbed(config.surpriseBoxYoutubeUrl || config.surpriseBoxMediaUrl) : null;
  const driveGiftUrl =
    config.surpriseBoxMediaType === 'drive' || isGoogleDriveUrl(config.surpriseBoxMediaUrl || '')
      ? getGoogleDriveEmbedUrl(config.surpriseBoxMediaUrl || '')
      : null;

  // =========================================================================
  // 1. ANIMATED BIRTHDAY INTRO STAGE
  // =========================================================================
  if (!enteredParty) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#FFFBF5] via-[#FFF0F6] to-[#F3E8FF] text-[#2B193D] flex items-center justify-center p-4 sm:p-8 font-sans-clean">
        {/* Pastel confetti bokeh circles */}
        {!prefersReducedMotion && (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-pink-300/25 blur-3xl" />
            <div className="absolute top-1/3 -right-20 w-80 h-80 rounded-full bg-violet-300/25 blur-3xl" />
            <div className="absolute bottom-0 left-1/4 w-72 h-72 rounded-full bg-amber-200/30 blur-3xl" />
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 max-w-xl w-full rounded-3xl bg-white/95 border-2 border-pink-200 shadow-2xl p-8 sm:p-11 text-center space-y-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pink-600">
            The Celebration Experience · For {config.recipientName}
          </p>

          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-pink-500 via-violet-500 to-amber-400 flex items-center justify-center shadow-lg text-white">
            <PartyPopper className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h1 className="font-fredoka text-3xl sm:text-5xl font-bold text-[#2B193D] text-balance">
              It’s {config.recipientName}’s Birthday Party!
            </h1>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-md mx-auto">
              {config.senderName} crafted a colorful pastel celebration full of glowing candles, wish balloons, confetti fireworks, and treasured memories.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => enterCelebration(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-violet-600 hover:opacity-95 text-white font-semibold text-sm shadow-lg cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Open Celebration With Music</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => enterCelebration(false)}
              className="w-full sm:w-auto px-5 py-3.5 rounded-2xl border border-pink-200 bg-pink-50/60 hover:bg-pink-100/70 text-pink-900 font-semibold text-sm cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              Enter Quietly
            </button>
          </div>

          {!readOnlyRecipient && onOpenCustomizer && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
            >
              Edit Birthday Details in Studio
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFBF5] via-[#FFF4F8] to-[#F5F0FF] text-[#2B193D] font-sans-clean pb-24">
      {/* Top Celebration Banner Nav */}
      <header className="sticky top-0 z-30 bg-[#FFFBF5]/90 backdrop-blur-md border-b border-pink-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="font-fredoka text-lg font-bold text-pink-600 whitespace-nowrap shrink-0">
            Happy Birthday, {config.recipientName}!
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-stone-700">
            <a href="#bday-cake" className="hover:text-pink-600 whitespace-nowrap">Cake</a>
            <a href="#bday-balloons" className="hover:text-pink-600 whitespace-nowrap">Wish Balloons</a>
            <a href="#bday-gift" className="hover:text-pink-600 whitespace-nowrap">Gift Box</a>
            <a href="#bday-letter" className="hover:text-pink-600 whitespace-nowrap">Letter</a>
            <a href="#bday-memories" className="hover:text-pink-600 whitespace-nowrap">Memories</a>
            <a href="#bday-wishes" className="hover:text-pink-600 whitespace-nowrap">Wishes</a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playCelebrationPop();
                fireFireworks();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Launch Fireworks
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO + ANIMATED BIRTHDAY COUNTDOWN */}
      <section className="max-w-5xl mx-auto px-4 pt-12 pb-10 text-center space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-600">
          {exp.birthdayAgeOrMilestone || 'Another Radiant Year'} · {config.birthdayDate}
        </p>

        <h1 className="font-fredoka text-4xl sm:text-6xl font-bold text-[#2B193D] leading-tight text-balance">
          {(config.occasionHeadlinePrefix || 'Happy Birthday,').replace(/,+$/, '')}{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-violet-500 to-amber-500">
            {config.recipientName}
          </span>
        </h1>

        <p className="text-base sm:text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
          {config.occasionSubheadline}
        </p>

        {/* Birthday Countdown Strip */}
        <div className="max-w-xl mx-auto rounded-2xl bg-white border border-pink-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-pink-600">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {countdown.arrived ? 'Celebration Day Is Here!' : 'Birthday Celebration Countdown'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Days', value: countdown.days },
              { label: 'Hours', value: countdown.hours },
              { label: 'Minutes', value: countdown.mins },
              { label: 'Seconds', value: countdown.secs },
            ].map((cell) => (
              <div key={cell.label} className="rounded-xl bg-gradient-to-b from-pink-50 to-violet-50 p-3 border border-pink-100">
                <div className="font-fredoka text-2xl sm:text-3xl font-bold text-[#2B193D] tabular-nums">
                  {String(cell.value).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-stone-500 font-medium">{cell.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 & 4. INTERACTIVE BIRTHDAY CAKE + CANDLE BLOWING */}
      <section id="bday-cake" className="max-w-4xl mx-auto px-4 py-10 scroll-mt-16">
        <div className="rounded-3xl bg-white border-2 border-pink-200 shadow-xl p-6 sm:p-10 text-center space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-pink-600">
              Make a Birthday Wish
            </p>
            <h2 className="font-fredoka text-3xl sm:text-4xl font-bold text-[#2B193D]">
              Light & Blow Out Your Cake Candles
            </h2>
            <p className="text-sm text-stone-600">
              Tap individual candles, press Blow All, or use your microphone to extinguish the flames.
            </p>
          </div>

          {/* Flavor Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {CAKE_FLAVORS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSelectedFlavor(f.id);
                  sound.playSparkleChime();
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  selectedFlavor === f.id
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'bg-pink-50 text-pink-900 border border-pink-200 hover:bg-pink-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Cake Visual */}
          <div className="pt-4 flex flex-col items-center">
            <div className="flex items-end justify-center gap-3 sm:gap-5 h-24 mb-[-8px] z-10">
              {litCandles.map((isLit, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleCandle(idx)}
                  aria-label={isLit ? `Blow out candle ${idx + 1}` : `Relight candle ${idx + 1}`}
                  className="flex flex-col items-center cursor-pointer group"
                >
                  <div className="h-9 flex items-center justify-center">
                    {isLit ? (
                      <div className="w-3.5 h-7 rounded-full bg-gradient-to-t from-orange-500 via-amber-400 to-yellow-200 shadow-[0_0_14px_#F59E0B]" />
                    ) : (
                      <span className="text-[11px] text-stone-400">~</span>
                    )}
                  </div>
                  <div className="w-0.5 h-2 bg-stone-800" />
                  <div className="w-3.5 h-11 rounded-t-sm bg-gradient-to-b from-pink-400 via-violet-400 to-amber-300 border border-white/60 shadow-sm" />
                </button>
              ))}
            </div>

            {/* Tier 1 */}
            <div className={`w-52 sm:w-64 h-16 rounded-t-2xl bg-gradient-to-r ${flavorMeta.frosting} border-t-4 border-white shadow-md relative flex items-center justify-center`}>
              <svg className="absolute -top-1 left-0 right-0 w-full h-5" viewBox="0 0 240 20" preserveAspectRatio="none">
                <path d="M0 0 Q15 16 30 6 Q45 18 60 6 Q75 16 90 6 Q105 18 120 6 Q135 16 150 6 Q165 18 180 6 Q195 16 210 6 Q225 16 240 0 Z" fill={flavorMeta.drip} opacity="0.85" />
              </svg>
              <span className="font-handwriting text-xl font-bold text-[#2B193D] bg-white/70 px-3 py-0.5 rounded-lg">
                {config.recipientName}
              </span>
            </div>

            {/* Tier 2 */}
            <div className={`w-64 sm:w-80 h-20 rounded-t-xl bg-gradient-to-r ${flavorMeta.frosting} border-t-2 border-white shadow-lg flex items-center justify-center`}>
              <span className="font-fredoka text-sm font-bold text-[#2B193D] bg-white/75 px-4 py-1 rounded-xl">
                {cakeSliced ? 'Sweet First Slice Served!' : 'Make A Wish & Celebrate'}
              </span>
            </div>

            {/* Pedestal */}
            <div className="w-72 sm:w-96 h-4 rounded-full bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 border border-amber-300 shadow-md" />
            <div className="w-24 h-4 bg-amber-200 rounded-b-lg border-x border-b border-amber-300" />
          </div>

          {allCandlesBlown && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-500 via-violet-500 to-amber-500 text-white font-semibold text-sm shadow-md">
              All {candleTotal} candles blown out! Every birthday wish is sealed!
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {!allCandlesBlown ? (
              <button
                type="button"
                onClick={blowAllCandles}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px]"
              >
                <Flame className="w-4 h-4" />
                <span>Blow All Candles</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={relightCandles}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Relight Candles</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setCakeSliced(true);
                sound.playCelebrationPop();
                fireHeartConfetti();
              }}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs sm:text-sm font-bold cursor-pointer min-h-[44px]"
            >
              Cut Birthday Cake
            </button>

            <button
              type="button"
              onClick={toggleMicBlow}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px] ${
                micListening
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-white text-stone-800 border-pink-200 hover:bg-pink-50'
              }`}
            >
              {micListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>{micListening ? 'Listening... Blow!' : 'Mic Blow'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVideoModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-900 text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px]"
            >
              <Film className="w-4 h-4" />
              <span>Birthday Video</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5. ANIMATED WISH BALLOONS */}
      <section id="bday-balloons" className="max-w-5xl mx-auto px-4 py-10 scroll-mt-16 text-center space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-600">
            Tap To Pop Each Wish
          </p>
          <h2 className="font-fredoka text-3xl sm:text-4xl font-bold text-[#2B193D]">
            Floating Birthday Wish Balloons
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            {poppedBalloons.length} of {balloonMessages.length} wishes popped
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {balloonMessages.map((msg, idx) => {
            const popped = poppedBalloons.includes(idx);
            const grad = BALLOON_PALETTES[idx % BALLOON_PALETTES.length];
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-pink-200 p-6 flex flex-col items-center justify-center min-h-[180px] shadow-sm"
              >
                {!popped ? (
                  <button
                    type="button"
                    onClick={() => popBalloon(idx)}
                    className="flex flex-col items-center gap-2 cursor-pointer group"
                  >
                    <div
                      className={`w-20 h-24 rounded-full bg-gradient-to-br ${grad} border-2 shadow-lg flex items-center justify-center text-white font-fredoka font-bold text-lg group-hover:scale-105 transition-transform`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="w-0.5 h-8 bg-stone-300" />
                    <span className="text-xs font-semibold text-pink-600">Tap to pop wish</span>
                  </button>
                ) : (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-2 text-center"
                  >
                    <Sparkles className="w-5 h-5 text-amber-500 mx-auto" />
                    <p className="font-handwriting text-2xl text-[#2B193D] font-bold leading-snug">
                      "{msg}"
                    </p>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. INTERACTIVE BIRTHDAY GIFT BOX */}
      <section id="bday-gift" className="max-w-4xl mx-auto px-4 py-10 scroll-mt-16 text-center space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-pink-600">
            Unwrap Your Birthday Present
          </p>
          <h2 className="font-fredoka text-3xl sm:text-4xl font-bold text-[#2B193D]">
            Interactive Gift Box Reveal
          </h2>
        </div>

        {!giftOpened ? (
          <button
            type="button"
            onClick={() => {
              setGiftOpened(true);
              sound.playCelebrationPop();
              fireHeartConfetti();
              setTimeout(() => fireFireworks(), 300);
            }}
            className="mx-auto w-72 rounded-3xl bg-gradient-to-br from-pink-500 via-rose-500 to-amber-500 p-8 text-white shadow-2xl cursor-pointer hover:scale-[1.02] transition-transform flex flex-col items-center gap-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
              <Gift className="w-9 h-9" />
            </div>
            <div className="font-fredoka text-2xl font-bold">Tap To Unwrap Gift</div>
            <span className="text-xs text-white/90">Ribboned with birthday surprises inside</span>
          </button>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl bg-white border-2 border-amber-300 shadow-xl p-6 sm:p-8 text-left space-y-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-pink-100 pb-3">
              <span className="font-fredoka text-xl font-bold text-pink-600">
                Surprise Unlocked For {config.recipientName}!
              </span>
              <button
                type="button"
                onClick={() => setGiftOpened(false)}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                Wrap Again
              </button>
            </div>

            {config.surpriseBoxMediaType === 'image' && config.surpriseBoxMediaUrl && (
              <div className="rounded-2xl overflow-hidden bg-stone-100">
                <img
                  src={resolveAssetUrl(config.surpriseBoxMediaUrl, DEFAULT_MEDIA_ASSETS.surpriseRosesImg)}
                  alt="Birthday gift surprise"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[380px] object-cover"
                />
              </div>
            )}

            {config.surpriseBoxMediaType === 'video' && config.surpriseBoxMediaUrl && !driveGiftUrl && (
              <video
                src={dataUrlToBlobUrl(config.surpriseBoxMediaUrl)}
                controls
                playsInline
                className="w-full max-h-[380px] rounded-2xl bg-black"
              />
            )}

            {ytGiftUrl && (
              <div className="aspect-video rounded-2xl overflow-hidden bg-black">
                <iframe src={ytGiftUrl} title="Birthday Gift Video" allowFullScreen className="w-full h-full border-0" />
              </div>
            )}

            {driveGiftUrl && (
              <div className="aspect-video rounded-2xl overflow-hidden bg-black">
                <iframe src={driveGiftUrl} title="Birthday Gift Drive Video" allowFullScreen className="w-full h-full border-0" />
              </div>
            )}

            <p className="font-serif-romantic text-lg text-stone-800 leading-relaxed">
              {exp.giftBoxSurpriseNote || config.surpriseBoxMediaCaption}
            </p>
          </motion.div>
        )}
      </section>

      {/* 7. PERSONALISED BIRTHDAY LETTER + SEAL WISH */}
      <section id="bday-letter" className="max-w-3xl mx-auto px-4 py-10 scroll-mt-16">
        <div className="rounded-3xl bg-white border-2 border-violet-200 shadow-lg p-6 sm:p-10 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-600">
              Personalised Birthday Letter
            </p>
            <h2 className="font-fredoka text-2xl sm:text-3xl font-bold text-[#2B193D]">
              {config.loveLetterTitle}
            </h2>
          </div>

          <p className="text-base sm:text-lg leading-[1.85] text-stone-700 whitespace-pre-line">
            {config.loveLetterBody}
          </p>

          <div className="pt-4 border-t border-pink-100 flex items-center justify-between text-sm">
            <span className="text-stone-500">With birthday hugs,</span>
            <span className="font-handwriting text-3xl font-bold text-pink-600">
              {config.senderName}
            </span>
          </div>

          {/* Interactive Secret Birthday Wish */}
          <div className="pt-4 border-t border-pink-100 space-y-2">
            <div className="text-xs font-semibold text-pink-600">
              Seal Your Birthday Wish
            </div>
            {!wishSaved ? (
              <form onSubmit={handleSaveWishSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={wishInput}
                  onChange={(e) => setWishInput(e.target.value)}
                  placeholder={config.secretWishPrompt || 'Write your birthday wish here...'}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-pink-200 bg-pink-50/40 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  Save Wish
                </button>
              </form>
            ) : (
              <div className="p-3.5 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between gap-3 text-sm text-pink-950">
                <span>
                  Wish sealed: <strong className="italic">"{wishInput}"</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setWishSaved(false)}
                  className="text-xs font-semibold underline text-pink-700 cursor-pointer"
                >
                  Edit
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. PHOTO MEMORIES GALLERY + PHOTO BOOTH */}
      {photos.length > 0 && (
        <section id="bday-memories" className="max-w-5xl mx-auto px-4 py-10 scroll-mt-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Captured Snapshots
              </p>
              <h2 className="font-fredoka text-3xl sm:text-4xl font-bold text-[#2B193D]">
                Birthday Photo Memories
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowPhotoBooth((p) => !p)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-semibold text-pink-800 cursor-pointer min-h-[44px]"
            >
              <Camera className="w-4 h-4" />
              <span>{showPhotoBooth ? 'View Memory Grid' : 'Open Birthday Photo Booth'}</span>
            </button>
          </div>

          {showPhotoBooth ? (
            <PhotoBoothMode
              config={config}
              onSavePhotoBoothStrip={onSavePhotoBoothStrip}
              readOnlyRecipient={readOnlyRecipient}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id || idx}
                  className="rounded-2xl bg-white border border-pink-200 shadow-sm p-3.5 space-y-3 group"
                >
                  <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-pink-50">
                    <img
                      src={photo.url}
                      alt={photo.caption || `Memory ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onClick={() => setLightboxIdx(idx)}
                      className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.03] transition-transform"
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      aria-label="Zoom memory"
                      className="absolute top-2.5 right-2.5 p-2 rounded-full bg-black/60 text-white cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="px-1 space-y-1">
                    {photo.caption && (
                      <p className="font-handwriting text-xl font-bold text-[#2B193D]">{photo.caption}</p>
                    )}
                    <p className="text-xs text-stone-500">
                      {[photo.date, photo.location].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 9. VOICE NOTE + BIRTHDAY WISHES & COUPONS */}
      <VinylVoiceNotePlayer
        config={config}
        onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
        readOnlyRecipient={readOnlyRecipient}
      />

      <section id="bday-wishes" className="max-w-5xl mx-auto px-4 py-10 scroll-mt-16 space-y-8">
        {config.reasons && config.reasons.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-fredoka text-3xl font-bold text-[#2B193D] text-center">
              Birthday Wishes & Reasons To Celebrate You
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {config.reasons.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white border border-violet-200 p-5 space-y-2 shadow-xs">
                  <div className="flex items-center gap-2 text-pink-600 font-fredoka font-bold text-base">
                    <Heart className="w-4 h-4 fill-pink-500" />
                    <span>{r.title}</span>
                  </div>
                  <p className="text-sm text-stone-600 leading-relaxed">{r.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {config.coupons && config.coupons.length > 0 && (
          <div className="space-y-4">
            <h3 className="font-fredoka text-2xl font-bold text-[#2B193D] text-center">
              {config.occasionVoucherLabel || 'Birthday Treat Vouchers'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {config.coupons.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white border-2 border-dashed border-amber-300 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
                      <span className="inline-flex items-center gap-1">
                        <Ticket className="w-3.5 h-3.5" />
                        {c.code}
                      </span>
                      {c.redeemed && <span className="text-emerald-700">Claimed</span>}
                    </div>
                    <h4 className="font-fredoka text-lg font-bold text-[#2B193D]">{c.title}</h4>
                    <p className="text-xs text-stone-600 leading-relaxed">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={c.redeemed}
                    onClick={() => handleRedeemCoupon(c.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[40px] ${
                      c.redeemed
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-gradient-to-r from-pink-500 to-violet-600 text-white hover:opacity-95'
                    }`}
                  >
                    {c.redeemed ? 'Voucher Claimed' : 'Claim Birthday Treat'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 10. FINAL BIRTHDAY CELEBRATION SCENE */}
      <section className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div className="rounded-3xl bg-gradient-to-br from-pink-500 via-violet-600 to-sky-500 text-white p-8 sm:p-12 shadow-2xl space-y-5">
          <p className="text-xs uppercase tracking-[0.25em] font-semibold text-amber-200">
            Finale Celebration
          </p>
          <h2 className="font-fredoka text-3xl sm:text-5xl font-bold text-balance">
            {config.finaleMessageTitle}
          </h2>
          <p className="text-sm sm:text-base text-white/90 max-w-xl mx-auto leading-relaxed">
            {config.finaleMessageBody}
          </p>
          <div className="p-4 rounded-2xl bg-white/15 border border-white/25 font-serif-romantic italic text-lg">
            "{config.finalePromise}"
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                sound.playCelebrationPop();
                fireFireworks();
              }}
              className="px-5 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 text-xs sm:text-sm font-bold cursor-pointer min-h-[44px]"
            >
              Celebrate Again
            </button>
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px]"
            >
              {copiedShare ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedShare ? 'Link Copied' : 'Share Birthday Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => setEnteredParty(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Intro</span>
            </button>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && photos[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          >
            <div onClick={(e) => e.stopPropagation()} className="max-w-3xl w-full bg-white rounded-2xl p-4 space-y-3 relative">
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close photo"
                className="absolute top-3 right-3 p-2 rounded-full bg-stone-900 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={photos[lightboxIdx].url}
                alt={photos[lightboxIdx].caption || 'Birthday Memory'}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain rounded-xl bg-stone-100"
              />
              {photos[lightboxIdx].caption && (
                <p className="font-handwriting text-2xl text-center text-[#2B193D]">
                  {photos[lightboxIdx].caption}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Owner Studio Trigger */}
      {!readOnlyRecipient && onOpenCustomizer && (
        <div className="fixed bottom-5 left-5 z-40">
          <button
            type="button"
            onClick={onOpenCustomizer}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-pink-600 to-violet-600 text-white text-xs font-semibold shadow-lg cursor-pointer min-h-[44px]"
          >
            <Wand2 className="w-4 h-4" />
            <span>Customize Celebration</span>
          </button>
        </div>
      )}

      <CelebrationVideoModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        config={config}
        onRelightCandles={relightCandles}
      />

      <AudioController config={config} />
    </div>
  );
}
