import QRCode from "qrcode";
import frogSeal from "@/assets/rozitta.webp";
import { jsPDF } from "jspdf";

export type Sticker = { number: number; groupName: string; color: string; icon: string; url?: string | undefined; items?: string[]; photo?: string | null; text?: string | null };
export type StickerContent = "number" | "list" | "photo" | "text";
export const MAX_CUSTOM_MM = 200;

/** Short QR address: /b/<id> (redirects to the chest). Fewer characters = bigger modules on tiny labels. */
export const boxQrUrl = (origin: string, id: string) => `${origin}/b/${id}`;

async function loadImg(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = src; });
  return img;
}

/** Sticker formats: "a4" = sheet of 8, others = one label per page of that size (mm). */
export type Format = { id: "a4" | "50x30" | "40x30" | "custom"; w: number; h: number };
export const FORMATS: { id: Format["id"]; label: string; w: number; h: number }[] = [
  { id: "a4", label: "Лист A4 (8 штук)", w: 92, h: 62 },
  { id: "50x30", label: "Этикетка 50×30 мм", w: 50, h: 30 },
  { id: "40x30", label: "Этикетка 40×30 мм", w: 40, h: 30 },
  { id: "custom", label: "Своя (ширина × высота, мм)", w: 60, h: 40 },
];

const PX_PER_MM = 12; // ~300 dpi
const FONT = "Onest";

async function fontsReady() {
  try {
    await Promise.all([document.fonts.load(`700 40px ${FONT}`), document.fonts.load(`italic 400 20px ${FONT}`), document.fonts.load(`400 20px ${FONT}`)]);
  } catch {
    /* fall back to system font */
  }
}

export type StickerStyle = "brand" | "simple" | "emerald" | "cocoa";

/** Interior presets for colour printers: tinted paper, dark ink, frog seal in the QR centre. */
export const INTERIOR: Record<"emerald" | "cocoa", { paper: string; ink: string; band: string; bandInk: string }> = {
  emerald: { paper: "#f6efdc", ink: "#16402f", band: "#1f5a42", bandInk: "#f6efdc" },
  cocoa: { paper: "#efe2cc", ink: "#3b2416", band: "#5a3721", bandInk: "#f3e7d3" },
};
export const isInterior = (s: StickerStyle): s is "emerald" | "cocoa" => s === "emerald" || s === "cocoa";

/** Dark or light text, whichever reads better on the band colour. */
function inkOn(hex: string) {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.55 ? "#1f1a16" : "#ffffff";
}

/** Fits text into maxW: shrinks the font down to minSize, then truncates with "…". */
function fitText(x: CanvasRenderingContext2D, text: string, maxW: number, size: number, minSize: number, weight = 700) {
  let s = size;
  const set = () => (x.font = `${weight} ${s}px ${FONT}, sans-serif`);
  set();
  while (s > minSize && x.measureText(text).width > maxW) { s *= 0.92; set(); }
  let t = text;
  while (t.length > 2 && x.measureText(t).width > maxW) t = t.slice(0, -2) + "…";
  return t;
}

export type WrappedLine = { text: string; indent: boolean };

