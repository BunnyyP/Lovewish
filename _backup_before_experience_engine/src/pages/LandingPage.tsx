import { useState } from 'react';
import {
  Heart,
  Sparkles,
  Check,
  ArrowRight,
  ChevronDown,
  Mail,
  Phone,
  MessageCircle,
  ShieldCheck,
  Play,
  Music,
  Camera,
  Gift,
  Lock,
} from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { CategoryIcon } from '../components/CategoryIcon';
import { usePlatform } from '../context/PlatformContext';
import { DEFAULT_MEDIA_ASSETS } from '../utils/defaultAssets';
import { navigateTo } from '../utils/router';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose Occasion & Package',
    description:
      'Pick Birthday, Valentine’s Day, Anniversary, Proposal, or Special Occasion and enter your partner’s name.',
  },
  {
    step: '02',
    title: 'Pay Securely via UPI QR',
    description:
      'Scan the verified LoveWish UPI QR code, complete payment in any UPI app, and submit your UTR reference.',
  },
  {
    step: '03',
    title: 'Account Activation After Verification',
    description:
      'Once our team verifies your UPI transaction, you receive a private setup link to access your personal dashboard.',
  },
  {
    step: '04',
    title: 'Customize & Share Private Link',
    description:
      'Personalize photos, voice/music, videos, letters, and vouchers, then send one unique URL—no login needed for your partner.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Aarav Sharma',
    city: 'Bengaluru',
    occasion: 'Birthday Surprise',
    quote:
      'I uploaded our cafe photos, set our favorite song to start right after the 6-second envelope chime, and sent the link at midnight. She replayed the celebration video four times.',
  },
  {
    name: 'Meera Nair',
    city: 'Kochi',
    occasion: 'Marriage Anniversary',
    quote:
      'Cleanest way to build a keepsake without knowing any coding. Our anniversary vows, couple coupons, and locked entry password felt genuinely private and thoughtful.',
  },
  {
    name: 'Rohan Kulkarni',
    city: 'Pune',
    occasion: 'Proposal Surprise',
    quote:
      'The Polaroid clothesline and the final gift box reveal carried our story better than a greeting card ever could. Setup took fifteen minutes after verification.',
  },
];

const FAQS = [
  {
    q: 'Does my partner need an account or app to view the surprise?',
    a: 'No. Every customized surprise generates a unique private link (for example, /s/your-code). Your partner simply opens it on any phone or computer—no registration or login required.',
  },
  {
    q: 'How long does UPI payment verification take?',
    a: 'Payments are manually verified by our team so every account stays protected against fraud. Once you submit your UTR number or screenshot, approval typically completes within a short window and unlocks your setup link immediately.',
  },
  {
    q: 'Can I upload my own music, videos, and couple photos?',
    a: 'Yes. Inside your private Customization Studio you have a dedicated Media Folder Vault for MP3 audio, MP4 celebration videos, YouTube or Google Drive links, and Polaroid photos.',
  },
  {
    q: 'Can I preview and edit my surprise after creating the sharing link?',
    a: 'Yes. You can update letters, themes, music, or photos anytime from your Customer Dashboard, preview changes privately, and even regenerate or pause your public sharing link whenever you wish.',
  },
  {
    q: 'Are birthday templates forced on anniversaries or proposals?',
    a: 'Never. Each occasion category uses dedicated headings, banner bunting text, ceremony labels, vows, and themes tailored to Birthdays, Valentine’s Day, Anniversaries, Proposals, or custom celebrations.',
  },
];

