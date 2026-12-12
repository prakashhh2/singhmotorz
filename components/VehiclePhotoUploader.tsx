'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Image from 'next/image';
import { CheckCircle2, ImagePlus, LoaderCircle, RefreshCw, Star, Trash2, UploadCloud, X } from 'lucide-react';
import { processVehicleImage, validateVehicleImageFile, type ImageProcessingStage } from '@/lib/vehicle-image-processing';
import { attachVehicleUploads, signVehicleUpload, uploadToSignedVehiclePath } from '@/lib/vehicle-upload-client';

type PhotoRecord = { id: string; publicUrl: string; sortOrder: number };
type UploadStatus = 'queued' | 'processing' | 'uploading' | 'uploaded' | 'failed';
type UploadItem = { id: string; file: File; originalName: string; previewUrl: string; originalSize: number; optimizedSize?: number; status: UploadStatus; message: string; sessionId?: string; isCover: boolean };
export type VehiclePhotoUploaderHandle = { hasQueuedFiles: () => boolean; upload: (vehicleId: string) => Promise<void> };

function formatBytes(bytes?: number) { if (!bytes) return '—'; return `${Math.max(1, Math.round(bytes / 1024))} KB`; }
function stageLabel(stage: ImageProcessingStage) { return stage === 'converting' ? 'Converting HEIC…' : stage === 'optimizing' ? 'Optimizing image…' : 'Preparing image…'; }

