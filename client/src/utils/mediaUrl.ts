/** Real files under server/uploads — used as stable placeholders when a listing has no photo. */
const PLACEHOLDER_UPLOADS = [
  "9c0fe389-9b82-449a-bd16-a604f1887b96.jpg",
  "88e02055-7f3c-49a9-a89c-0ee1a0e23314.jpg",
  "2663995a-fa90-4722-a5ed-84acfbdf199a.jpg",
  "742a91cb-4fc1-487d-a943-419a5c525209.jpg",
  "f1c54d2c-be57-44cd-802a-2e75538b931c.jpg",
  "0a09f5a2-e175-4eee-81d9-7e0d06eebd56.jpg",
  "376a52bd-629f-4bdd-b39b-9f934c6edacc.jpg",
  "93d2c303-bfdc-4640-9a53-d55d132098ea.jpg",
  "c2eea313-1e38-4dc0-b3e3-2b8ba2e0cfbc.jpg",
  "6695aeeb-4c38-4629-a9dc-6f4339208f9e.jpg",
  "05f4c79f-d964-4c5c-81c2-90a364004634.jpg",
  "ce690038-39db-4810-a955-2e87f5be1e85.jpg",
  "12e4b0e5-e843-4f59-b496-f7a5bbe0e823.jpg",
  "17172c67-06ec-4ea7-a97c-414fcf08c6c4.jpg",
  "3c595333-acc1-44b9-93b6-697b148a20ff.png",
] as const;

export function apiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(
    /\/$/,
    "",
  );
}

export function isUnusableMediaPath(path?: string | null): boolean {
  if (!path || !path.trim()) return true;
  const lower = path.toLowerCase();
  return (
    lower.includes("example.com") ||
    lower.includes("placeholder") ||
    lower.includes("via.placeholder")
  );
}

export function resolveMediaUrl(path?: string | null): string {
  if (!path || isUnusableMediaPath(path)) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  const base = apiBaseUrl();
  if (path.startsWith("/")) {
    return `${base}${path}`;
  }
  return `${base}/uploads/${path.replace(/^uploads\//i, "")}`;
}

function hashString(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getPlaceholderCoverUrl(seed: string): string {
  const file =
    PLACEHOLDER_UPLOADS[hashString(seed) % PLACEHOLDER_UPLOADS.length];
  return resolveMediaUrl(`/uploads/${file}`);
}

/** Cover image for cards / chat — real upload first, else deterministic placeholder. */
export function getListingCover(
  images?: string[] | null,
  seed?: string,
): string | undefined {
  for (const raw of images ?? []) {
    if (isUnusableMediaPath(raw)) continue;
    const url = resolveMediaUrl(raw);
    if (url) return url;
  }
  if (seed) return getPlaceholderCoverUrl(seed);
  return undefined;
}

/** All gallery URLs for product detail; falls back to one placeholder when empty. */
export function getListingGalleryUrls(
  images: string[] | undefined | null,
  seed: string,
): string[] {
  const urls = (images ?? [])
    .filter((raw) => !isUnusableMediaPath(raw))
    .map((raw) => resolveMediaUrl(raw))
    .filter(Boolean);
  if (urls.length > 0) return urls;
  return [getPlaceholderCoverUrl(seed)];
}