// /app/api/token/[mint]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getTokenData, isConfigured } from '@/lib/bags';
import { computeStatus } from '@/lib/normalize';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ mint: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { mint } = await params;

  if (!isConfigured()) {
    return NextResponse.json(
      { error: 'API not configured', message: 'BAGS_API_KEY is not set' },
      { status: 500 }
    );
  }

  // Validate mint format (basic check)
  if (!mint || mint.length < 32 || mint.length > 50) {
    return NextResponse.json(
      { error: 'Invalid mint address' },
      { status: 400 }
    );
  }

  console.log(`[API /token/${mint}] Fetching token details`);

  try {
    const data = await getTokenData(mint);
    
    // Compute status from fees
    const status = computeStatus(data.fees);

    const response = {
      mint,
      creator: data.creator,
      royaltyEarners: data.royaltyEarners,
      fees: data.fees,
      lastClaim: data.lastClaim,
      recentClaims: data.recentClaims,
      status,
      errors: data.errors.length > 0 ? data.errors : undefined,
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error(`[API /token/${mint}] Error:`, error);
    return NextResponse.json(
      {
        error: 'Failed to fetch token data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
