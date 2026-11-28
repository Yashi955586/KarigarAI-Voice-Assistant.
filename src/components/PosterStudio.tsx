import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ImagePlus, AlertCircle } from "lucide-react";
import type {
  AppView,
  MarketingKitResult,
  PosterAspect,
  PosterConfig,
  PosterTemplateId,
  ProductFormData,
  ProductImageData,
} from "../types.ts";
import { renderPosterToCanvas } from "../utils/posterRenderer.ts";
import { renderSampleCraftToImageData, SAMPLE_CRAFT_PRESETS } from "../utils/sampleCrafts.ts";

interface PosterStudioProps {
  product: ProductFormData;
  productImage: ProductImageData | null;
  onChangeImage: (img: ProductImageData) => void;
  kit: MarketingKitResult | null;
  onNavigate: (view: AppView) => void;
}

const TEMPLATES: { id: PosterTemplateId; name: string; swatch: string }[] = [
  { id: "terracotta-heritage", name: "Heritage Green Arch", swatch: "#113C2E" },
  { id: "warm-loom", name: "Warm Loom Editorial", swatch: "#FAF7F2" },
  { id: "festive-bazaar", name: "Festive Bazaar", swatch: "#C85223" },
  { id: "modern-studio", name: "Modern Charcoal D2C", swatch: "#1C201E" },
];

const ASPECTS: { id: PosterAspect; label: string }[] = [
  { id: "4:5", label: "4:5 Instagram Post" },
  { id: "1:1", label: "1:1 Square Catalog" },
  { id: "9:16", label: "9:16 WhatsApp Status" },
];

