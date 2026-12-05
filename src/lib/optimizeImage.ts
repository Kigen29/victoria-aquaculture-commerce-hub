/**
 * Ask Cloudinary for a compressed copy sized for where the image is shown: modern format
 * (WebP/AVIF), automatic quality, and no wider than `width`. Product photos are uploaded straight
 * from a camera, so the originals run to several MB; the shop page was loading a 5 MB tilapia
 * photo into a card a few hundred pixels wide. Non-Cloudinary URLs are returned unchanged.
 */
export function optimizeImage(url: string | null | undefined, width = 800): string | undefined {
  if (!url) return undefined;
  if (SUPABASE_STORAGE.test(url)) return viaVercel(url, width);
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  const [head, tail] = url.split(marker);
  // Already carries a transformation (e.g. "f_auto,..."); leave it alone.
  if (/^[a-z]{1,3}_[^/]*\//.test(tail)) return url;
  return `${head}${marker}f_auto,q_auto,c_limit,w_${width}/${tail}`;
}

// Product and blog images uploaded to Supabase Storage are originals too (up to ~500 KB each),
// and this project's plan has no Supabase image transforms. On Vercel, send them through
// Vercel's image optimizer, which resizes and re-encodes as WebP/AVIF. Widths must be one of
// "images.sizes" in vercel.json. Local dev has no optimizer, so it gets the original.
const SUPABASE_STORAGE = /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//;
const SIZES = [384, 640, 828, 1080, 1200, 1920];

function viaVercel(url: string, width: number): string {
  if (!import.meta.env.PROD) return url;
  const w = SIZES.find((s) => s >= width) ?? SIZES[SIZES.length - 1];
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;
}
