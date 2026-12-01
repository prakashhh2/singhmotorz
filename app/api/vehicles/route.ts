import { NextResponse } from 'next/server';
import { getPublishedVehicles } from '@/lib/public-vehicles';

export async function GET() {
  try {
    return NextResponse.json(await getPublishedVehicles(), {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    console.error('Public inventory request failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Inventory is temporarily unavailable.' }, { status: 503 });
  }
}
