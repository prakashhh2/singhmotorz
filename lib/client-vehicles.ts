import { Vehicle } from './data';

export async function fetchPublicVehicles(): Promise<Vehicle[]> {
  const response = await fetch('/api/vehicles', { cache: 'no-store' });
  if (!response.ok) throw new Error('Unable to load inventory.');
  return await response.json();
}