/** Wraps bullet items into at most maxLines lines that each fit within maxW. */
export function wrapStickerItems(items: string[], maxW: number, maxLines: number, measure: (text: string) => number): WrappedLine[] {
  if (!items.length || maxLines <= 0 || maxW <= 0) return [];
  const bullet = "• ";
  const contW = Math.max(maxW - measure(bullet), maxW * 0.6);
  const trunc = (s: string, limit: number) => {
    let t = s;
    while (t.length > 1 && measure(t + "…") > limit) t = t.slice(0, -1);
    return t + "…";
  };
  const lines: WrappedLine[] = [];
  let shownItems = 0;
  for (let idx = 0; idx < items.length; idx++) {
    if (lines.length >= maxLines) break;
    const raw = (items[idx] ?? "").trim();
    if (!raw) continue;
    const itemLines: WrappedLine[] = [];
    let current = "";
    let firstLine = true;
    for (const word of raw.split(/\s+/)) {
      const limit = firstLine ? maxW : contW;
      const candidate = current ? `${current} ${word}` : `${firstLine ? bullet : ""}${word}`;
      if (measure(candidate) <= limit) {
        current = candidate;
      } else if (!current) {
        itemLines.push({ text: trunc(candidate, limit), indent: !firstLine });
        firstLine = false;
      } else {
        itemLines.push({ text: current, indent: !firstLine });
        firstLine = false;
        current = measure(word) <= contW ? word : trunc(word, contW);
      }
    }
    if (current) itemLines.push({ text: current, indent: !firstLine });
    const remaining = maxLines - lines.length;
    if (itemLines.length <= remaining) {
      lines.push(...itemLines);
      shownItems = idx + 1;
    } else {
      const clipped = itemLines.slice(0, remaining);
      const last = clipped[clipped.length - 1]!;
      const limit = last.indent ? contW : maxW;
      last.text = last.text.endsWith("…") ? last.text : trunc(last.text.replace(/[.,;:\s]+$/, ""), limit);
      lines.push(...clipped);
      shownItems = idx + 1;
      break;
    }
  }
  const hidden = items.length - shownItems;
  if (hidden > 0 && lines.length > 0) {
    const suffix = ` +${hidden}`;
    const last = lines[lines.length - 1]!;
    const limit = last.indent ? contW : maxW;
    let base = last.text;
    while (base.length > 2 && measure(base + suffix) > limit) base = base.slice(0, -1).replace(/[….,;:\s]+$/, "");
    last.text = `${base}${suffix}`;
  }
  return lines;
}

/** Breaks a hand-written caption into lines no wider than maxW; a word longer than a line is split, nothing is dropped. */
export function wrapStickerText(text: string, maxW: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let current = "";
    for (let word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxW) { current = candidate; continue; }
      if (current) lines.push(current);
      while (word.length > 1 && measure(word) > maxW) {
        let cut = word.length - 1;
        while (cut > 1 && measure(word.slice(0, cut)) > maxW) cut--;
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      current = word;
    }
    if (current) lines.push(current);
  }
  return lines;
}

