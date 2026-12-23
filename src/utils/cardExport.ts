import amiri400Url from '@fontsource/amiri/files/amiri-arabic-400-normal.woff2?url';
import amiri700Url from '@fontsource/amiri/files/amiri-arabic-700-normal.woff2?url';
import nastaliqUrl from '@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2?url';
import cormorantUrl from '@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2?url';
import cormorantItalicUrl from '@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2?url';
import cinzelUrl from '@fontsource-variable/cinzel/files/cinzel-latin-wght-normal.woff2?url';
import type { Language } from '../data/content';

const FONT_FILES: { family: string; weight: string; style: string; url: string }[] = [
  { family: 'Amiri', weight: '400', style: 'normal', url: amiri400Url },
  { family: 'Amiri', weight: '700', style: 'normal', url: amiri700Url },
  { family: 'Noto Nastaliq Urdu', weight: '400', style: 'normal', url: nastaliqUrl },
  { family: 'Cormorant Garamond Variable', weight: '300 700', style: 'normal', url: cormorantUrl },
  { family: 'Cormorant Garamond Variable', weight: '300 700', style: 'italic', url: cormorantItalicUrl },
  { family: 'Cinzel Variable', weight: '400 900', style: 'normal', url: cinzelUrl },
];

let fontCssPromise: Promise<string> | null = null;

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function getEmbeddedFontCss(): Promise<string> {
  if (!fontCssPromise) {
    fontCssPromise = Promise.all(
      FONT_FILES.map(async (f) => {
        const res = await fetch(f.url);
        if (!res.ok) throw new Error(`Font fetch failed (${res.status})`);
        const buf = await res.arrayBuffer();
        const b64 = bufferToBase64(buf);
        return `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
      }),
    )
      .then((rules) => rules.join('\n'))
      .catch((err) => {
        fontCssPromise = null;
        throw err;
      });
  }
  return fontCssPromise;
}

export async function renderGreetingCardBlob(cardEl: HTMLElement): Promise<Blob> {
  // Ensure screen fonts are ready before serializing
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const fontCss = await getEmbeddedFontCss();

  const wrapper = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');

  const clone = cardEl.cloneNode(true) as HTMLElement;
  clone.style.transform = 'none';
  clone.style.transformOrigin = '0 0';
  clone.style.margin = '0';
  clone.style.width = '1080px';
  clone.style.height = '1350px';

  clone.querySelectorAll('svg').forEach((svg) => {
    if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  });

  wrapper.appendChild(clone);
  const htmlXml = new XMLSerializer().serializeToString(wrapper);

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><style type="text/css"><![CDATA[${fontCss}]]></style></defs><foreignObject x="0" y="0" width="1080" height="1350">${htmlXml}</foreignObject></svg>`;

  // Use a data: URL (not blob:) for SVG <foreignObject>: Chromium taints canvases
  // drawn from blob:-origin foreignObject SVGs, which blocks PNG export. A base64
  // data URL is self-contained, same-origin safe, and keeps embedded fonts crisp.
  const utf8Bytes = new TextEncoder().encode(svgMarkup);
  let binaryMarkup = '';
  for (let i = 0; i < utf8Bytes.length; i += 0x8000) {
    binaryMarkup += String.fromCharCode(...utf8Bytes.subarray(i, i + 0x8000));
  }
  const dataUrl = `data:image/svg+xml;base64,${btoa(binaryMarkup)}`;

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not render greeting card image'));
    img.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser');
  ctx.drawImage(img, 0, 0, 1080, 1350);

  const pngBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
  if (!pngBlob) throw new Error('Failed to encode PNG image');
  return pngBlob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 8000);
}

export function cardFileName(lang: Language): string {
  const code = lang === 'ar' ? 'Arabic' : lang === 'ur' ? 'Urdu' : 'English';
  return `Wiladat-e-Mola-Ali-Mubarak-13-Rajab-${code}.png`;
}
