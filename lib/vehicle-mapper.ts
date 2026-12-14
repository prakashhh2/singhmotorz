import { Vehicle, VehicleDeal, VehicleStatus } from './data';

type DbVehicle = Record<string, unknown> & { vehicle_photos?: Array<Record<string, unknown>> };

export function normalizeVehicleFeatures(value: unknown) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.map((item) => String(item).trim()).filter((item) => {
    const key = item.toLowerCase();
    if (!item || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function mapDbVehicle(row: DbVehicle, includePrivate = false): Vehicle {
  const photos = (row.vehicle_photos || []).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  const images = photos.map((photo) => String(photo.public_url || '')).filter(Boolean);
  const image = String(row.cover_image_url || images[0] || '');
  return {
    id: String(row.id), slug: String(row.slug), year: Number(row.year), make: String(row.make), model: String(row.model), trim: String(row.trim || ''),
    price: Number(row.price), mileage: Number(row.mileage), body: String(row.body_style || ''), status: row.status as VehicleStatus,
    stock: String(row.stock_number || ''), ...(includePrivate && row.vin != null ? { vin: String(row.vin) } : {}), color: String(row.color || ''), image, images: images.length ? images : image ? [image] : [],
    featured: Boolean(row.featured), downPayment: row.down_payment == null ? undefined : Number(row.down_payment),
    description: String(row.description || ''), features: normalizeVehicleFeatures(row.features),
    engine: String(row.engine || ''), transmission: String(row.transmission || ''), drivetrain: String(row.drivetrain || ''), fuelType: String(row.fuel_type || ''),
    mpgCity: row.mpg_city == null ? undefined : Number(row.mpg_city), mpgHighway: row.mpg_highway == null ? undefined : Number(row.mpg_highway),
    createdAt: row.created_at == null ? undefined : String(row.created_at), updatedAt: row.updated_at == null ? undefined : String(row.updated_at),
    ...(row.deal ? { deal: mapDbDeal(row.deal as Record<string, unknown>) } : {}),
    ...(includePrivate ? { photoRecords: photos.map((photo) => ({ id: String(photo.id), publicUrl: String(photo.public_url || ''), sortOrder: Number(photo.sort_order || 0) })) } : {}),
  };
}

export function mapDbDeal(row: Record<string, unknown>): VehicleDeal {
  return {
    id: String(row.id), vehicleId: String(row.vehicle_id), title: String(row.title || ''), description: String(row.description || ''),
    originalPrice: Number(row.original_price), discountedPrice: Number(row.discounted_price), startsAt: String(row.starts_at), expiresAt: String(row.expires_at), featured: Boolean(row.featured),
  };
}
