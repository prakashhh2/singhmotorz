import { toNextJsHandler } from 'better-auth/next-js';
import { NextResponse } from 'next/server';
import { auth, hasValidAuthConfig } from '@/lib/auth';

export const runtime = 'nodejs';

const handlers = toNextJsHandler(auth);

function unavailable() {
  return NextResponse.json({ error: 'Authentication service is not configured.' }, { status: 503 });
}

export const GET = (request: Request) => hasValidAuthConfig() ? handlers.GET(request) : unavailable();
export const POST = (request: Request) => hasValidAuthConfig() ? handlers.POST(request) : unavailable();
export const PATCH = (request: Request) => hasValidAuthConfig() ? handlers.PATCH(request) : unavailable();
export const PUT = (request: Request) => hasValidAuthConfig() ? handlers.PUT(request) : unavailable();
export const DELETE = (request: Request) => hasValidAuthConfig() ? handlers.DELETE(request) : unavailable();
