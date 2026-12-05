/**
 * Ask Cloudinary for a compressed copy sized for where the image is shown: modern format
 * (WebP/AVIF), automatic quality, and no wider than `width`. Product photos are uploaded straight
 * from a camera, so the originals run to several MB; the shop page was loading a 5 MB tilapia
 * photo into a card a few hundred pixels wide. Non-Cloudinary URLs are returned unchanged.
 */
export function optimizeImage(url: string | null | undefined, width = 800): string | undefined {
  if (!url) return undefined;
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  const [head, tail] = url.split(marker);
  // Already carries a transformation (e.g. "f_auto,..."); leave it alone.
  if (/^[a-z]{1,3}_[^/]*\//.test(tail)) return url;
  return `${head}${marker}f_auto,q_auto,c_limit,w_${width}/${tail}`;
}
