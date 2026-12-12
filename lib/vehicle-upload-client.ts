'use client';

import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type SignedUpload = { sessionId: string; path: string; token: string; contentType: string };

async function responseMessage(response: Response, fallback: string) {
  try { return (await response.json()).error || fallback; } catch { return fallback; }
}

export async function signVehicleUpload(vehicleId: string, file: File): Promise<SignedUpload> {
  const response = await fetch('/api/admin/uploads/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vehicleId, contentType: file.type, size: file.size }) });
  if (!response.ok) throw new Error(await responseMessage(response, 'Unable to prepare the image upload.'));
  return response.json();
}

export async function uploadToSignedVehiclePath(upload: SignedUpload, file: File) {
  const { error } = await createSupabaseBrowserClient().storage.from('vehicle-photos').uploadToSignedUrl(upload.path, upload.token, file, { contentType: upload.contentType, cacheControl: '31536000', upsert: false });
  if (error) throw new Error('The image upload failed. Please retry.');
}

export async function attachVehicleUploads(vehicleId: string, uploads: Array<{ sessionId: string; isCover: boolean }>) {
  const response = await fetch(`/api/admin/vehicles/${vehicleId}/photos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uploads, coverSessionId: uploads.find((upload) => upload.isCover)?.sessionId }) });
  if (!response.ok) throw new Error(await responseMessage(response, 'The images uploaded but could not be attached to the vehicle.'));
  return response.json();
}
