import type { PosterAspect, PosterConfig } from "../types.ts";

export function getPosterDimensions(aspect: PosterAspect): { width: number; height: number } {
  if (aspect === "1:1") return { width: 1080, height: 1080 };
  if (aspect === "9:16") return { width: 1080, height: 1920 };
  return { width: 1080, height: 1350 };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const radius = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.arc(x + radius, y + radius, radius, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > targetRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unable to load product image for poster."));
    img.src = src;
  });
}

export async function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  productImageUrl: string,
  config: PosterConfig
): Promise<void> {
  const { width, height } = getPosterDimensions(config.aspect);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const img = await loadImageElement(productImageUrl);

  const isTall = config.aspect === "9:16";
  const isSquare = config.aspect === "1:1";

  const pad = 68;
  const safePrice = config.priceText.trim()
    ? config.priceText.startsWith("₹")
      ? config.priceText.trim()
      : `₹${config.priceText.trim()}`
    : "₹1,250";

  if (config.template === "terracotta-heritage") {
    // Deep Artisan Green canvas with gold hairline frame and arched product photo
    ctx.fillStyle = "#113C2E";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#C49A45";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(32, 32, width - 64, height - 64);
    ctx.strokeStyle = "rgba(196, 154, 69, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 44, width - 88, height - 88);

    // Top origin eyebrow
    ctx.fillStyle = "#E6C782";
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(
      (config.originBadge || "HANDCRAFTED IN INDIA").toUpperCase(),
      width / 2,
      isTall ? 128 : 98
    );

    // Arched product showcase
    const photoW = isSquare ? 460 : isTall ? 680 : 610;
    const photoH = isSquare ? 460 : isTall ? 790 : 630;
    const photoX = (width - photoW) / 2;
    const photoY = isTall ? 178 : isSquare ? 132 : 138;

    ctx.save();
    drawArchPath(ctx, photoX, photoY, photoW, photoH);
    ctx.clip();
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(photoX, photoY, photoW, photoH);
    drawCoverImage(ctx, img, photoX, photoY, photoW, photoH);
    ctx.restore();

    ctx.strokeStyle = "#C49A45";
    ctx.lineWidth = 4;
    drawArchPath(ctx, photoX, photoY, photoW, photoH);
    ctx.stroke();

    // Price medallion overlapping bottom right of photo
    const priceW = 210;
    const priceH = 74;
    const priceX = photoX + photoW - priceW + 18;
    const priceY = photoY + photoH - 42;
    ctx.fillStyle = "#C85223";
    drawRoundedRectPath(ctx, priceX, priceY, priceW, priceH, 12);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '700 36px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(safePrice, priceX + priceW / 2, priceY + 49);

    // Headline
    const textTop = photoY + photoH + (isSquare ? 74 : isTall ? 135 : 95);
    ctx.fillStyle = "#FAF7F2";
    ctx.font = `600 ${isSquare ? 52 : 62}px "Fraunces", Georgia, serif`;
    ctx.textAlign = "center";
    const headlineLines = wrapTextLines(ctx, config.headline || "Artisan Craft", width - 160, 2);
    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, textTop + idx * (isSquare ? 62 : 74));
    });

    // Subheadline
    const subY = textTop + headlineLines.length * (isSquare ? 62 : 74) + 18;
    ctx.fillStyle = "#D9D2C4";
    ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    const subLines = wrapTextLines(ctx, config.subheadline, width - 180, 2);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, subY + idx * 38);
    });

    // Footer bar
    ctx.strokeStyle = "rgba(196, 154, 69, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, height - 115);
    ctx.lineTo(width - pad, height - 115);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#E6C782";
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.artisanName || "Karigar Studio", pad, height - 68);

    ctx.textAlign = "right";
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    ctx.fillText(config.contactInfo || "DM / WhatsApp to Order", width - pad, height - 68);
  } else if (config.template === "warm-loom") {
    // Warm Cream editorial with Terracotta upper band & clean gallery card
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, width, height);

    const bandH = isTall ? 560 : isSquare ? 340 : 420;
    ctx.fillStyle = "#C85223";
    ctx.fillRect(0, 0, width, bandH);

    // Subtle woven geometric line motif on terracotta band
    ctx.strokeStyle = "rgba(250, 247, 242, 0.14)";
    ctx.lineWidth = 2;
    for (let x = 40; x < width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, bandH);
      ctx.stroke();
    }

    ctx.fillStyle = "#FAF7F2";
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText((config.originBadge || "HANDLOOM & CRAFT").toUpperCase(), pad, 78);

    // Photo frame overlapping band
    const photoW = width - pad * 2;
    const photoH = isSquare ? 490 : isTall ? 840 : 640;
    const photoX = pad;
    const photoY = 114;

    ctx.save();
    ctx.shadowColor = "rgba(28, 32, 30, 0.16)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 20);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, photoX + 14, photoY + 14, photoW - 28, photoH - 28, 12);
    ctx.clip();
    drawCoverImage(ctx, img, photoX + 14, photoY + 14, photoW - 28, photoH - 28);
    ctx.restore();

    // Headline + Price row
    const contentY = photoY + photoH + (isSquare ? 78 : isTall ? 120 : 88);
    ctx.fillStyle = "#1C201E";
    ctx.font = `700 ${isSquare ? 48 : 56}px "Fraunces", Georgia, serif`;
    ctx.textAlign = "left";
    const headlineLines = wrapTextLines(ctx, config.headline || "Handmade Collection", width - 350, 2);
    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, pad, contentY + idx * 64);
    });

    // Price block right
    ctx.fillStyle = "#113C2E";
    drawRoundedRectPath(ctx, width - pad - 210, contentY - 46, 210, 74, 10);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '700 34px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(safePrice, width - pad - 105, contentY + 4);

    // Subheadline
    const subY = contentY + headlineLines.length * 64 + 14;
    ctx.fillStyle = "#565C58";
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    const subLines = wrapTextLines(ctx, config.subheadline, width - pad * 2, 2);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, pad, subY + idx * 36);
    });

    // Footer
    ctx.fillStyle = "#113C2E";
    ctx.fillRect(0, height - 96, width, 96);
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(config.artisanName || "Karigar Collective", pad, height - 40);
    ctx.textAlign = "right";
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    ctx.fillText(config.contactInfo || "Order via WhatsApp", width - pad, height - 40);
  } else if (config.template === "festive-bazaar") {
    // Rich Terracotta backdrop with cream inner frame
    ctx.fillStyle = "#C85223";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#FAF7F2";
    drawRoundedRectPath(ctx, 36, 36, width - 72, height - 72, 24);
    ctx.fill();

    ctx.strokeStyle = "#113C2E";
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, 52, 52, width - 104, height - 104, 16);
    ctx.stroke();

    // Top ribbon
    ctx.fillStyle = "#113C2E";
    drawRoundedRectPath(ctx, width / 2 - 220, 86, 440, 52, 26);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText((config.originBadge || "FESTIVE ARTISAN EDITION").toUpperCase(), width / 2, 120);

    // Product image
    const photoW = width - 176;
    const photoH = isSquare ? 450 : isTall ? 820 : 620;
    const photoX = 88;
    const photoY = 172;

    ctx.save();
    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.clip();
    drawCoverImage(ctx, img, photoX, photoY, photoW, photoH);
    ctx.restore();

    // Text content
    const textY = photoY + photoH + (isSquare ? 72 : isTall ? 120 : 88);
    ctx.fillStyle = "#1C201E";
    ctx.font = `700 ${isSquare ? 48 : 58}px "Fraunces", Georgia, serif`;
    ctx.textAlign = "center";
    const headlineLines = wrapTextLines(ctx, config.headline, width - 180, 2);
    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, textY + idx * 66);
    });

    const subY = textY + headlineLines.length * 66 + 12;
    ctx.fillStyle = "#565C58";
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    const subLines = wrapTextLines(ctx, config.subheadline, width - 200, 2);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, subY + idx * 36);
    });

    // Price + Contact pill footer
    const footerY = height - 142;
    ctx.fillStyle = "#C85223";
    drawRoundedRectPath(ctx, 88, footerY, 240, 64, 10);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(safePrice, 208, footerY + 43);

    ctx.textAlign = "right";
    ctx.fillStyle = "#113C2E";
    ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.artisanName || "Handcrafted Studio", width - 88, footerY + 28);
    ctx.fillStyle = "#565C58";
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText(config.contactInfo || "WhatsApp to Book", width - 88, footerY + 58);
  } else {
    // Modern D2C Studio: Charcoal & Cream minimal gallery split
    ctx.fillStyle = "#1C201E";
    ctx.fillRect(0, 0, width, height);

    const cardMargin = 54;
    const cardW = width - cardMargin * 2;
    const photoH = isSquare ? 520 : isTall ? 920 : 700;

    ctx.save();
    drawRoundedRectPath(ctx, cardMargin, cardMargin, cardW, photoH, 16);
    ctx.clip();
    drawCoverImage(ctx, img, cardMargin, cardMargin, cardW, photoH);
    ctx.restore();

    // Subtle origin caption top-left on subtle dark scrim
    ctx.fillStyle = "rgba(28, 32, 30, 0.78)";
    drawRoundedRectPath(ctx, cardMargin + 24, cardMargin + 24, 340, 46, 8);
    ctx.fill();
    ctx.fillStyle = "#FAF7F2";
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(config.originBadge || "Crafted in India", cardMargin + 44, cardMargin + 54);

    // Typography below image on charcoal
    const copyY = cardMargin + photoH + (isSquare ? 78 : isTall ? 130 : 94);
    ctx.fillStyle = "#FAF7F2";
    ctx.font = `600 ${isSquare ? 48 : 56}px "Fraunces", Georgia, serif`;
    const headlineLines = wrapTextLines(ctx, config.headline, cardW - 220, 2);
    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, cardMargin, copyY + idx * 66);
    });

    // Price right-aligned
    ctx.textAlign = "right";
    ctx.fillStyle = "#E68A5C";
    ctx.font = '700 44px "IBM Plex Mono", monospace';
    ctx.fillText(safePrice, width - cardMargin, copyY + 4);

    ctx.textAlign = "left";
    const subY = copyY + headlineLines.length * 66 + 14;
    ctx.fillStyle = "#C9C5BC";
    ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
    const subLines = wrapTextLines(ctx, config.subheadline, cardW, 2);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, cardMargin, subY + idx * 36);
    });

    // Bottom hairline + studio signature
    ctx.strokeStyle = "rgba(250, 247, 242, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardMargin, height - 102);
    ctx.lineTo(width - cardMargin, height - 102);
    ctx.stroke();

    ctx.fillStyle = "#FAF7F2";
    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.artisanName || "Karigar D2C Studio", cardMargin, height - 54);

    ctx.textAlign = "right";
    ctx.fillStyle = "#C49A45";
    ctx.font = '500 23px "IBM Plex Mono", monospace';
    ctx.fillText(config.contactInfo || "Direct Artisan Order", width - cardMargin, height - 54);
  }
}
