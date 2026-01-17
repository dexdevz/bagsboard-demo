// /app/api/status/route.ts

/**
 * Status API - Simple health check
 */

import { NextResponse } from 'next/server';
import { isConfigured } from '@/lib/bags';

export const dynamic = 'force-dynamic';

export async function GET() {
  const configured = isConfigured();
  
  return NextResponse.json({
    ok: configured,
    message: configured 
      ? 'API configured and ready'
      : 'BAGS_API_KEY not set',
    timestamp: new Date().toISOString(),
  });
}
