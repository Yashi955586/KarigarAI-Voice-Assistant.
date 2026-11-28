import type { ProductFormData, ProductImageData } from "../types.ts";

export interface SampleCraftPreset {
  id: string;
  label: string;
  craftType: "pottery" | "weaving" | "jewellery" | "brass";
  product: ProductFormData;
  svgArtwork: string;
}

export const SAMPLE_CRAFT_PRESETS: SampleCraftPreset[] = [
  {
    id: "terracotta-matka",
    label: "Terracotta Water Matka",
    craftType: "pottery",
    product: {
      productName: "Hand-Painted Terracotta Kulhad & Matka Set",
      category: "Pottery & Ceramics",
      material: "Natural river clay, organic white khadiya mineral pigment",
      price: "1250",
      location: "Pokhran, Rajasthan",
      targetAudience: "Eco-conscious urban homes, sustainable gifting, boutique dining",
      outputLanguage: "english",
    },
    svgArtwork: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#EFE6D8"/>
          <stop offset="100%" stop-color="#DFD0BA"/>
        </linearGradient>
        <radialGradient id="potGrad" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#DF6D3A"/>
          <stop offset="55%" stop-color="#B9481E"/>
          <stop offset="100%" stop-color="#7B2A0E"/>
        </radialGradient>
      </defs>
      <rect width="800" height="800" fill="url(#bg1)"/>
      <ellipse cx="400" cy="665" rx="210" ry="34" fill="#B79E7F" opacity="0.45"/>
      <rect x="0" y="640" width="800" height="160" fill="#D5C2A7" opacity="0.45"/>
      <path d="M315 210 C315 188, 485 188, 485 210 L465 268 C550 315, 590 400, 568 502 C548 594, 482 652, 400 652 C318 652, 252 594, 232 502 C210 400, 250 315, 335 268 Z" fill="url(#potGrad)"/>
      <ellipse cx="400" cy="208" rx="92" ry="20" fill="#8C3111"/>
      <ellipse cx="400" cy="208" rx="74" ry="12" fill="#591C07"/>
      <path d="M258 380 Q400 422 542 380" fill="none" stroke="#FAF3E6" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round"/>
      <path d="M238 445 Q400 492 562 445" fill="none" stroke="#FAF3E6" stroke-width="5"/>
      <path d="M244 475 Q400 520 556 475" fill="none" stroke="#113C2E" stroke-width="6" stroke-dasharray="6 18" stroke-linecap="round"/>
      <circle cx="320" cy="422" r="7" fill="#FAF3E6"/>
      <circle cx="360" cy="432" r="7" fill="#FAF3E6"/>
      <circle cx="400" cy="436" r="7" fill="#FAF3E6"/>
      <circle cx="440" cy="432" r="7" fill="#FAF3E6"/>
      <circle cx="480" cy="422" r="7" fill="#FAF3E6"/>
    </svg>`,
  },
  {
    id: "banarasi-dupatta",
    label: "Banarasi Zari Silk Stole",
    craftType: "weaving",
    product: {
      productName: "Handwoven Katan Silk Zari Floral Stole",
      category: "Handloom & Textiles",
      material: "Pure Mulberry Katan Silk with antique gold zari threads",
      price: "3400",
      location: "Varanasi, Uttar Pradesh",
      targetAudience: "Wedding guests, festive shoppers, heritage saree & craft collectors",
      outputLanguage: "hinglish",
    },
    svgArtwork: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
      <defs>
        <linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F6EFE3"/>
          <stop offset="100%" stop-color="#E7DAC5"/>
        </linearGradient>
        <linearGradient id="silk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#19523F"/>
          <stop offset="60%" stop-color="#113C2E"/>
          <stop offset="100%" stop-color="#0A281E"/>
        </linearGradient>
      </defs>
      <rect width="800" height="800" fill="url(#bg2)"/>
      <path d="M180 120 L600 120 L650 670 L130 670 Z" fill="url(#silk)" rx="12"/>
      <path d="M180 120 L600 120 L612 200 L168 200 Z" fill="#C85223"/>
      <path d="M142 570 L638 570 L650 670 L130 670 Z" fill="#C49A45"/>
      <rect x="155" y="590" width="470" height="60" fill="none" stroke="#113C2E" stroke-width="5" stroke-dasharray="10 10"/>
      <g fill="#E4BE6A" opacity="0.9">
        <circle cx="290" cy="300" r="18"/><circle cx="490" cy="300" r="18"/>
        <circle cx="390" cy="390" r="22"/><circle cx="290" cy="480" r="18"/>
        <circle cx="490" cy="480" r="18"/>
      </g>
      <g stroke="#C49A45" stroke-width="3" fill="none">
        <path d="M195 160 L585 160" stroke-dasharray="12 8"/>
        <path d="M160 670 L160 720 M200 670 L200 720 M240 670 L240 720 M280 670 L280 720 M320 670 L320 720 M360 670 L360 720 M400 670 L400 720 M440 670 L440 720 M480 670 L480 720 M520 670 L520 720 M560 670 L560 720 M600 670 L600 720"/>
      </g>
    </svg>`,
  },
  {
    id: "kundan-jhumka",
    label: "Meenakari Brass & Pearl Jhumkas",
    craftType: "jewellery",
    product: {
      productName: "Hand-Enamelled Meenakari Dome Jhumka Earrings",
      category: "Handmade Jewellery",
      material: "Gold-plated brass, hand-painted enamel, freshwater seed pearls",
      price: "1450",
      location: "Jaipur, Rajasthan",
      targetAudience: "Festive & bridal buyers, boutique jewellery lovers aged 22-45",
      outputLanguage: "english",
    },
    svgArtwork: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
      <rect width="800" height="800" fill="#F4EDE2"/>
      <rect x="90" y="90" width="620" height="620" rx="28" fill="#FAF6EE" stroke="#E0D4BE" stroke-width="3"/>
      <g transform="translate(260, 190)">
        <circle cx="0" cy="35" r="46" fill="#C49A45" stroke="#8C6720" stroke-width="4"/>
        <circle cx="0" cy="35" r="24" fill="#113C2E"/>
        <path d="M-76 165 C-76 90, 76 90, 76 165 Z" fill="#C85223" stroke="#8C6720" stroke-width="5"/>
        <path d="M-56 165 C-56 112, 56 112, 56 165 Z" fill="#113C2E"/>
        <rect x="-78" y="165" width="156" height="22" rx="6" fill="#C49A45"/>
        <g fill="#FAF7F2" stroke="#D1C7B2" stroke-width="2">
          <circle cx="-64" cy="208" r="11"/><circle cx="-32" cy="214" r="11"/>
          <circle cx="0" cy="217" r="12"/><circle cx="32" cy="214" r="11"/>
          <circle cx="64" cy="208" r="11"/>
        </g>
      </g>
      <g transform="translate(530, 235)">
        <circle cx="0" cy="35" r="46" fill="#C49A45" stroke="#8C6720" stroke-width="4"/>
        <circle cx="0" cy="35" r="24" fill="#113C2E"/>
        <path d="M-76 165 C-76 90, 76 90, 76 165 Z" fill="#C85223" stroke="#8C6720" stroke-width="5"/>
        <path d="M-56 165 C-56 112, 56 112, 56 165 Z" fill="#113C2E"/>
        <rect x="-78" y="165" width="156" height="22" rx="6" fill="#C49A45"/>
        <g fill="#FAF7F2" stroke="#D1C7B2" stroke-width="2">
          <circle cx="-64" cy="208" r="11"/><circle cx="-32" cy="214" r="11"/>
          <circle cx="0" cy="217" r="12"/><circle cx="32" cy="214" r="11"/>
          <circle cx="64" cy="208" r="11"/>
        </g>
      </g>
    </svg>`,
  },
];

export async function renderSampleCraftToImageData(
  preset: SampleCraftPreset
): Promise<ProductImageData> {
  const svgBlob = new Blob([preset.svgArtwork], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not render sample artwork."));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.drawImage(img, 0, 0, 800, 800);

    const dataUrl = canvas.toDataURL("image/png");
    const base64 = dataUrl.split(",")[1] ?? "";
    return {
      dataUrl,
      base64,
      mimeType: "image/png",
      fileName: `${preset.id}.png`,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