const VehiclePhotoUploader = forwardRef<VehiclePhotoUploaderHandle, { vehicleId?: string; photoRecords: PhotoRecord[]; onPhotoRecordsChange: (photos: PhotoRecord[]) => void }>(function VehiclePhotoUploader({ vehicleId, photoRecords, onPhotoRecordsChange }, ref) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const previewUrls = useRef(new Set<string>());

  useEffect(() => () => { previewUrls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);

  function updateItem(id: string, update: Partial<UploadItem>) { setItems((current) => current.map((item) => item.id === id ? { ...item, ...update } : item)); }

  async function addFiles(fileList: FileList | File[]) {
    setError('');
    const selected = Array.from(fileList).slice(0, 20 - items.length);
    const next: UploadItem[] = [];
    for (const file of selected) {
      const id = crypto.randomUUID();
      try {
        await validateVehicleImageFile(file);
        const previewUrl = URL.createObjectURL(file);
        previewUrls.current.add(previewUrl);
        next.push({ id, file, originalName: file.name, previewUrl, originalSize: file.size, status: 'queued', message: 'Ready to process', isCover: photoRecords.length === 0 && next.length === 0 });
      } catch (fileError) {
        setError(fileError instanceof Error ? fileError.message : 'One of the selected files is unsupported.');
      }
    }
    if (next.length) setItems((current) => [...current, ...next]);
  }

  async function upload(vehicleIdToUse: string) {
    const uploaded: Array<{ sessionId: string; isCover: boolean }> = [];
    for (const item of items) {
      if (item.status === 'uploaded' && item.sessionId) { uploaded.push({ sessionId: item.sessionId, isCover: item.isCover }); continue; }
      try {
        updateItem(item.id, { status: 'processing', message: 'Preparing image…' });
        const processed = await processVehicleImage(item.file, (stage) => updateItem(item.id, { status: 'processing', message: stageLabel(stage) }));
        if (item.previewUrl !== '') { URL.revokeObjectURL(item.previewUrl); previewUrls.current.delete(item.previewUrl); }
        const optimizedPreview = URL.createObjectURL(processed.file);
        previewUrls.current.add(optimizedPreview);
        updateItem(item.id, { file: processed.file, previewUrl: optimizedPreview, optimizedSize: processed.optimizedSize, status: 'uploading', message: 'Uploading…' });
        const signed = await signVehicleUpload(vehicleIdToUse, processed.file);
        await uploadToSignedVehiclePath(signed, processed.file);
        updateItem(item.id, { status: 'uploaded', message: 'Upload complete', sessionId: signed.sessionId });
        uploaded.push({ sessionId: signed.sessionId, isCover: item.isCover });
      } catch (uploadError) {
        updateItem(item.id, { status: 'failed', message: uploadError instanceof Error ? uploadError.message : 'Upload failed. Retry.' });
        throw uploadError;
      }
    }
    if (uploaded.length) {
      const attached = await attachVehicleUploads(vehicleIdToUse, uploaded) as Array<{ id: string; public_url: string; sort_order: number }>;
      onPhotoRecordsChange([
        ...photoRecords,
        ...attached.map((photo) => ({ id: photo.id, publicUrl: photo.public_url, sortOrder: photo.sort_order })),
      ].sort((a, b) => a.sortOrder - b.sortOrder));
      items.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
        previewUrls.current.delete(item.previewUrl);
      });
      setItems([]);
    }
  }

  useImperativeHandle(ref, () => ({ hasQueuedFiles: () => items.length > 0, upload }));

  async function removeExisting(photo: PhotoRecord) {
    if (!vehicleId) return;
    const response = await fetch(`/api/admin/vehicles/${vehicleId}/photos`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: photo.id }) });
    if (!response.ok) { setError('Unable to remove this photo.'); return; }
    onPhotoRecordsChange(photoRecords.filter((item) => item.id !== photo.id));
  }

  async function moveExisting(index: number, direction: -1 | 1) {
    if (!vehicleId) return;
    const next = [...photoRecords];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const response = await fetch(`/api/admin/vehicles/${vehicleId}/photos`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photos: next.map((photo) => ({ id: photo.id })) }) });
    if (!response.ok) { setError('Unable to reorder photos.'); return; }
    onPhotoRecordsChange(next.map((photo, sortOrder) => ({ ...photo, sortOrder })));
  }

  function removeQueued(item: UploadItem) {
    URL.revokeObjectURL(item.previewUrl);
    previewUrls.current.delete(item.previewUrl);
    setItems((current) => current.filter((entry) => entry.id !== item.id));
  }

  return <section className="vehicle-photo-uploader"><div className={`photo-dropzone${dragging ? ' is-dragging' : ''}`} onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); void addFiles(event.dataTransfer.files); }}><UploadCloud size={25} aria-hidden="true" /><strong>Drop vehicle photos here</strong><span>or</span><label className="button button-light photo-browse"><ImagePlus size={15} /> Browse photos<input type="file" accept="image/*,.heic,.heif" multiple onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.currentTarget.value = ''; }} /></label><small>JPEG, PNG, WebP, HEIC, or HEIF · processed to WebP/JPEG · max 1 MB each</small></div>{error && <p className="admin-error" role="alert">{error}</p>}{(photoRecords.length > 0 || items.length > 0) && <div className="photo-upload-grid">{photoRecords.map((photo, index) => <article className="photo-upload-item" key={photo.id}><Image src={photo.publicUrl} alt="Vehicle photo" width={400} height={300} unoptimized /><span className="photo-upload-badge"><Star size={12} fill="currentColor" /> {index === 0 ? 'Cover' : `Photo ${index + 1}`}</span><div className="photo-upload-actions"><button type="button" className="icon-button" onClick={() => moveExisting(index, -1)} disabled={!vehicleId || index === 0} aria-label="Move photo earlier">←</button><button type="button" className="icon-button" onClick={() => moveExisting(index, 1)} disabled={!vehicleId || index === photoRecords.length - 1} aria-label="Move photo later">→</button><button type="button" className="icon-button" onClick={() => removeExisting(photo)} disabled={!vehicleId} aria-label="Remove photo"><Trash2 size={14} /></button></div></article>)}{items.map((item) => <article className={`photo-upload-item${item.status === 'failed' ? ' has-error' : ''}`} key={item.id}><Image src={item.previewUrl} alt={item.originalName} width={400} height={300} unoptimized /><span className={`photo-upload-status ${item.status}`}>{item.status === 'uploaded' ? <CheckCircle2 size={13} /> : item.status === 'processing' || item.status === 'uploading' ? <LoaderCircle className="photo-spin" size={13} /> : item.status === 'failed' ? <X size={13} /> : null} {item.message}</span><div className="photo-upload-meta">{formatBytes(item.originalSize)}{item.optimizedSize ? ` → ${formatBytes(item.optimizedSize)}` : ''}</div><label className="photo-cover-choice"><input type="radio" name="new-cover-photo" checked={item.isCover} onChange={() => setItems((current) => current.map((entry) => ({ ...entry, isCover: entry.id === item.id })))} /> Cover photo</label><div className="photo-upload-actions"><button type="button" className="icon-button" onClick={() => removeQueued(item)} aria-label={`Remove ${item.originalName}`}><Trash2 size={14} /></button>{item.status === 'failed' && <button type="button" className="icon-button" onClick={() => updateItem(item.id, { status: 'queued', message: 'Ready to retry' })} aria-label={`Retry ${item.originalName}`}><RefreshCw size={14} /></button>}</div></article>)}</div>}</section>;
});

VehiclePhotoUploader.displayName = 'VehiclePhotoUploader';
export default VehiclePhotoUploader;