export function LandingPage() {
  const { categories, packages, settings, bootstrapLoading } = usePlatform();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const brandName = settings?.brandName || 'LoveWish';
  const heroTitle =
    settings?.heroBannerTitle || 'Craft Unforgettable Personalized Surprises for the One You Love';
  const heroSubtitle =
    settings?.heroBannerSubtitle ||
    'Design bespoke digital keepsakes with sealed love letters, interactive cakes, Polaroid memories, custom songs, and private sharing links.';

  return (
    <div className="min-h-screen bg-[#FFFDFB] text-stone-900 font-sans-clean">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-stone-200/70 bg-gradient-to-b from-[#FFF8F6] via-[#FFFDFB] to-[#FFFDFB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-rose-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Bespoke Digital Keepsakes • Built for Every Milestone</span>
            </div>

            <h1 className="font-serif-romantic text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.12] text-stone-950">
              {heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
              {heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => navigateTo('/order')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
              >
                <span>Create Your Surprise</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/demo/birthday')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-sm font-semibold transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 text-rose-700 fill-rose-700" />
                <span>Explore Live Demo</span>
              </button>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-stone-200/80 max-w-lg">
              <div>
                <div className="font-serif-romantic text-2xl font-bold text-stone-900 tabular-nums">6+</div>
                <div className="text-xs text-stone-500 mt-0.5">Occasion Templates</div>
              </div>
              <div>
                <div className="font-serif-romantic text-2xl font-bold text-stone-900 tabular-nums">14</div>
                <div className="text-xs text-stone-500 mt-0.5">Curated Themes</div>
              </div>
              <div>
                <div className="font-serif-romantic text-2xl font-bold text-stone-900 tabular-nums">100%</div>
                <div className="text-xs text-stone-500 mt-0.5">Private Share Links</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden border border-stone-200 bg-white shadow-xl">
              <img
                src={DEFAULT_MEDIA_ASSETS.heroLoveWishImg}
                alt="Romantic personalized keepsake celebration"
                className="w-full h-[360px] sm:h-[440px] object-cover"
              />
              <div className="p-5 sm:p-6 bg-white border-t border-stone-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-stone-700">
                <div className="flex items-center gap-2 font-medium">
                  <Music className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>Intro + BG Music</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Camera className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>Flip Polaroids</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Gift className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>3D Gift Reveal</span>
                </div>
                <div className="flex items-center gap-2 font-medium">
                  <Lock className="w-4 h-4 text-rose-700 shrink-0" />
                  <span>Secret Passcode</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SURPRISE CATEGORIES */}
      <section id="categories" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-700 mb-2">
              Curated Occasions
            </p>
            <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-stone-950">
              Every milestone deserves its own story
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-2">
              Choose an occasion tailored with dedicated headlines, themes, vows, and interactive memories. Preview any template live before ordering.
            </p>
          </div>
        </div>

        {bootstrapLoading && categories.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-60 rounded-2xl border border-stone-200 bg-white animate-pulse p-6" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl border border-stone-200 bg-white p-6 flex flex-col justify-between hover:border-rose-300 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center">
                      <CategoryIcon icon={cat.icon} className="w-5 h-5 text-rose-700" />
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] uppercase tracking-wider text-stone-500 font-medium">
                        Starting at
                      </div>
                      <div className="text-lg font-bold text-stone-950 tabular-nums">
                        ₹{cat.basePrice}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif-romantic text-xl font-bold text-stone-950">
                      {cat.name}
                    </h3>
                    <p className="text-xs font-medium text-rose-700 mt-0.5">{cat.tagline}</p>
                  </div>

                  <p className="text-sm text-stone-600 leading-relaxed">{cat.description}</p>

                  {cat.features && cat.features.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-stone-100 text-xs text-stone-600">
                      {cat.features.slice(0, 3).map((feat) => (
                        <li key={feat} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-5 mt-5 border-t border-stone-100 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo(`/order?category=${encodeURIComponent(cat.id)}`)}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Order Now
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo(`/demo/${encodeURIComponent(cat.slug)}`)}
                    className="py-2.5 px-3.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Preview Demo
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PRICING PACKAGES */}
      <section id="pricing" className="bg-[#FFF8F6] border-y border-stone-200/80 py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-700 mb-2">
              Transparent One-Time Pricing
            </p>
            <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-stone-950">
              Choose the keepsake edition that fits your surprise
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-2">
              Pay once via UPI. No hidden recurring charges, and every package includes your own private sharing link.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className={`rounded-2xl p-7 flex flex-col justify-between bg-white transition-all ${
                  pkg.isPopular
                    ? 'border-2 border-rose-700 shadow-lg'
                    : 'border border-stone-200 shadow-xs'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-romantic text-xl font-bold text-stone-950">
                      {pkg.name}
                    </h3>
                    {pkg.isPopular && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                        Most Chosen
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-stone-600 leading-relaxed">{pkg.description}</p>

                  <div className="pt-2 pb-4 border-b border-stone-100 flex items-baseline gap-1.5">
                    <span className="font-serif-romantic text-4xl font-bold text-stone-950 tabular-nums">
                      ₹{pkg.price}
                    </span>
                    <span className="text-xs text-stone-500">one-time • {pkg.validityDays} days hosting</span>
                  </div>

                  <ul className="space-y-2.5 text-sm text-stone-700">
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>Up to {pkg.maxPhotos} memory Polaroids</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>Up to {pkg.maxVideos} celebration / gift videos</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-rose-700 shrink-0" />
                      <span>{pkg.customAudio ? 'Custom intro + background music upload' : 'Built-in chime & melody audio'}</span>
                    </li>
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-rose-700 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo(`/order?package=${encodeURIComponent(pkg.id)}`)}
                  className={`mt-7 w-full py-3 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                    pkg.isPopular
                      ? 'bg-rose-700 hover:bg-rose-600 text-white'
                      : 'bg-stone-900 hover:bg-stone-800 text-white'
                  }`}
                >
                  Select {pkg.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-700 mb-2">
            Simple & Secure Process
          </p>
          <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-stone-950">
            From order to surprise reveal in four clear steps
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3"
            >
              <div className="font-serif-romantic text-3xl font-bold text-rose-700 tabular-nums">
                {item.step}
              </div>
              <h3 className="font-serif-romantic text-lg font-bold text-stone-950">
                {item.title}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-stone-950 text-stone-100 py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-400 mb-2">
              Real Stories
            </p>
            <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-white">
              Loved by couples across India
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-stone-800 bg-stone-900/70 p-6 flex flex-col justify-between space-y-5"
              >
                <p className="text-sm text-stone-300 leading-relaxed font-serif-romantic italic">
                  "{t.quote}"
                </p>
                <div className="pt-4 border-t border-stone-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{t.name}</div>
                    <div className="text-stone-400">{t.city}</div>
                  </div>
                  <div className="text-rose-300 font-medium">{t.occasion}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-700 mb-2">
            Frequently Asked Questions
          </p>
          <h2 className="font-serif-romantic text-3xl sm:text-4xl font-bold text-stone-950">
            Everything you might want to know
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-stone-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-stone-50 transition-colors"
                >
                  <span className="font-semibold text-sm sm:text-base text-stone-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER & SUPPORT */}
      <footer className="border-t border-stone-200 bg-[#FFF8F6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-rose-700 text-white flex items-center justify-center">
                <Heart className="w-4 h-4 fill-white" />
              </div>
              <span className="font-serif-romantic text-xl font-bold text-stone-950">
                {brandName}
              </span>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed">
              {settings?.tagline || 'Personalized Celebrations & Romantic Keepsakes.'}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-stone-900">Customer Support</div>
            <div className="flex items-center gap-2 text-stone-600">
              <Mail className="w-4 h-4 text-rose-700" />
              <span>{settings?.supportEmail || 'support@lovewish.in'}</span>
            </div>
            <div className="flex items-center gap-2 text-stone-600">
              <Phone className="w-4 h-4 text-rose-700" />
              <span className="tabular-nums">{settings?.supportPhone || '+91 98765 43210'}</span>
            </div>
            {settings?.whatsappNumber && (
              <div className="flex items-center gap-2 text-stone-600">
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span className="tabular-nums">WhatsApp Support: +{settings.whatsappNumber}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-stone-900">Platform Access</div>
            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={() => navigateTo('/order')}
                className="text-stone-600 hover:text-rose-700 cursor-pointer"
              >
                Place a New Order
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/login')}
                className="text-stone-600 hover:text-rose-700 cursor-pointer"
              >
                Customer Login
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/admin/login')}
                className="inline-flex items-center gap-1.5 text-stone-500 hover:text-stone-900 cursor-pointer text-xs pt-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Super Admin Portal</span>
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200/80 py-4 px-4 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} {brandName}. All personalized surprises remain private to their creators and recipients.
        </div>
      </footer>
    </div>
  );
}
