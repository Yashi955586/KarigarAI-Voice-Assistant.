import { useState } from "react";
import { ArrowRight, Mic, Sparkles, Image as ImageIcon, Check } from "lucide-react";
import type { AppView } from "../types.ts";
import { SAMPLE_CRAFT_PRESETS, type SampleCraftPreset } from "../utils/sampleCrafts.ts";

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
  onLoadPreset: (preset: SampleCraftPreset) => void;
}

const CRAFT_CATEGORIES = [
  {
    title: "Pottery & Terracotta",
    origin: "Pokhran · Khurja · Bankura",
    summary: "Highlight clay firing, natural mineral pigments, and safe dining care.",
    presetId: "terracotta-matka",
  },
  {
    title: "Handloom & Weaving",
    origin: "Varanasi · Pochampally · Kutch",
    summary: "Describe loom hours, zari motifs, drape details, and gifting appeal.",
    presetId: "banarasi-dupatta",
  },
  {
    title: "Handmade Jewellery",
    origin: "Jaipur · Cuttack · Kolhapur",
    summary: "Showcase metal purity, enamel artistry, and wedding-ready styling.",
    presetId: "kundan-jhumka",
  },
  {
    title: "Wood, Brass & Folk Art",
    origin: "Channapatna · Moradabad · Madhubani",
    summary: "Turn workshop photos into marketplace listings and WhatsApp catalogues.",
    presetId: "terracotta-matka",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Upload your product photograph",
    detail:
      "Snap a clear daylight photo on any phone and add your craft material, origin city, price in INR, and target buyer.",
  },
  {
    num: "02",
    title: "Receive a complete marketing kit",
    detail:
      "Generate a marketplace title, short & detailed craft stories, exactly 5 searchable SEO tags, an Instagram caption, and a WhatsApp promo message.",
  },
  {
    num: "03",
    title: "Download ready-to-share posters",
    detail:
      "Composite your product photo into curated Instagram 4:5, Square 1:1, or WhatsApp Status 9:16 templates and export full-resolution PNGs.",
  },
  {
    num: "04",
    title: "Speak with your live business coach",
    detail:
      "Ask pricing, wholesale margin, packaging, or festival campaign questions naturally in English, Hindi, or Hinglish using Gemini Live.",
  },
];

