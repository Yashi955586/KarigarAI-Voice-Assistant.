import { useEffect, useState } from "react";
import { FolderOpen, Mic, Palette, Sparkles } from "lucide-react";
import { LandingPage } from "./components/LandingPage.tsx";
import { MarketingStudio } from "./components/MarketingStudio.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { PosterStudio } from "./components/PosterStudio.tsx";
import { SavedKitsView } from "./components/SavedKitsView.tsx";
import { VoiceAssistant } from "./components/VoiceAssistant.tsx";
import type {
  AppView,
  MarketingKitResult,
  ProductFormData,
  ProductImageData,
  SavedKitEntry,
  VoiceLanguage,
} from "./types.ts";
import {
  renderSampleCraftToImageData,
  type SampleCraftPreset,
} from "./utils/sampleCrafts.ts";

const STORAGE_KEY = "karigarai_saved_kits_v1";

const INITIAL_PRODUCT: ProductFormData = {
  productName: "",
  category: "Pottery & Ceramics",
  material: "",
  price: "",
  location: "",
  targetAudience: "",
  outputLanguage: "english",
};

const WORKSPACE_TABS: {
  id: Exclude<AppView, "landing">;
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: "studio", label: "Marketing Kit", icon: Sparkles },
  { id: "posters", label: "Poster Maker", icon: Palette },
  { id: "voice", label: "Voice Coach", icon: Mic },
  { id: "saved", label: "Saved Kits", icon: FolderOpen },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("landing");
  const [product, setProduct] = useState<ProductFormData>(INITIAL_PRODUCT);
  const [productImage, setProductImage] = useState<ProductImageData | null>(null);
  const [kit, setKit] = useState<MarketingKitResult | null>(null);
  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>("hinglish");
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  const [savedKits, setSavedKits] = useState<SavedKitEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedKitEntry[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedKits.slice(0, 15)));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [savedKits]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoadPreset = async (preset: SampleCraftPreset) => {
    setProduct({ ...preset.product });
    setVoiceLanguage(preset.product.outputLanguage);
    setKit(null);
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const img = await renderSampleCraftToImageData(preset);
      setProductImage(img);
    } catch {
      // User can upload manually if sample rendering fails
    }
  };

  const handleKitGenerated = (newKit: MarketingKitResult) => {
    setKit(newKit);
    if (productImage) {
      const entry: SavedKitEntry = {
        id: `kit-${Date.now()}`,
        createdAt: new Date().toISOString(),
        product: { ...product },
        imageDataUrl: productImage.dataUrl,
        kit: newKit,
      };
      setSavedKits((prev) => [entry, ...prev].slice(0, 15));
    }
  };

  const handleLoadSavedEntry = (entry: SavedKitEntry) => {
    const mimeMatch = entry.imageDataUrl.match(/^data:([^;]+);base64,(.*)$/);
    const mimeType = mimeMatch?.[1] || "image/png";
    const base64 = mimeMatch?.[2] || "";
    setProduct({ ...entry.product });
    setProductImage({
      dataUrl: entry.imageDataUrl,
      base64,
      mimeType,
      fileName: `${entry.product.productName}.png`,
    });
    setKit(entry.kit);
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteSavedEntry = (id: string) => {
    setSavedKits((prev) => prev.filter((item) => item.id !== id));
  };

  const isWorkspace = activeView !== "landing";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C201E]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        isVoiceActive={isVoiceActive}
      />

      {!isWorkspace ? (
        <main>
          <LandingPage onNavigate={handleNavigate} onLoadPreset={handleLoadPreset} />
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row">
            {/* Workspace Sidebar (240px on desktop) */}
            <aside className="w-full shrink-0 lg:w-60">
              <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4">
                <p className="px-2 text-xs font-semibold text-[#565C58]">
                  Artisan Workspace
                </p>

                <nav className="mt-2.5 flex flex-row gap-1.5 overflow-x-auto lg:flex-col" aria-label="Workspace tools">
                  {WORKSPACE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeView === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleNavigate(tab.id)}
                        className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#113C2E] text-[#FAF7F2]"
                            : "text-[#1C201E] hover:bg-[#FAF7F2]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 ${
                              active ? "text-[#E6C782]" : "text-[#C85223]"
                            }`}
                          />
                          <span>{tab.label}</span>
                        </span>
                        {tab.id === "saved" && savedKits.length > 0 && (
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              active ? "text-[#E6C782]" : "text-[#565C58]"
                            }`}
                          >
                            {savedKits.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Active Product Summary */}
                <div className="mt-5 hidden border-t border-[#E5DEC9] pt-4 lg:block">
                  <p className="px-2 text-xs font-semibold text-[#565C58]">Active Product</p>
                  {product.productName.trim() ? (
                    <div className="mt-2 px-2">
                      <p className="truncate text-sm font-semibold text-[#113C2E]">
                        {product.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#565C58]">
                        {product.category}
                        {product.price ? ` · ₹${product.price}` : ""}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5 px-2 text-xs text-[#565C58]">
                      Upload a photo in Marketing Kit to begin.
                    </p>
                  )}
                </div>
              </div>
            </aside>

            {/* Main Viewport */}
            <section className="min-w-0 flex-1">
              {activeView === "studio" && (
                <MarketingStudio
                  product={product}
                  onChangeProduct={setProduct}
                  productImage={productImage}
                  onChangeImage={setProductImage}
                  kit={kit}
                  onKitGenerated={handleKitGenerated}
                  onNavigate={handleNavigate}
                />
              )}

              {activeView === "posters" && (
                <PosterStudio
                  product={product}
                  productImage={productImage}
                  onChangeImage={setProductImage}
                  kit={kit}
                  onNavigate={handleNavigate}
                />
              )}

              {activeView === "voice" && (
                <VoiceAssistant
                  language={voiceLanguage}
                  onChangeLanguage={setVoiceLanguage}
                  productContext={product}
                  onVoiceActiveChange={setIsVoiceActive}
                />
              )}

              {activeView === "saved" && (
                <SavedKitsView
                  entries={savedKits}
                  onLoadEntry={handleLoadSavedEntry}
                  onDeleteEntry={handleDeleteSavedEntry}
                  onCreateNew={() => handleNavigate("studio")}
                />
              )}
            </section>
          </div>
        </main>
      )}
    </div>
  );
}