export function PosterStudio({
  product,
  productImage,
  onChangeImage,
  kit,
  onNavigate,
}: PosterStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [config, setConfig] = useState<PosterConfig>(() => ({
    template: "terracotta-heritage",
    aspect: "4:5",
    headline: kit?.posterHeadline || product.productName || "Handmade Heritage Craft",
    subheadline:
      kit?.posterSubheadline ||
      (product.material ? `Crafted with ${product.material}` : "Authentic Indian Artisan Craft"),
    priceText: product.price ? `₹${product.price}` : "₹1,250",
    originBadge: product.location ? `Handmade in ${product.location}` : "Handmade in India",
    artisanName: "Karigar Craft Studio",
    contactInfo: "WhatsApp to Order",
  }));

  const [renderError, setRenderError] = useState<string | null>(null);
  const [copiedPoster, setCopiedPoster] = useState(false);

  // Sync defaults when a new kit or product loads
  useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      headline: kit?.posterHeadline || product.productName || prev.headline,
      subheadline:
        kit?.posterSubheadline ||
        (product.material ? `Crafted with ${product.material}` : prev.subheadline),
      priceText: product.price ? `₹${product.price}` : prev.priceText,
      originBadge: product.location ? `Handmade in ${product.location}` : prev.originBadge,
    }));
  }, [kit, product.productName, product.material, product.price, product.location]);

  // Render poster whenever image or config updates
  useEffect(() => {
    if (!productImage || !canvasRef.current) return;
    let cancelled = false;
    setRenderError(null);

    renderPosterToCanvas(canvasRef.current, productImage.dataUrl, config).catch((err) => {
      if (!cancelled) {
        setRenderError(err instanceof Error ? err.message : "Failed to render poster.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [productImage, config]);

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL("image/png");
    const slug = (config.headline || "karigar-poster")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const link = document.createElement("a");
    link.download = `${slug || "poster"}-${config.aspect.replace(":", "x")}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleCopyPosterImage = async () => {
    if (!canvasRef.current) return;
    setRenderError(null);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob(resolve, "image/png")
      );
      if (!blob || !navigator.clipboard?.write) {
        throw new Error("Image clipboard copy is not supported in this browser. Use Download PNG.");
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopiedPoster(true);
      window.setTimeout(() => setCopiedPoster(false), 1800);
    } catch (err) {
      setRenderError(
        err instanceof Error
          ? err.message
          : "Could not copy image to clipboard. Please use Download PNG."
      );
    }
  };

  const handleQuickSample = async () => {
    const sample = await renderSampleCraftToImageData(SAMPLE_CRAFT_PRESETS[0]);
    onChangeImage(sample);
  };

  if (!productImage) {
    return (
      <div className="rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
        <ImagePlus className="mx-auto h-10 w-10 text-[#C85223]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#113C2E]">
          Upload a product photograph to build posters
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#565C58]">
          Your uploaded product photo is composited directly into high-resolution 1080px Instagram
          and WhatsApp Status promotional posters.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("studio")}
            className="rounded-lg bg-[#C85223] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors cursor-pointer"
          >
            Go to Marketing Studio
          </button>
          <button
            type="button"
            onClick={handleQuickSample}
            className="rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-5 py-2.5 text-sm font-semibold text-[#113C2E] hover:border-[#113C2E] transition-colors cursor-pointer"
          >
            Load Sample Craft Photo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Controls */}
      <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-7 lg:col-span-5">
        <h2 className="font-display text-2xl font-semibold text-[#113C2E]">
          Promotional Poster Studio
        </h2>
        <p className="mt-1 text-xs text-[#565C58]">
          Customize layout, ratio, pricing, and contact info for your uploaded craft photo.
        </p>

        {/* Template Picker */}
        <div className="mt-6">
          <span className="block text-sm font-semibold text-[#1C201E]">Poster Template</span>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {TEMPLATES.map((tpl) => {
              const active = config.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, template: tpl.id }))}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#C85223] bg-[#C85223]/5 text-[#113C2E]"
                      : "border-[#E5DEC9] bg-[#FAF7F2] text-[#1C201E] hover:border-[#113C2E]/40"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded border border-black/15 shrink-0"
                    style={{ backgroundColor: tpl.swatch }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{tpl.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspect Ratio */}
        <div className="mt-5">
          <span className="block text-sm font-semibold text-[#1C201E]">Format &amp; Ratio</span>
          <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-[#F2ECE1] p-1">
            {ASPECTS.map((asp) => {
              const active = config.aspect === asp.id;
              return (
                <button
                  key={asp.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, aspect: asp.id }))}
                  className={`rounded-md px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#113C2E] text-[#FAF7F2]"
                      : "text-[#565C58] hover:text-[#1C201E]"
                  }`}
                >
                  {asp.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Poster Fields */}
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="posterHeadline" className="block text-xs font-semibold text-[#1C201E]">
              Poster Headline
            </label>
            <input
              id="posterHeadline"
              type="text"
              value={config.headline}
              onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1C201E]"
            />
          </div>

          <div>
            <label htmlFor="posterSub" className="block text-xs font-semibold text-[#1C201E]">
              Craft Highlight / Subheadline
            </label>
            <input
              id="posterSub"
              type="text"
              value={config.subheadline}
              onChange={(e) => setConfig((prev) => ({ ...prev, subheadline: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1C201E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="posterPrice" className="block text-xs font-semibold text-[#1C201E]">
                Price Display
              </label>
              <input
                id="posterPrice"
                type="text"
                value={config.priceText}
                onChange={(e) => setConfig((prev) => ({ ...prev, priceText: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 font-mono text-sm text-[#1C201E] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="posterOrigin" className="block text-xs font-semibold text-[#1C201E]">
                Origin Tagline
              </label>
              <input
                id="posterOrigin"
                type="text"
                value={config.originBadge}
                onChange={(e) => setConfig((prev) => ({ ...prev, originBadge: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1C201E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="artisanName" className="block text-xs font-semibold text-[#1C201E]">
                Studio / Artisan Name
              </label>
              <input
                id="artisanName"
                type="text"
                value={config.artisanName}
                onChange={(e) => setConfig((prev) => ({ ...prev, artisanName: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1C201E]"
              />
            </div>

            <div>
              <label htmlFor="contactInfo" className="block text-xs font-semibold text-[#1C201E]">
                WhatsApp / Contact
              </label>
              <input
                id="contactInfo"
                type="text"
                value={config.contactInfo}
                onChange={(e) => setConfig((prev) => ({ ...prev, contactInfo: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1C201E]"
              />
            </div>
          </div>
        </div>

        {renderError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#C85223]/40 bg-[#C85223]/10 p-3 text-xs text-[#8F3210]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{renderError}</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C85223] px-4 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={handleCopyPosterImage}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-4 py-3 text-sm font-semibold text-[#113C2E] hover:border-[#113C2E] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedPoster ? (
              <>
                <Check className="h-4 w-4 text-[#113C2E]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Image</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Live Canvas Preview */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5DEC9] bg-[#F2ECE1] p-6 sm:p-8 lg:col-span-7">
        <div className="mb-3 flex w-full items-center justify-between text-xs font-medium text-[#565C58]">
          <span>Live 1080px Print &amp; Social Preview</span>
          <span className="font-mono tabular-nums">
            {config.aspect === "1:1"
              ? "1080 × 1080 px"
              : config.aspect === "9:16"
                ? "1080 × 1920 px"
                : "1080 × 1350 px"}
          </span>
        </div>

        <div className="flex max-h-[680px] w-full items-center justify-center overflow-hidden rounded-xl">
          <canvas
            ref={canvasRef}
            className="max-h-[660px] w-auto max-w-full rounded-lg shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}
