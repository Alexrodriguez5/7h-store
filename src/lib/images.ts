/** Hosts de imágenes aceptados (deben coincidir con `images.remotePatterns` de next.config.ts). */
export function allowedImageHosts(): string[] {
  const hosts = ["images.unsplash.com", "plus.unsplash.com"];
  const supa = process.env.SUPABASE_URL;
  if (supa) {
    try { hosts.push(new URL(supa).hostname); } catch { /* URL inválida: se ignora */ }
  }
  return hosts;
}

/** Fotos de producto servidas por la propia tienda desde /public/productos (p. ej. /productos/slug/01.webp). */
export const LOCAL_PRODUCT_IMAGE_RE = /^\/productos\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|jpg|jpeg|png)$/;

export function isAllowedImageUrl(value: string): boolean {
  if (LOCAL_PRODUCT_IMAGE_RE.test(value)) return true;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && allowedImageHosts().includes(u.hostname);
  } catch {
    return false;
  }
}

const SIGNATURES: { mime: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/webp", ext: "webp", test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
];

/** Detecta el tipo REAL por los primeros bytes (no confía en el nombre ni en el Content-Type del cliente). */
export function detectImageType(bytes: Uint8Array): { mime: string; ext: string } | null {
  const hit = SIGNATURES.find((s) => s.test(bytes));
  return hit ? { mime: hit.mime, ext: hit.ext } : null;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

/** Comprobantes de pago: JPG, PNG o PDF validados por su contenido (nunca SVG/HTML). */
export function detectProofType(bytes: Uint8Array): { mime: string; ext: string } | null {
  const img = detectImageType(bytes);
  if (img && img.mime !== "image/webp") return img;
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d; // %PDF-
  return isPdf ? { mime: "application/pdf", ext: "pdf" } : null;
}