export function LandingPage({ onNavigate, onLoadPreset }: LandingPageProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  const handleCategoryClick = (presetId: string) => {
    const found =
      SAMPLE_CRAFT_PRESETS.find((item) => item.id === presetId) ?? SAMPLE_CRAFT_PRESETS[0];
    onLoadPreset(found);
  };

  return (
    <div className="bg-[#FAF7F2] text-[#1C201E]">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              {/* Official KarigarAI Emblem Lockup */}
              <div className="mb-6 max-w-xs sm:max-w-sm">
                {!logoFailed ? (
                  <img
                    src="/assets/aistudio/file_00000000c3d0820bb034ae6efcc5afce_0956955b.png"
                    alt="KarigarAI — From Handmade to Market-Ready"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="h-auto w-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <div className="flex items-center gap-3 py-2">
                    <span className="font-display text-2xl font-bold text-[#113C2E]">
                      KarigarAI
                    </span>
                    <span className="text-sm text-[#565C58]">
                      From Handmade to Market-Ready
                    </span>
                  </div>
                )}
              </div>

              <h1
                className="font-display font-semibold tracking-tight text-[#113C2E] [text-wrap:balance]"
                style={{ fontSize: "clamp(2.25rem, 4vw, 3.65rem)", lineHeight: 1.08 }}
              >
                Turn handmade craft into market-ready stories
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#565C58] sm:text-lg">
                Built for Indian potters, weavers, jewellers, and handicraft makers. Upload one
                product photo to create marketplace listings, 5 SEO tags, WhatsApp &amp; Instagram
                copy, downloadable posters, and get live voice guidance in English, Hindi, or
                Hinglish.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate("studio")}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#C85223] px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open Marketing Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("voice")}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#113C2E]/25 bg-white px-5 py-3.5 text-sm font-semibold text-[#113C2E] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="h-4 w-4 text-[#C85223]" />
                  <span>Start Voice Session</span>
                </button>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E5DEC9] pt-5 text-xs font-medium text-[#565C58]">
              <span>Pottery &amp; Ceramics</span>
              <span aria-hidden="true">·</span>
              <span>Handloom Textiles</span>
              <span aria-hidden="true">·</span>
              <span>Artisan Jewellery</span>
              <span aria-hidden="true">·</span>
              <span>Hindi, Hinglish &amp; English Voice</span>
            </div>
          </div>

          {/* Right Column: Deep Artisan Green Studio Showcase */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#113C2E] p-7 text-[#FAF7F2] sm:p-9 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-[#FAF7F2]/15 pb-4 text-xs text-[#E6C782]">
                <span>Sample Kit Output</span>
                <span className="font-mono tabular-nums">₹1,250 · Pokhran, RJ</span>
              </div>

              <h2 className="mt-5 font-display text-2xl font-semibold leading-snug text-[#FAF7F2]">
                Hand-Painted Pokhran Terracotta Water Matka &amp; Kulhad Set
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#D7DFD8]">
                Wheel-thrown from natural river clay and hand-detailed with traditional white
                khadiya mineral motifs for cool, chemical-free dining.
              </p>

              <div className="mt-6 border-t border-[#FAF7F2]/15 pt-5">
                <p className="text-xs font-medium text-[#E6C782]">5 Marketplace SEO Tags</p>
                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#FAF7F2]/90">
                  <span>Terracotta water pot</span>
                  <span aria-hidden="true" className="text-[#C49A45]">·</span>
                  <span>Handmade clay kulhad</span>
                  <span aria-hidden="true" className="text-[#C49A45]">·</span>
                  <span>Rajasthani pottery decor</span>
                  <span aria-hidden="true" className="text-[#C49A45]">·</span>
                  <span>Eco friendly kitchenware</span>
                  <span aria-hidden="true" className="text-[#C49A45]">·</span>
                  <span>Indian artisan gift</span>
                </div>
              </div>

              <div className="mt-6 border-t border-[#FAF7F2]/15 pt-5">
                <p className="text-xs font-medium text-[#E6C782]">Live Voice Business Coach</p>
                <p className="mt-2 text-sm text-[#D7DFD8]">
                  &ldquo;Diwali gifting ke liye 4-kulhad combo ₹1,650 mein bundle karein aur
                  WhatsApp catalog par studio daylight photo lagayein.&rdquo;
                </p>
              </div>
            </div>

            <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#FAF7F2]/15 pt-5">
              <button
                type="button"
                onClick={() => onLoadPreset(SAMPLE_CRAFT_PRESETS[0])}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#E6C782] hover:text-white transition-colors cursor-pointer"
              >
                <span>Try this preset in Studio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-[#FAF7F2]/70">Ready in seconds</span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Craft Strip Below Hero */}
        <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#E5DEC9] pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {CRAFT_CATEGORIES.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => handleCategoryClick(cat.presetId)}
              className="group flex flex-col justify-between rounded-xl border border-[#E5DEC9] bg-white p-5 text-left hover:border-[#C85223] transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-medium text-[#C85223]">{cat.origin}</p>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1C201E] group-hover:text-[#113C2E]">
                  {cat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#565C58]">{cat.summary}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#113C2E]">
                <span>Load craft template</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Workflow Section (01 - 04) */}
      <section className="border-t border-[#E5DEC9] bg-[#F2ECE1]/60 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#C85223]">
              How KarigarAI Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#113C2E] [text-wrap:balance]">
              From workbench photograph to customer order
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="flex flex-col border-t-2 border-[#113C2E]/20 pt-5"
              >
                <span className="font-mono text-sm font-medium text-[#C85223] tabular-nums">
                  {step.num}.
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#1C201E]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#565C58]">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Capabilities Showcase */}
      <section className="border-t border-[#E5DEC9] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Poster & Copy Kit Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E5DEC9] bg-white p-7 sm:p-9">
              <div>
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#113C2E]">
                  <ImageIcon className="h-4 w-4 text-[#C85223]" />
                  <span>Marketing Kit &amp; Poster Studio</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-[#1C201E]">
                  Everything needed for Amazon Karigar, Instagram, and WhatsApp
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#565C58]">
                  Copy individual fields or export your entire product launch package as text,
                  JSON, and 1080px promotional PNG posters framed around your actual craft photo.
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-[#E5DEC9] pt-5 text-sm text-[#1C201E]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>Marketplace product title, short hook &amp; heritage story</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>Exactly 5 buyer-intent SEO keyword phrases</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>4 high-resolution poster templates (4:5, 1:1, 9:16 Status)</span>
                  </li>
                </ul>
              </div>

              <div className="mt-7 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("studio")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#113C2E] px-5 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#1A5240] transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Create Marketing Kit</span>
                </button>
              </div>
            </div>

            {/* Real-Time Gemini Live Voice Coach Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E5DEC9] bg-white p-7 sm:p-9">
              <div>
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#113C2E]">
                  <Mic className="h-4 w-4 text-[#C85223]" />
                  <span>Gemini Live Voice Assistant</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-[#1C201E]">
                  Speak naturally in English, Hindi, or Hinglish
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#565C58]">
                  Have a real-time spoken conversation about pricing margins, craft fairs, festive
                  bundling, or product photography. Interrupt anytime, mute your mic, or replay the
                  coach&rsquo;s last answer.
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-[#E5DEC9] pt-5 text-sm text-[#1C201E]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>Real-time bidirectional voice streaming via Gemini Live</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>Full mic mute, stop speaking, and audio replay controls</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#113C2E] shrink-0" />
                    <span>Aware of your active product price, material &amp; origin</span>
                  </li>
                </ul>
              </div>

              <div className="mt-7 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("voice")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C85223] px-5 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors cursor-pointer"
                >
                  <Mic className="h-4 w-4" />
                  <span>Launch Voice Coach</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5DEC9] bg-[#113C2E] py-10 text-[#FAF7F2]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-xl font-semibold">KarigarAI</p>
            <p className="mt-1 text-xs text-[#D7DFD8]">
              From Handmade to Market-Ready · Built for Indian artisans and craft collectives.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#D7DFD8]">
            <button
              type="button"
              onClick={() => onNavigate("studio")}
              className="hover:text-white cursor-pointer"
            >
              Marketing Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate("posters")}
              className="hover:text-white cursor-pointer"
            >
              Poster Maker
            </button>
            <button
              type="button"
              onClick={() => onNavigate("voice")}
              className="hover:text-white cursor-pointer"
            >
              Voice Coach
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
