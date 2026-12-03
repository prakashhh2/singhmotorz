import { NextResponse } from 'next/server';

export function apiFailure(label: string, error: unknown, status = 503) {
  console.error(`${label}:`, error instanceof Error ? error.message : error);
  return NextResponse.json({ error: 'Unable to complete that request right now.' }, { status });
}
