const allowedImageHosts = ['images.unsplash.com'];
const maxUploadBytes = 10 * 1024 * 1024;

export function isAllowedImageUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (allowedImageHosts.includes(url.hostname) || url.hostname.endsWith('.supabase.co'));
  } catch { return false; }
}

export function validateImageFile(file: File) {
  if (file.size > maxUploadBytes) return 'Each image must be 10 MB or smaller.';
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) return 'Only JPEG, PNG, WebP, and AVIF images are allowed.';
  return null;
}

export function isTrustedMutationOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const configured = [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_SITE_URL, ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '').split(',')]
    .map((value) => value?.trim()).filter(Boolean);
  return configured.some((value) => { try { return new URL(value as string).origin === origin; } catch { return false; } });
}
