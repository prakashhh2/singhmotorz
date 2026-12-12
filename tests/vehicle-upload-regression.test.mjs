import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('vehicle upload signing is staff-only and does not proxy binary files', () => {
  const signRoute = read('app/api/admin/uploads/sign/route.ts');
  assert.match(signRoute, /isTrustedMutationOrigin/);
  assert.match(signRoute, /requireStaffContext/);
  assert.match(signRoute, /createSignedUploadUrl/);
  assert.match(signRoute, /vehicle_upload_sessions/);
  assert.doesNotMatch(signRoute, /formData\(\)/);
  assert.doesNotMatch(signRoute, /arrayBuffer\(\)/);
});

test('vehicle photo attachment verifies the signed session and stored object', () => {
  const photoRoute = read('app/api/admin/vehicles/[id]/photos/route.ts');
  assert.match(photoRoute, /staff_user_id/);
  assert.match(photoRoute, /status', 'Pending'/);
  assert.match(photoRoute, /expires_at/);
  assert.match(photoRoute, /expected_size/);
  assert.match(photoRoute, /storage\.from\(bucket\)\.list/);
  assert.doesNotMatch(photoRoute, /request\.formData\(\)/);
});

test('browser image pipeline handles iPhone formats and storage limits', () => {
  const processor = read('lib/vehicle-image-processing.ts');
  const migration = read('supabase/migrations/202612120010_vehicle_upload_sessions.sql');
  assert.match(processor, /heic-to\/next/);
  assert.match(processor, /imageOrientation: 'from-image'/);
  assert.match(processor, /MAX_VEHICLE_IMAGE_DIMENSION = 1920/);
  assert.match(processor, /MAX_VEHICLE_IMAGE_BYTES = 1024 \* 1024/);
  assert.match(processor, /canvas\.toBlob/);
  assert.match(migration, /content_type in \('image\/webp', 'image\/jpeg'\)/);
  assert.match(migration, /expected_size <= 1048576/);
  assert.match(migration, /expires_at/);
});

test('vehicle editor uses signed uploads and keeps existing photo controls', () => {
  const uploader = read('components/VehiclePhotoUploader.tsx');
  const client = read('lib/vehicle-upload-client.ts');
  const editor = read('components/AdminVehicleManager.tsx');
  assert.match(uploader, /Drop vehicle photos here/);
  assert.match(uploader, /Retry/);
  assert.match(uploader, /Move photo earlier/);
  assert.match(client, /uploadToSignedUrl/);
  assert.match(editor, /VehiclePhotoUploader/);
  assert.match(editor, /Saving vehicle and photos/);
});
