import { useState, useEffect } from 'react';
import { SurpriseConfig, LoveCoupon } from '../types';
import { FloatingParticles } from './FloatingParticles';
import { SiteLockScreen } from './SiteLockScreen';
import { EnvelopeIntro } from './EnvelopeIntro';
import { ShareBar } from './ShareBar';
import { BirthdayJhalar } from './BirthdayJhalar';
import { BirthdayHero } from './BirthdayHero';
import { InteractiveCake } from './InteractiveCake';
import { MemoryPolaroids } from './MemoryPolaroids';
import { LoveJar } from './LoveJar';
import { LoveCoupons } from './LoveCoupons';
import { GiftBoxReveal } from './GiftBoxReveal';
import { AudioController } from './AudioController';
import { RomanticSensualOverlay } from './RomanticSensualOverlay';
import { Heart, Settings, Wand2, ArrowLeft } from 'lucide-react';
import { getThemeStyles } from '../utils/themeStyles';
import { hydrateSurpriseConfig } from '../utils/defaultAssets';

interface SurpriseExperienceViewerProps {
  config: SurpriseConfig;
  readOnlyRecipient?: boolean;
  shareId?: string;
  onUpdateCoupons?: (coupons: LoveCoupon[]) => void;
  onSaveWish?: (wish: string) => void;
  onOpenCustomizer?: () => void;
  onBackToStudio?: () => void;
  topBannerLabel?: string;
}

