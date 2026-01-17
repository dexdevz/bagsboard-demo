// /app/api/search/route.ts

/**
 * Token Search API
 * Uses DexScreener to search tokens
 * Only returns Solana tokens ending with "BAGS"
 */

import { NextRequest, NextResponse } from 'next/server';
import { searchTokens } from '@/lib/dexscreener';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query || query.trim().length === 0) {
    return NextResponse.json({
      query: '',
      results: [],
      message: 'Please enter a search query',
    });
  }

  const trimmed = query.trim();

  // Minimum 2 characters for ticker search
  if (trimmed.length < 2 && trimmed.length < 32) {
    return NextResponse.json({
      query: trimmed,
      results: [],
      message: 'Enter at least 2 characters to search',
    });
  }

  console.log(`[API /search] Query: ${trimmed}`);

  try {
    const results = await searchTokens(trimmed);

    return NextResponse.json({
      query: trimmed,
      results,
      count: results.length,
    });
  } catch (error) {
    console.error('[API /search] Error:', error);
    return NextResponse.json(
      {
        query: trimmed,
        results: [],
        error: 'Search failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