/** Draws one sticker on a canvas (handles Cyrillic, which jsPDF's built-in fonts lack). Sizes scale with the label. */
export async function drawSticker(s: Sticker, wMm: number, hMm: number, style: StickerStyle = "brand", content: StickerContent = "number") {
  await fontsReady();
  const w = Math.round(wMm * PX_PER_MM), h = Math.round(hMm * PX_PER_MM);
  const small = hMm < 40 || wMm < 55;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const pad = Math.round(Math.min(w, h) * 0.06);
  const tone = isInterior(style) ? INTERIOR[style] : null;
  x.fillStyle = tone ? tone.paper : "#ffffff";
  x.fillRect(0, 0, w, h);
  x.textBaseline = "middle";
  x.textAlign = "left";
  const band = Math.round(h * (small ? 0.3 : 0.26));
  // Small labels: QR takes the full height at the right, everything else sits to its left.
  const qrFull = small && !!s.url;
  const qrSize0 = qrFull ? h - Math.round(pad / 3) : 0;
  const leftW = w - (qrFull ? qrSize0 + pad / 2 : 0);
  if (style === "brand") {
    x.fillStyle = s.color;
    x.fillRect(0, 0, leftW, band);
    x.fillStyle = inkOn(s.color);
  } else if (tone) {
    x.fillStyle = tone.band;
    x.fillRect(0, 0, leftW, band);
    x.fillStyle = tone.bandInk;
  } else {
    x.fillStyle = "#000000";
    x.fillRect(pad, band - 3, leftW - pad * 2, 3);
  }
  if (style === "simple") x.fillStyle = "#000000";
  const label = `№${s.number}`;
  const extra = content === "list" ? (s.items ?? []).filter(Boolean) : [];
  const photo = content === "photo" && s.photo ? await loadImg(s.photo).catch(() => null) : null;
  const caption = content === "text" ? (s.text ?? "").trim() : "";
  const numberInBand = extra.length > 0 || !!photo || !!caption;
  const bandInnerW = leftW - pad * 2;
  let titleMaxW = bandInnerW;
  if (numberInBand) {
    let ns = band * (qrFull ? 0.42 : 0.56);
    x.font = `800 ${ns}px ${FONT}, sans-serif`;
    while (ns > band * 0.26 && x.measureText(label).width > bandInnerW * 0.35) { ns *= 0.92; x.font = `800 ${ns}px ${FONT}, sans-serif`; }
    const nw = x.measureText(label).width;
    x.textAlign = "right";
    x.fillText(label, leftW - pad, band / 2);
    x.textAlign = "left";
    titleMaxW = Math.max(bandInnerW * 0.4, bandInnerW - nw - pad * 0.4);
  }
  const title = fitText(x, `${s.icon} ${s.groupName}`, titleMaxW, band * (qrFull ? 0.42 : 0.55), band * (qrFull ? 0.22 : 0.32));
  x.fillText(title, pad, band / 2);
  const footer = style === "brand" && !small ? Math.round(h * 0.1) : 0;
  const top = band + pad / 2, bottom = h - footer - pad / 2;
  const body = bottom - top;
  const qrSize = qrFull ? qrSize0 : s.url ? Math.min(body, w * 0.48) : 0;
  if (s.url) {
    // margin: 2 modules of quiet zone; level L on tiny labels = fewer, bigger modules
    const qr = await QRCode.toDataURL(s.url, { margin: 2, width: Math.round(qrSize * 2), errorCorrectionLevel: tone ? "H" : small ? "L" : "M", color: { dark: tone ? tone.ink : "#000000", light: tone ? tone.paper : "#ffffff" } });
    const img = await loadImg(qr);
    x.imageSmoothingEnabled = false;
    if (qrFull) x.drawImage(img, w - qrSize - pad / 6, (h - qrSize) / 2, qrSize, qrSize);
    else x.drawImage(img, w - qrSize - pad / 2, top + (body - qrSize) / 2, qrSize, qrSize);
    x.imageSmoothingEnabled = true;
    if (tone) {
      // Level H tolerates ~30% loss; the seal covers ~5% of the code.
      const qx = qrFull ? w - qrSize - pad / 6 : w - qrSize - pad / 2;
      const qy = qrFull ? (h - qrSize) / 2 : top + (body - qrSize) / 2;
      const seal = qrSize * 0.22, cx = qx + qrSize / 2, cy = qy + qrSize / 2;
      x.fillStyle = tone.paper;
      x.beginPath(); x.arc(cx, cy, seal * 0.62, 0, Math.PI * 2); x.fill();
      x.strokeStyle = tone.ink; x.lineWidth = Math.max(1, seal * 0.06); x.stroke();
      const frog = await loadImg(frogSeal).catch(() => null);
      if (frog) { x.imageSmoothingEnabled = false; x.drawImage(frog, cx - seal / 2, cy - seal / 2, seal, seal); x.imageSmoothingEnabled = true; }
    }
  }
  const numW = (qrFull ? leftW : w - qrSize) - pad * 2;
  x.fillStyle = tone ? tone.ink : style === "brand" ? "#1f1a16" : "#000000";
  if (extra.length) {
    const fontSize = Math.max(12, Math.min(body * 0.135, numW * 0.115));
    x.font = `500 ${fontSize}px ${FONT}, sans-serif`;
    const lineH = fontSize * 1.28;
    const maxLines = Math.max(1, Math.floor(body / lineH));
    const lines = wrapStickerItems(extra, numW, maxLines, (t) => x.measureText(t).width);
    const indentX = x.measureText("• ").width;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i]!;
      x.fillText(ln.text, pad + (ln.indent ? indentX : 0), top + lineH * (i + 0.5));
    }
  } else if (caption) {
    // The largest size at which the whole caption fits; at the smallest size the tail is cut with "…".
    const measure = (t: string) => x.measureText(t).width;
    const minSize = Math.max(12, body * 0.09);
    let size = Math.min(body * 0.42, numW * 0.22);
    let lines: string[] = [];
    for (;;) {
      x.font = `700 ${size}px ${FONT}, sans-serif`;
      lines = wrapStickerText(caption, numW, measure);
      if (lines.length * size * 1.2 <= body || size <= minSize) break;
      size = Math.max(minSize, size * 0.92);
    }
    const lineH = size * 1.2;
    const maxLines = Math.max(1, Math.floor(body / lineH));
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      let last = lines[maxLines - 1] ?? "";
      while (last.length > 1 && measure(`${last}…`) > numW) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last}…`;
    }
    const startY = top + (body - lines.length * lineH) / 2;
    lines.forEach((ln, i) => x.fillText(ln, pad, startY + lineH * (i + 0.5)));
  } else if (photo) {
    const bw = numW, bh = body - pad / 4;
    const r = Math.max(bw / photo.width, bh / photo.height);
    const sw = bw / r, sh = bh / r;
    x.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, pad, top, bw, bh);
  } else {
    let size = body * 0.85;
    x.font = `800 ${size}px ${FONT}, sans-serif`;
    while (size > 10 && x.measureText(label).width > numW) { size *= 0.92; x.font = `800 ${size}px ${FONT}, sans-serif`; }
    x.fillText(label, pad, top + body / 2);
  }
  if (footer) {
    x.fillStyle = "#6b2fa0";
    const f = fitText(x, "🗝 Заперто на волшебный ключ. Охраняется Розиттой", w - pad * 2, footer * 0.5, footer * 0.35, 400);
    x.fillText(f, pad, h - footer / 2);
  }
  x.strokeStyle = tone ? tone.band : style === "brand" ? "#cccccc" : "#000000";
  x.lineWidth = style === "simple" ? 4 : 2;
  x.strokeRect(1, 1, w - 2, h - 2);
  return c.toDataURL("image/png");
}

export async function buildPdf(list: Sticker[], f: Format, style: StickerStyle = "brand", content: StickerContent = "number") {
  if (f.id === "a4") {
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const cols = 2, rows = 4, mx = 10, my = 12, gap = 6;
    const sw = (210 - mx * 2 - gap) / cols;
    const sh = (297 - my * 2 - gap * (rows - 1)) / rows;
    for (let i = 0; i < list.length; i++) {
      const pos = i % (cols * rows);
      if (i > 0 && pos === 0) pdf.addPage();
      const img = await drawSticker(list[i]!, sw, sh, style, content);
      pdf.addImage(img, "PNG", mx + (pos % cols) * (sw + gap), my + Math.floor(pos / cols) * (sh + gap), sw, sh);
    }
    return pdf;
  }
  const orient = f.w >= f.h ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "mm", format: [f.w, f.h], orientation: orient });
  for (let i = 0; i < list.length; i++) {
    if (i > 0) pdf.addPage([f.w, f.h], orient);
    pdf.addImage(await drawSticker(list[i]!, f.w, f.h, style, content), "PNG", 0, 0, f.w, f.h);
  }
  return pdf;
}

export async function stickersPdf(list: Sticker[], f: Format, style: StickerStyle = "brand", content: StickerContent = "number") {
  (await buildPdf(list, f, style, content)).save("naklejki-sunduki.pdf");
}

/** One PNG per sticker, at the label's own size (for label-printer apps). */
export async function stickersPng(list: Sticker[], f: Format, style: StickerStyle = "brand", content: StickerContent = "number") {
  const [w, h] = f.id === "a4" ? [92, 62] : [f.w, f.h];
  const save = (href: string, name: string) => { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); };
  if (list.length === 1) return save(await drawSticker(list[0]!, w, h, style, content), `sunduk-${list[0]!.number}.png`);
  // Several labels: one ZIP, so iPhone Safari asks once instead of blocking a burst of downloads.
  const { zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  for (const s of list) {
    const url = await drawSticker(s, w, h, style, content);
    files[`sunduk-${s.number}.png`] = Uint8Array.from(atob(url.split(",")[1] ?? ""), (c) => c.charCodeAt(0));
  }
  const blob = new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" });
  const href = URL.createObjectURL(blob);
  save(href, "naklejki-sunduki.zip");
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}

/** Opens the PDF in a new tab and asks the browser to print it. */
export async function printStickers(list: Sticker[], f: Format, style: StickerStyle = "brand", content: StickerContent = "number") {
  const win = window.open("", "_blank");
  const pdf = await buildPdf(list, f, style, content);
  pdf.autoPrint();
  const url = URL.createObjectURL(pdf.output("blob"));
  if (win) win.location.href = url;
  else window.location.href = url;
}

export const isPreviewHost = (h: string) => /^(localhost|127\.|0\.0\.0\.0)|id-preview--|lovableproject\.com|\.local$/.test(h);
