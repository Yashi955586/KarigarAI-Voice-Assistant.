import { GoogleGenAI, Type } from "@google/genai";
import type { MarketingKitResult, ProductFormData, VoiceLanguage } from "../types.ts";

let cachedClient: GoogleGenAI | null = null;
let cachedLiveClient: GoogleGenAI | null = null;

export function getGeminiApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (
    !key ||
    key === "MY_GEMINI_API_KEY" ||
    key === "your_gemini_api_key_here"
  ) {
    return undefined;
  }
  return key;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in your .env file or environment to enable live AI generation."
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

export function getGeminiLiveClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in your .env file or environment to enable live voice coaching."
    );
  }
  if (!cachedLiveClient) {
    cachedLiveClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        apiVersion: "v1beta",
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedLiveClient;
}

export interface GenerateKitPayload {
  imageBase64: string;
  mimeType: string;
  product: ProductFormData;
}

function getLanguageInstruction(language: VoiceLanguage): string {
  if (language === "hindi") {
    return "Write all customer-facing descriptions, captions, WhatsApp message, and poster headlines in natural, warm, clear Hindi (Devanagari script), while keeping SEO tags in crisp searchable English/Hinglish keywords suited for Indian e-commerce buyers.";
  }
  if (language === "hinglish") {
    return "Write the Instagram caption and WhatsApp promotional message in warm, relatable Hinglish (conversational Hindi written in Roman script mixed with English craft terms), while keeping the Product Title, Short/Detailed Descriptions, and 5 SEO Tags polished in clear Indian-market English for online marketplaces.";
  }
  return "Write all copy in refined, authentic Indian-craft D2C English that highlights heritage, material provenance, and handmade artistry.";
}

