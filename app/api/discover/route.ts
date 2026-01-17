// /app/api/discover/route.ts

/**
 * Token Discovery API
 * 
 * Discovers ALL Bags.fm tokens by querying the Fee Share program on-chain.
 * Uses getProgramAccounts() - completely FREE, no extra API keys needed!
 * 
 * Programs:
 * - Fee Share V2: FEE2tBhCKAt7shrod19QttSVREUYPiyMzoku1mL1gqVK
 * - Fee Share V1: FEESngU3nYjjgVbNSrGZHgCLfTCkykUFgew1XdPU3aX1
 */

import { NextResponse } from 'next/server';
import { discoverBagsTokens, BAGS_FEE_SHARE_V2, BAGS_FEE_SHARE_V1 } from '@/lib/discovery';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  const startTime = Date.now();

  console.log('[API /discover] Starting on-chain token discovery...');

  try {
    const tokens = await discoverBagsTokens();

    const elapsed = Date.now() - startTime;
    console.log(`[API /discover] Completed in ${elapsed}ms - Found ${tokens.length} tokens`);

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      method: 'getProgramAccounts (FREE)',
      programs: {
        feeShareV2: BAGS_FEE_SHARE_V2,
        feeShareV1: BAGS_FEE_SHARE_V1,
      },
      total: tokens.length,
      tokens: tokens.map(t => t.mint), // Just return mints for this endpoint
      elapsed: `${elapsed}ms`,
    });
  } catch (error) {
    console.error('[API /discover] Error:', error);
    return NextResponse.json(
      {
        error: 'Discovery failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        hint: 'The public Solana RPC may be rate-limited. Set SOLANA_RPC_URL for better performance.',
      },
      { status: 500 }
    );
  }
}
