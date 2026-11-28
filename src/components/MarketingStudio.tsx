import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  Check,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  Mic,
  Palette,
  Sparkles,
  Trash2,
  AlertCircle,
} from "lucide-react";
import type {
  AppView,
  MarketingKitResult,
  ProductFormData,
  ProductImageData,
  VoiceLanguage,
} from "../types.ts";
import {
  renderSampleCraftToImageData,
  SAMPLE_CRAFT_PRESETS,
  type SampleCraftPreset,
} from "../utils/sampleCrafts.ts";

interface MarketingStudioProps {
  product: ProductFormData;
  onChangeProduct: (updated: ProductFormData) => void;
  productImage: ProductImageData | null;
  onChangeImage: (img: ProductImageData | null) => void;
  kit: MarketingKitResult | null;
  onKitGenerated: (kit: MarketingKitResult) => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORIES = [
  "Pottery & Ceramics",
  "Handloom & Textiles",
  "Handmade Jewellery",
  "Wood & Bamboo Craft",
  "Brass & Metalware",
  "Folk Art & Paintings",
  "Jute & Leather Craft",
  "Other Handicraft",
];

async function processUploadedFile(file: File): Promise<ProductImageData> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid JPG, PNG, or WebP image file.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Image file is too large. Please upload an image under 12 MB.");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode image."));
    el.src = rawDataUrl;
  });

  const maxDim = 1400;
  let targetW = img.width;
  let targetH = img.height;
  if (targetW > maxDim || targetH > maxDim) {
    if (targetW >= targetH) {
      targetH = Math.round((targetH * maxDim) / targetW);
      targetW = maxDim;
    } else {
      targetW = Math.round((targetW * maxDim) / targetH);
      targetH = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas image processing is unavailable.");
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const outputMime = file.type === "image/png" ? "image/png" : "image/jpeg";
  const dataUrl = canvas.toDataURL(outputMime, 0.88);
  const base64 = dataUrl.split(",")[1] ?? "";

  return {
    dataUrl,
    base64,
    mimeType: outputMime,
    fileName: file.name,
  };
}

export function MarketingStudio({
  product,
  onChangeProduct,
  productImage,
  onChangeImage,
  kit,
  onKitGenerated,
  onNavigate,
}: MarketingStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const updateField = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
    onChangeProduct({ ...product, [key]: value });
    if (validationErrors[key]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleFileSelection = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const processed = await processUploadedFile(file);
      onChangeImage(processed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load image.");
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await handleFileSelection(file);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    await handleFileSelection(file);
    e.target.value = "";
  };

  const handleLoadSample = async (preset: SampleCraftPreset) => {
    setErrorMsg(null);
    setValidationErrors({});
    try {
      const imgData = await renderSampleCraftToImageData(preset);
      onChangeImage(imgData);
      onChangeProduct({ ...preset.product });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to load sample craft.");
    }
  };

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!productImage) errs.image = "Upload a product photo or load a sample craft.";
    if (!product.productName.trim()) errs.productName = "Enter the product name.";
    if (!product.material.trim()) errs.material = "Specify the material used.";
    if (!product.price.trim() || Number.isNaN(Number(product.price)) || Number(product.price) <= 0) {
      errs.price = "Enter a valid price in ₹.";
    }
    if (!product.location.trim()) errs.location = "Enter your city or craft cluster.";
    if (!product.targetAudience.trim()) errs.targetAudience = "Describe your target buyers.";
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!validateForm() || !productImage) return;

    setIsGenerating(true);
    try {
      const response = await fetch("/api/marketing-kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: productImage.base64,
          mimeType: productImage.mimeType,
          product,
        }),
      });
      const data = (await response.json()) as { kit?: MarketingKitResult; error?: string };
      if (!response.ok || !data.kit) {
        throw new Error(data.error || "Failed to generate marketing kit.");
      }
      onKitGenerated(data.kit);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not generate marketing kit.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setErrorMsg("Clipboard copy was blocked by the browser. Please select and copy manually.");
    }
  };

  const formatFullKitText = (k: MarketingKitResult): string => {
    return [
      `KARIGARAI MARKETING KIT`,
      `Product: ${product.productName} (${product.category})`,
      `Origin: ${product.location} | Price: ₹${product.price}`,
      ``,
      `1. PRODUCT TITLE`,
      k.productTitle,
      ``,
      `2. SHORT DESCRIPTION`,
      k.shortDescription,
      ``,
      `3. DETAILED DESCRIPTION`,
      k.detailedDescription,
      ``,
      `4. 5 SEO TAGS`,
      k.seoTags.join(", "),
      ``,
      `5. INSTAGRAM CAPTION`,
      k.instagramCaption,
      ``,
      `6. WHATSAPP PROMOTIONAL MESSAGE`,
      k.whatsappMessage,
      ``,
      `7. PRICING & POSITIONING NOTE`,
      k.pricingAdvice,
    ].join("\n");
  };

  const downloadFile = (content: string, ext: "txt" | "json", mime: string) => {
    const slug = (product.productName || "karigarai-kit")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || "marketing-kit"}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Column: Image Upload + Product Form */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-7"
          noValidate
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#E5DEC9] pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#113C2E]">
                Product Details
              </h2>
              <p className="mt-1 text-xs text-[#565C58]">
                Upload a craft photo and fill in product details to generate your kit.
              </p>
            </div>
          </div>

          {/* Image Upload Zone */}
          <div className="mt-5">
            <label className="block text-sm font-semibold text-[#1C201E]">
              Product Photograph
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload product photograph"
            />

            {!productImage ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
                  isDragging
                    ? "border-[#C85223] bg-[#C85223]/5"
                    : "border-[#C9BFA9] bg-[#FAF7F2] hover:border-[#113C2E]"
                }`}
              >
                <ImagePlus className="h-7 w-7 text-[#C85223]" />
                <p className="mt-2.5 text-sm font-medium text-[#1C201E]">
                  Click to upload or drag &amp; drop
                </p>
                <p className="mt-1 text-xs text-[#565C58]">
                  JPG, PNG, or WebP · Natural daylight photos work best
                </p>
              </div>
            ) : (
              <div className="mt-2 overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#FAF7F2]">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2ECE1]">
                  <img
                    src={productImage.dataUrl}
                    alt={product.productName || "Uploaded craft product"}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#E5DEC9] px-3.5 py-2.5">
                  <span className="truncate text-xs font-medium text-[#565C58]">
                    {productImage.fileName}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-[#113C2E] hover:text-[#C85223] cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeImage(null)}
                      aria-label="Remove uploaded image"
                      className="text-xs text-[#565C58] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {validationErrors.image && (
              <p className="mt-1.5 text-xs font-medium text-[#AD441B]">{validationErrors.image}</p>
            )}

            {/* Quick Sample Craft Presets */}
            <div className="mt-3">
              <p className="text-xs text-[#565C58]">Or try a sample craft:</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {SAMPLE_CRAFT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadSample(preset)}
                    className="rounded-md border border-[#E5DEC9] bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#113C2E] hover:border-[#C85223] hover:text-[#C85223] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Fields */}
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="productName" className="block text-sm font-medium text-[#1C201E]">
                Product Name
              </label>
              <input
                id="productName"
                type="text"
                value={product.productName}
                onChange={(e) => updateField("productName", e.target.value)}
                placeholder="e.g., Hand-Painted Terracotta Kulhad Set"
                className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C201E] placeholder:text-[#565C58]/60"
              />
              {validationErrors.productName && (
                <p className="mt-1 text-xs text-[#AD441B]">{validationErrors.productName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-[#1C201E]">
                  Craft Category
                </label>
                <select
                  id="category"
                  value={product.category}
                  onChange={(e) => updateField("category", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#1C201E]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="price" className="block text-sm font-medium text-[#1C201E]">
                  Price (INR ₹)
                </label>
                <input
                  id="price"
                  type="number"
                  min="1"
                  value={product.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  placeholder="1250"
                  className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-sm text-[#1C201E] tabular-nums placeholder:text-[#565C58]/60"
                />
                {validationErrors.price && (
                  <p className="mt-1 text-xs text-[#AD441B]">{validationErrors.price}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="material" className="block text-sm font-medium text-[#1C201E]">
                Material &amp; Technique
              </label>
              <input
                id="material"
                type="text"
                value={product.material}
                onChange={(e) => updateField("material", e.target.value)}
                placeholder="e.g., Pure Katan silk, antique gold zari weave"
                className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C201E] placeholder:text-[#565C58]/60"
              />
              {validationErrors.material && (
                <p className="mt-1 text-xs text-[#AD441B]">{validationErrors.material}</p>
              )}
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium text-[#1C201E]">
                Craft Origin / Location
              </label>
              <input
                id="location"
                type="text"
                value={product.location}
                onChange={(e) => updateField("location", e.target.value)}
                placeholder="e.g., Jaipur, Rajasthan"
                className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C201E] placeholder:text-[#565C58]/60"
              />
              {validationErrors.location && (
                <p className="mt-1 text-xs text-[#AD441B]">{validationErrors.location}</p>
              )}
            </div>

            <div>
              <label htmlFor="targetAudience" className="block text-sm font-medium text-[#1C201E]">
                Target Audience
              </label>
              <input
                id="targetAudience"
                type="text"
                value={product.targetAudience}
                onChange={(e) => updateField("targetAudience", e.target.value)}
                placeholder="e.g., Festive gifting, boutique home decor buyers"
                className="mt-1.5 w-full rounded-lg border border-[#D9D0BE] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C201E] placeholder:text-[#565C58]/60"
              />
              {validationErrors.targetAudience && (
                <p className="mt-1 text-xs text-[#AD441B]">{validationErrors.targetAudience}</p>
              )}
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1C201E]">Kit Language</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-lg bg-[#F2ECE1] p-1">
                {(["english", "hindi", "hinglish"] as VoiceLanguage[]).map((lang) => {
                  const active = product.outputLanguage === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => updateField("outputLanguage", lang)}
                      className={`rounded-md py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        active
                          ? "bg-[#113C2E] text-[#FAF7F2]"
                          : "text-[#565C58] hover:text-[#1C201E]"
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#C85223]/40 bg-[#C85223]/10 p-3.5 text-xs leading-relaxed text-[#8F3210]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#C85223] px-5 py-3.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#AD441B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Photo &amp; Crafting Kit...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate AI Marketing Kit</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right Column: Generated Marketing Kit */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-8">
          {isGenerating ? (
            <div className="space-y-6" aria-busy="true" aria-label="Generating marketing kit">
              <div className="h-7 w-2/3 animate-pulse rounded bg-[#F2ECE1]" />
              <div className="space-y-2 border-t border-[#E5DEC9] pt-5">
                <div className="h-4 w-1/4 animate-pulse rounded bg-[#F2ECE1]" />
                <div className="h-16 w-full animate-pulse rounded bg-[#FAF7F2]" />
              </div>
              <div className="space-y-2 border-t border-[#E5DEC9] pt-5">
                <div className="h-4 w-1/3 animate-pulse rounded bg-[#F2ECE1]" />
                <div className="h-28 w-full animate-pulse rounded bg-[#FAF7F2]" />
              </div>
              <div className="space-y-2 border-t border-[#E5DEC9] pt-5">
                <div className="h-4 w-1/4 animate-pulse rounded bg-[#F2ECE1]" />
                <div className="h-12 w-full animate-pulse rounded bg-[#FAF7F2]" />
              </div>
            </div>
          ) : !kit ? (
            <div className="flex min-h-[520px] flex-col items-center justify-center text-center px-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF7F2] border border-[#E5DEC9]">
                <Sparkles className="h-6 w-6 text-[#C85223]" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-[#113C2E]">
                Your AI Marketing Kit appears here
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#565C58]">
                Upload a photo of your handmade item on the left—or click one of the 3 sample
                crafts—and generate a complete listing title, descriptions, 5 SEO tags, Instagram
                caption, and WhatsApp message.
              </p>
            </div>
          ) : (
            <div>
              {/* Kit Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DEC9] pb-5">
                <div>
                  <p className="text-xs font-medium text-[#C85223]">
                    {product.category} · {product.location}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#113C2E]">
                    Generated Marketing Kit
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText("full-kit", formatFullKitText(kit))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1C201E] hover:border-[#113C2E] transition-colors cursor-pointer"
                  >
                    {copiedKey === "full-kit" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#113C2E]" />
                        <span>Copied All</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy All</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(formatFullKitText(kit), "txt", "text/plain;charset=utf-8")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1C201E] hover:border-[#113C2E] transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.TXT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        JSON.stringify({ product, kit }, null, 2),
                        "json",
                        "application/json"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1C201E] hover:border-[#113C2E] transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.JSON</span>
                  </button>
                </div>
              </div>

              {/* Next Step Cross-Links */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate("posters")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#113C2E] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#1A5240] transition-colors cursor-pointer"
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Create Poster with This Kit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("voice")}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C85223]/30 bg-[#C85223]/10 px-4 py-2 text-xs font-semibold text-[#AD441B] hover:bg-[#C85223]/15 transition-colors cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Discuss Pricing in Voice Coach</span>
                </button>
              </div>

              {/* Kit Sections */}
              <div className="mt-6 divide-y divide-[#E5DEC9]">
                {/* 1. Product Title */}
                <KitSection
                  label="01. Marketplace Product Title"
                  copyKey="title"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("title", kit.productTitle)}
                >
                  <p className="font-display text-xl font-semibold text-[#1C201E]">
                    {kit.productTitle}
                  </p>
                </KitSection>

                {/* 2. Short Description */}
                <KitSection
                  label="02. Short Description"
                  copyKey="short"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("short", kit.shortDescription)}
                >
                  <p className="text-sm leading-relaxed text-[#1C201E]">
                    {kit.shortDescription}
                  </p>
                </KitSection>

                {/* 3. Detailed Description */}
                <KitSection
                  label="03. Detailed Craft Story & Care"
                  copyKey="detailed"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("detailed", kit.detailedDescription)}
                >
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#1C201E]">
                    {kit.detailedDescription}
                  </p>
                </KitSection>

                {/* 4. Exactly 5 SEO Tags */}
                <KitSection
                  label={`04. ${kit.seoTags.length} Search SEO Tags`}
                  copyKey="seo"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("seo", kit.seoTags.join(", "))}
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {kit.seoTags.slice(0, 5).map((tag, index) => {
                      const tagKey = `tag-${index}`;
                      const isTagCopied = copiedKey === tagKey;
                      return (
                        <button
                          key={tagKey}
                          type="button"
                          onClick={() => copyText(tagKey, tag)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] px-3 py-2 text-left text-xs font-medium text-[#1C201E] hover:border-[#113C2E] transition-colors cursor-pointer"
                        >
                          <span className="truncate">
                            <span className="mr-2 font-mono text-[#565C58] tabular-nums">
                              0{index + 1}
                            </span>
                            {tag}
                          </span>
                          {isTagCopied ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#113C2E]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 shrink-0 text-[#565C58]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </KitSection>

                {/* 5. Instagram Caption */}
                <KitSection
                  label="05. Instagram Caption"
                  copyKey="instagram"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("instagram", kit.instagramCaption)}
                >
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#1C201E]">
                    {kit.instagramCaption}
                  </p>
                </KitSection>

                {/* 6. WhatsApp Promotional Message */}
                <KitSection
                  label="06. WhatsApp Promotional Message"
                  copyKey="whatsapp"
                  copiedKey={copiedKey}
                  onCopy={() => copyText("whatsapp", kit.whatsappMessage)}
                >
                  <div className="rounded-xl bg-[#FAF7F2] p-4 text-sm leading-relaxed text-[#1C201E]">
                    <p className="whitespace-pre-line">{kit.whatsappMessage}</p>
                  </div>
                </KitSection>

                {/* 7. Pricing & Positioning Note */}
                {kit.pricingAdvice && (
                  <div className="pt-5">
                    <p className="text-xs font-semibold text-[#113C2E]">
                      Pricing &amp; Positioning Note
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#565C58]">
                      {kit.pricingAdvice}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface KitSectionProps {
  label: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: () => void;
  children: React.ReactNode;
}

function KitSection({ label, copyKey, copiedKey, onCopy, children }: KitSectionProps) {
  const copied = copiedKey === copyKey;
  return (
    <div className="py-5 first:pt-2">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xs font-semibold tracking-wide text-[#565C58]">{label}</h3>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#113C2E] hover:text-[#C85223] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#113C2E]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}