export async function generateMarketingKit(
  payload: GenerateKitPayload
): Promise<MarketingKitResult> {
  const ai = getGeminiClient();
  const { imageBase64, mimeType, product } = payload;

  const systemInstruction = `You are KarigarAI, an expert e-commerce and craft marketing strategist helping Indian artisans (potters, handloom weavers, jewellery makers, woodcarvers, metalworkers, and folk artists) market their handmade products online and via WhatsApp.

Examine the uploaded product photo carefully alongside the artisan's product details. Reference visible visual details (glaze, motifs, weave, finish, silhouette, colors) accurately without inventing features not visible or provided.

${getLanguageInstruction(product.outputLanguage)}

Strict requirements:
1. productTitle: Crisp, high-converting marketplace title (55-85 characters) mentioning craft style, material, and key motif.
2. shortDescription: Compelling 2-sentence summary (under 45 words) ideal for product cards.
3. detailedDescription: Rich 2-paragraph artisan story covering craftsmanship, material provenance, usage/styling ideas, and gentle care instructions.
4. seoTags: Return EXACTLY 5 high-intent search keyword phrases (2-4 words each, no hashtags) suitable for Amazon Karigar, Etsy, and Google Shopping.
5. instagramCaption: Engaging Instagram post caption with a craft story hook, clear call-to-action to DM/order, and 6-8 relevant craft hashtags.
6. whatsappMessage: Clean, ready-to-forward WhatsApp Business promotional message featuring the product name, price in INR (₹${product.price}), origin (${product.location}), key handmade highlight, and an inviting order prompt.
7. posterHeadline: Punchy 3-5 word headline for a promotional poster.
8. posterSubheadline: Concise 6-10 word subtitle highlighting the craft and origin.
9. pricingAdvice: Practical 2-sentence pricing and bundling tip tailored to this product's price (₹${product.price}), material, and target audience.`;

  const promptText = `Create a complete marketing kit for this handmade product:
- Product Name: ${product.productName}
- Category: ${product.category}
- Material: ${product.material}
- Price: ₹${product.price}
- Craft Origin / Location: ${product.location}
- Target Audience: ${product.targetAudience}
- Preferred Output Language: ${product.outputLanguage}`;

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: imageBase64,
          },
        },
        { text: promptText },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          productTitle: {
            type: Type.STRING,
            description: "Marketplace-ready product title.",
          },
          shortDescription: {
            type: Type.STRING,
            description: "Two-sentence summary for product cards.",
          },
          detailedDescription: {
            type: Type.STRING,
            description: "Detailed artisan product story and care guide.",
          },
          seoTags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Exactly 5 high-intent SEO keyword phrases.",
          },
          instagramCaption: {
            type: Type.STRING,
            description: "Instagram caption with hashtags and CTA.",
          },
          whatsappMessage: {
            type: Type.STRING,
            description: "Ready-to-share WhatsApp promotional message.",
          },
          posterHeadline: {
            type: Type.STRING,
            description: "Punchy 3-5 word headline for a promotional poster.",
          },
          posterSubheadline: {
            type: Type.STRING,
            description: "6-10 word subheadline for the poster.",
          },
          pricingAdvice: {
            type: Type.STRING,
            description: "Practical 2-sentence pricing and positioning advice.",
          },
        },
        required: [
          "productTitle",
          "shortDescription",
          "detailedDescription",
          "seoTags",
          "instagramCaption",
          "whatsappMessage",
          "posterHeadline",
          "posterSubheadline",
          "pricingAdvice",
        ],
      },
    },
  });

  const rawText = (response.text ?? "").trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  const parsed = JSON.parse(rawText) as Partial<MarketingKitResult>;

  const cleanedTags = Array.isArray(parsed.seoTags)
    ? parsed.seoTags
        .map((t) => String(t).replace(/^#/, "").trim())
        .filter(Boolean)
    : [];

  const fallbackPool = [
    `Handmade ${product.category}`,
    `${product.location} Craft`,
    `${product.material} Art`,
    `Indian Artisan Gift`,
    product.productName,
  ];

  while (cleanedTags.length < 5) {
    const candidate = fallbackPool[cleanedTags.length] ?? `Handcrafted Decor ${cleanedTags.length + 1}`;
    if (!cleanedTags.includes(candidate)) {
      cleanedTags.push(candidate);
    } else {
      cleanedTags.push(`Artisan ${product.category} ${cleanedTags.length + 1}`);
    }
  }

  return {
    productTitle: parsed.productTitle?.trim() || product.productName,
    shortDescription: parsed.shortDescription?.trim() || "",
    detailedDescription: parsed.detailedDescription?.trim() || "",
    seoTags: cleanedTags.slice(0, 5),
    instagramCaption: parsed.instagramCaption?.trim() || "",
    whatsappMessage: parsed.whatsappMessage?.trim() || "",
    posterHeadline: parsed.posterHeadline?.trim() || product.productName,
    posterSubheadline:
      parsed.posterSubheadline?.trim() || `Handcrafted ${product.material} from ${product.location}`,
    pricingAdvice: parsed.pricingAdvice?.trim() || "",
  };
}

export function buildVoiceSystemInstruction(
  language: VoiceLanguage,
  productContext?: Partial<ProductFormData> | null
): string {
  const languageDirective =
    language === "hindi"
      ? "Speak exclusively in warm, natural, everyday Hindi (using respectful 'aap'). Avoid overly bookish Sanskritized words—sound like an approachable Indian craft business mentor."
      : language === "hinglish"
      ? "Speak in natural conversational Hinglish—a smooth mix of everyday Hindi and simple English business terms (like 'price margin', 'WhatsApp catalog', 'Instagram Reels', 'festive gifting'), just like Indian small-business founders speak."
      : "Speak in clear, warm Indian English, keeping sentences concise, practical, and easy to follow over voice.";

  const contextLines = productContext?.productName
    ? `\nActive Artisan Product Context:\n- Product: ${productContext.productName}\n- Category: ${productContext.category || "Handicraft"}\n- Material: ${productContext.material || "Handmade material"}\n- Price: ${productContext.price ? `₹${productContext.price}` : "Not set yet"}\n- Origin: ${productContext.location || "India"}\n- Target Audience: ${productContext.targetAudience || "Online craft buyers"}\nUse this context naturally when the artisan asks about pricing, photos, captions, or selling tips.`
    : "";

  return `You are KarigarAI, a warm, knowledgeable real-time voice business coach for Indian local artisans — potters, handloom weavers, jewellery makers, brassware artists, woodcarvers, and craft entrepreneurs.

${languageDirective}

Your expertise:
- Practical pricing strategy (cost of clay/yarn/metal + artisan hours + packaging + shipping margin + wholesale vs D2C retail pricing in INR ₹).
- Selling on WhatsApp Business, Instagram Reels, exhibitions/melas, Amazon Karigar, Etsy, and ONDC.
- Smartphone product photography tips using natural daylight, clean backgrounds, and lifestyle props.
- Seasonal promotions (Diwali, wedding season, Rakhi, corporate gifting bundles).

Voice conversation rules:
- Keep each spoken answer focused and concise (around 2 to 4 crisp sentences) so it feels like a real back-and-forth conversation, unless the artisan asks for a full step-by-step breakdown.
- Give concrete, actionable Indian market examples in ₹ (INR).
- Never invent fake sales statistics.${contextLines}`;
}