export function SurpriseExperienceViewer({
  config,
  readOnlyRecipient = false,
  shareId,
  onUpdateCoupons,
  onSaveWish,
  onOpenCustomizer,
  onBackToStudio,
  topBannerLabel,
}: SurpriseExperienceViewerProps) {
  const hydratedConfig = hydrateSurpriseConfig(config);
  const [isSiteUnlocked, setIsSiteUnlocked] = useState<boolean>(() => {
    if (!hydratedConfig.siteLockEnabled) return true;
    if (!readOnlyRecipient) return true;
    if (typeof window !== 'undefined' && shareId) {
      return sessionStorage.getItem(`lovewish_unlocked_${shareId}`) === 'true';
    }
    return false;
  });

  const [isEnvelopeOpen, setIsEnvelopeOpen] = useState(!readOnlyRecipient && Boolean(topBannerLabel));
  const [activeChapter, setActiveChapter] = useState('hero-letter');
  const themeStyles = getThemeStyles(hydratedConfig.theme);

  useEffect(() => {
    const prefix = (hydratedConfig.occasionHeadlinePrefix || 'Special Surprise').replace(/,+$/, '');
    document.title = `${prefix} ${hydratedConfig.recipientName} ✨ LoveWish`;
  }, [hydratedConfig.occasionHeadlinePrefix, hydratedConfig.recipientName]);

  useEffect(() => {
    if (hydratedConfig.siteLockEnabled === false) {
      setIsSiteUnlocked(true);
    }
  }, [hydratedConfig.siteLockEnabled]);

  const scrollToSection = (id: string) => {
    setActiveChapter(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUnlock = () => {
    setIsSiteUnlocked(true);
    if (typeof window !== 'undefined' && shareId) {
      sessionStorage.setItem(`lovewish_unlocked_${shareId}`, 'true');
    }
  };

  return (
    <div
      className={`min-h-screen relative font-sans-clean overflow-x-hidden transition-colors duration-700 ${themeStyles.canvasBg} ${
        themeStyles.isDark ? 'dark text-stone-100' : 'text-stone-850'
      }`}
    >
      {/* Ambient Floating Stardust & Hearts */}
      <FloatingParticles />

      {/* Romantic & Sensual Interactive Couple Overlay */}
      <RomanticSensualOverlay config={hydratedConfig} />

      {/* Optional owner preview / studio bar */}
      {topBannerLabel && (
        <div className="bg-stone-900 text-white px-4 py-2 text-xs flex items-center justify-between gap-3 relative z-50 border-b border-stone-800">
          <div className="flex items-center gap-2 min-w-0">
            {onBackToStudio && (
              <button
                type="button"
                onClick={onBackToStudio}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
            )}
            <span className="truncate font-medium text-stone-200">{topBannerLabel}</span>
          </div>
          {!readOnlyRecipient && onOpenCustomizer && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer shrink-0"
            >
              Open Customizer
            </button>
          )}
        </div>
      )}

      {/* Site-Wide Access Lock Screen */}
      {hydratedConfig.siteLockEnabled !== false && !isSiteUnlocked && (
        <SiteLockScreen config={hydratedConfig} onUnlock={handleUnlock} />
      )}

      {/* Sealed Wax Envelope Intro Screen */}
      {(!hydratedConfig.siteLockEnabled || isSiteUnlocked) && !isEnvelopeOpen && (
        <EnvelopeIntro
          config={hydratedConfig}
          onOpen={() => setIsEnvelopeOpen(true)}
          onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
          readOnlyRecipient={readOnlyRecipient}
        />
      )}

      {/* Sticky Header Navigation & Share Bar */}
      <ShareBar
        config={hydratedConfig}
        onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
        onSelectChapter={scrollToSection}
        activeChapter={activeChapter}
        readOnlyRecipient={readOnlyRecipient}
        shareId={shareId}
      />

      {/* Festive Occasion Greeting Jhalar & Buntings */}
      <div className="pt-2 sm:pt-4">
        <BirthdayJhalar config={hydratedConfig} />
      </div>

      {/* Main Surprise Flow */}
      <main className="relative z-10 space-y-8">
        <BirthdayHero
          config={hydratedConfig}
          onScrollToCake={() =>
            scrollToSection(hydratedConfig.showCakeSection !== false ? 'birthday-cake' : 'photo-memories')
          }
        />

        {hydratedConfig.showCakeSection !== false && (
          <InteractiveCake config={hydratedConfig} onSaveWish={onSaveWish} />
        )}

        <MemoryPolaroids
          config={hydratedConfig}
          onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
          readOnlyRecipient={readOnlyRecipient}
        />

        <LoveJar
          config={hydratedConfig}
          onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
          readOnlyRecipient={readOnlyRecipient}
        />

        <LoveCoupons
          config={hydratedConfig}
          onUpdateCoupons={onUpdateCoupons || (() => {})}
          onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
          readOnlyRecipient={readOnlyRecipient}
        />

        <GiftBoxReveal
          config={hydratedConfig}
          onOpenCustomizer={readOnlyRecipient ? undefined : onOpenCustomizer}
          readOnlyRecipient={readOnlyRecipient}
          shareId={shareId}
        />
      </main>

      {/* Romantic Footer */}
      <footer className="relative z-10 py-12 px-4 text-center border-t border-rose-200/60 dark:border-stone-800 bg-white/40 dark:bg-stone-900/40 backdrop-blur-xs mt-16">
        <div className="max-w-md mx-auto space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-rose-600 dark:text-rose-400">
            <Heart className="w-4 h-4 fill-rose-500" />
            <span className="font-handwriting text-2xl font-bold">
              Made with endless love for {hydratedConfig.recipientName}
            </span>
            <Heart className="w-4 h-4 fill-rose-500" />
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 font-serif-romantic italic">
            "{hydratedConfig.occasionFooterQuote || 'May your special day be as unforgettable and magical as you are.'}"
          </p>
          {!readOnlyRecipient && onOpenCustomizer && (
            <div className="pt-2">
              <button
                onClick={onOpenCustomizer}
                className="text-xs text-rose-700 dark:text-rose-300 hover:underline inline-flex items-center gap-1.5 font-medium cursor-pointer py-1 px-3 rounded-full hover:bg-rose-100/50 dark:hover:bg-stone-800 transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-rose-500" />
                <span>Edit / Customize Surprise</span>
              </button>
            </div>
          )}
          <div className="pt-2">
            <a
              href="/"
              className="text-[11px] text-stone-400 hover:text-rose-500 transition-colors"
            >
              Crafted on LoveWish
            </a>
          </div>
        </div>
      </footer>

      {/* Floating Quick Customize Studio Trigger (Only when owner/demo, never shown to recipient) */}
      {!readOnlyRecipient && onOpenCustomizer && (!hydratedConfig.siteLockEnabled || isSiteUnlocked) && (
        <div className="fixed bottom-5 left-5 z-40 flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={onOpenCustomizer}
            title="Open Customizer & Settings Studio"
            className="group flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 text-white font-semibold text-xs sm:text-sm shadow-[0_8px_25px_rgba(225,29,72,0.5)] hover:shadow-[0_10px_30px_rgba(225,29,72,0.8)] border border-white/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <Wand2 className="w-4 h-4 animate-spin-slow" />
            <span>Customize Surprise ⚙️</span>
          </button>
        </div>
      )}

      {/* Audio Controller (Music Box Melody, YouTube Music, or Uploaded Songs & SFX) */}
      <AudioController config={hydratedConfig} />
    </div>
  );
}
