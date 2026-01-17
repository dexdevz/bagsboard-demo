// /lib/dexscreener.ts

/**
 * DexScreener API Integration
 * 
 * Endpoints:
 * - GET /latest/dex/tokens/{address} - Get token by CA
 * - GET /latest/dex/search?q={query} - Search by name/ticker
 * 
 * All results filtered to only include CAs ending with "BAGS"
 */

const DEXSCREENER_API = 'https://api.dexscreener.com/latest/dex';

export interface DexToken {
  chainId: string;
  address: string;       // CA
  name: string;
  symbol: string;        // Ticker
  priceUsd: string | null;
  priceChange24h: number | null;
  volume24h: number | null;
  liquidity: number | null;
  marketCap: number | null;
  fdv: number | null;
  pairAddress: string | null;
  imageUrl: string | null;
  url: string;           // DexScreener URL
  createdAt: number | null;
}

interface DexScreenerPair {
  chainId: string;
  dexId: string;
  url: string;
  pairAddress: string;
  baseToken: {
    address: string;
    name: string;
    symbol: string;
  };
  quoteToken: {
    address: string;
    name: string;
    symbol: string;
  };
  priceNative: string;
  priceUsd: string;
  txns: {
    h24: { buys: number; sells: number };
  };
  volume: {
    h24: number;
  };
  priceChange: {
    h24: number;
  };
  liquidity: {
    usd: number;
  };
  fdv: number;
  marketCap: number;
  pairCreatedAt: number;
  info?: {
    imageUrl?: string;
  };
}

interface DexScreenerResponse {
  pairs?: DexScreenerPair[];
}

/**
 * Check if CA ends with "BAGS"
 */
function isBagsToken(address: string): boolean {
  return address.toUpperCase().endsWith('BAGS');
}

/**
 * Convert DexScreener pair to our token format
 */
function pairToToken(pair: DexScreenerPair): DexToken {
  return {
    chainId: pair.chainId,
    address: pair.baseToken.address,
    name: pair.baseToken.name,
    symbol: pair.baseToken.symbol,
    priceUsd: pair.priceUsd || null,
    priceChange24h: pair.priceChange?.h24 || null,
    volume24h: pair.volume?.h24 || null,
    liquidity: pair.liquidity?.usd || null,
    marketCap: pair.marketCap || null,
    fdv: pair.fdv || null,
    pairAddress: pair.pairAddress,
    imageUrl: pair.info?.imageUrl || null,
    url: pair.url,
    createdAt: pair.pairCreatedAt || null,
  };
}

/**
 * Search tokens by CA or ticker
 * Returns only Solana tokens ending with "BAGS"
 */
export async function searchTokens(query: string): Promise<DexToken[]> {
  const trimmed = query.trim();
  
  if (!trimmed) return [];

  console.log(`[DexScreener] Searching: ${trimmed}`);

  try {
    // If query looks like a CA (32+ chars), search by token address
    if (trimmed.length >= 32) {
      // Check if it ends with BAGS before even fetching
      if (!isBagsToken(trimmed)) {
        console.log(`[DexScreener] CA doesn't end with BAGS, skipping`);
        return [];
      }
      
      const response = await fetch(`${DEXSCREENER_API}/tokens/${trimmed}`, {
        headers: { 'Accept': 'application/json' },
      });

      if (!response.ok) {
        console.error(`[DexScreener] HTTP ${response.status}`);
        return [];
      }

      const data: DexScreenerResponse = await response.json();
      
      if (!data.pairs || data.pairs.length === 0) {
        console.log(`[DexScreener] No pairs found for CA`);
        return [];
      }

      // Filter for Solana only and BAGS tokens
      const solanaBAGS = data.pairs
        .filter(p => p.chainId === 'solana' && isBagsToken(p.baseToken.address))
        .map(pairToToken);

      // Deduplicate by address
      const unique = Array.from(
        new Map(solanaBAGS.map(t => [t.address, t])).values()
      );

      console.log(`[DexScreener] Found ${unique.length} BAGS tokens by CA`);
      return unique;
    }

    // Otherwise, search by name/ticker
    const response = await fetch(`${DEXSCREENER_API}/search?q=${encodeURIComponent(trimmed)}`, {
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) {
      console.error(`[DexScreener] HTTP ${response.status}`);
      return [];
    }

    const data: DexScreenerResponse = await response.json();

    if (!data.pairs || data.pairs.length === 0) {
      console.log(`[DexScreener] No pairs found for search`);
      return [];
    }

    // Filter for Solana only and BAGS tokens
    const solanaBAGS = data.pairs
      .filter(p => p.chainId === 'solana' && isBagsToken(p.baseToken.address))
      .map(pairToToken);

    // Deduplicate by address
    const unique = Array.from(
      new Map(solanaBAGS.map(t => [t.address, t])).values()
    );

    // Sort by market cap (highest first)
    unique.sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));

    console.log(`[DexScreener] Found ${unique.length} BAGS tokens by search`);
    return unique.slice(0, 20); // Limit to 20 results

  } catch (error) {
    console.error('[DexScreener] Error:', error);
    return [];
  }
}

/**
 * Get single token by CA
 * Returns null if not a BAGS token
 */
export async function getTokenByCA(ca: string): Promise<DexToken | null> {
  if (!isBagsToken(ca)) {
    return null;
  }

  const results = await searchTokens(ca);
  return results.find(t => t.address === ca) || null;
}
