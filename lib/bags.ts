// /lib/bags.ts

/**
 * Bags.fm API Adapter
 * 
 * Base URL: https://public-api-v2.bags.fm/api/v1/
 * 
 * Endpoints:
 * - GET /token-launch/lifetime-fees?tokenMint={MINT} → { success, response: string (lamports) }
 * - GET /token-launch/creator/v3?tokenMint={MINT} → { success, response: Creator[] }
 * - GET /token-launch/claim-stats?tokenMint={MINT} → { success, response: ClaimStats[] }
 * - GET /fee-share/token/claim-events?tokenMint={MINT}&mode=offset&limit=100&offset=0 → { success, response: ClaimEvent[] }
 */

import {
  CreatorInfo,
  FeeData,
  LastClaimData,
  ClaimEvent,
} from './types';
import { cacheKey, getCached, setCache, CACHE_TTL } from './cache';

const BAGS_API_BASE = process.env.BAGS_API_BASE || 'https://public-api-v2.bags.fm/api/v1';
const REQUEST_TIMEOUT = 15000; // 15 seconds

// Convert lamports (bigint or string) to SOL
function lamportsToSol(lamports: bigint | string | number): number {
  const value = typeof lamports === 'bigint' ? lamports : BigInt(lamports || '0');
  return Number(value) / 1e9;
}

function getApiKey(): string | null {
  return process.env.BAGS_API_KEY || null;
}

function getHeaders(): HeadersInit {
  const apiKey = getApiKey();
  const headers: HeadersInit = { 
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  if (apiKey) headers['x-api-key'] = apiKey;
  return headers;
}

// Generic API response wrapper
interface BagsApiResponse<T> {
  success: boolean;
  response?: T;
  error?: string;
}

async function fetchBagsApi<T>(endpoint: string): Promise<BagsApiResponse<T>> {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error('[BagsAPI] No API key configured');
    return { success: false, error: 'No API key' };
  }

  const url = `${BAGS_API_BASE}${endpoint}`;
  console.log(`[BagsAPI] Fetching: ${url}`);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(),
      cache: 'no-store',
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const text = await response.text();
    console.log(`[BagsAPI] Response status: ${response.status}, length: ${text.length}`);

    if (!response.ok) {
      console.error(`[BagsAPI] HTTP ${response.status} for ${endpoint}`);
      return { success: false, error: `HTTP ${response.status}` };
    }

    if (!text || text.trim() === '') {
      console.error(`[BagsAPI] Empty response for ${endpoint}`);
      return { success: false, error: 'Empty response' };
    }

    try {
      const json = JSON.parse(text) as BagsApiResponse<T>;
      console.log(`[BagsAPI] Parsed response success: ${json.success}`);
      return json;
    } catch (parseError) {
      console.error(`[BagsAPI] JSON parse error for ${endpoint}:`, text.substring(0, 200));
      return { success: false, error: 'JSON parse error' };
    }
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        console.error(`[BagsAPI] Timeout for ${endpoint}`);
        return { success: false, error: 'Timeout' };
      }
      console.error(`[BagsAPI] Error for ${endpoint}:`, error.message);
      return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown error' };
  }
}

// ============================================
// API Response Types (from official docs)
// ============================================

// Lifetime fees returns a string of lamports
type LifetimeFeesResponse = string;

// Creator response from /token-launch/creator/v3
// Per docs: isCreator, provider, providerUsername, username, wallet, pfp, royaltyBps
interface CreatorResponseItem {
  isCreator?: boolean;
  provider?: string;           // twitter, tiktok, kick, github, etc.
  providerUsername?: string;   // Username on the provider platform (prefer this)
  username?: string;           // Bags internal username
  wallet: string;
  pfp?: string;
  royaltyBps?: number;         // Royalty in basis points (divide by 100 for %)
}

// Claim stats - totalClaimed is a string of lamports
interface ClaimStatsRow {
  wallet: string;
  totalClaimed: string;
  isCreator?: boolean;
}

// Claim event from API (per docs)
interface ClaimEventItem {
  wallet: string;
  isCreator: boolean;
  amount: string; // lamports as string
  signature: string;
  timestamp: string; // ISO 8601
}

// Extended creator info with provider details
export interface ExtendedCreatorInfo extends CreatorInfo {
  provider?: string | null;
  royaltyPercent?: number | null;
  profileUrl?: string | null;
}

// ============================================
// API Functions
// ============================================

/**
 * GET /token-launch/lifetime-fees?tokenMint={MINT}
 * Returns string of lamports
 */
export async function getLifetimeFees(mint: string): Promise<bigint | null> {
  const key = cacheKey('lifetime-fees', mint);
  const cached = getCached<string>(key);
  if (cached !== null) return BigInt(cached);

  const data = await fetchBagsApi<LifetimeFeesResponse>(
    `/token-launch/lifetime-fees?tokenMint=${mint}`
  );

  if (!data.success || data.response === undefined) {
    console.log(`[BagsAPI] No lifetime fees data for ${mint}`);
    return null;
  }

  const lamportsStr = data.response;
  console.log(`[BagsAPI] Lifetime fees (lamports): ${lamportsStr}`);
  
  setCache(key, lamportsStr, CACHE_TTL.FEE_STATS);
  return BigInt(lamportsStr || '0');
}

/**
 * Build profile URL based on provider
 */
function buildProfileUrl(provider: string | undefined, username: string | undefined): string | null {
  if (!username) return null;
  
  switch (provider?.toLowerCase()) {
    case 'twitter':
    case 'x':
      return `https://x.com/${username}`;
    case 'tiktok':
      return `https://tiktok.com/@${username}`;
    case 'kick':
      return `https://kick.com/${username}`;
    case 'github':
      return `https://github.com/${username}`;
    default:
      // Default to bags.fm profile
      return `https://bags.fm/${username}`;
  }
}

/**
 * GET /token-launch/creator/v3?tokenMint={MINT}
 * Returns array of creators/deployers
 * 
 * Per docs:
 * - isCreator: identifies the primary token creator
 * - provider: social/login provider (twitter, tiktok, kick, github)
 * - providerUsername: username on the provider platform (prefer this)
 * - username: Bags internal username
 * - wallet: wallet address
 * - pfp: profile image URL
 * - royaltyBps: royalty in basis points (divide by 100 for %)
 */
export async function getCreatorInfo(mint: string): Promise<{
  creator: ExtendedCreatorInfo;
  royaltyEarners: ExtendedCreatorInfo[];
}> {
  const key = cacheKey('creator', mint);
  const cached = getCached<{ creator: ExtendedCreatorInfo; royaltyEarners: ExtendedCreatorInfo[] }>(key);
  if (cached !== null) return cached;

  const data = await fetchBagsApi<CreatorResponseItem[]>(
    `/token-launch/creator/v3?tokenMint=${mint}`
  );

  const defaultResult = {
    creator: {
      wallet: null,
      username: null,
      pfp: null,
      royaltyBps: null,
      provider: null,
      royaltyPercent: null,
      profileUrl: null,
    } as ExtendedCreatorInfo,
    royaltyEarners: [] as ExtendedCreatorInfo[],
  };

  if (!data.success || !data.response || !Array.isArray(data.response) || data.response.length === 0) {
    console.log(`[BagsAPI] No creator data for ${mint}`);
    setCache(key, defaultResult, CACHE_TTL.CREATOR_INFO);
    return defaultResult;
  }

  // Find primary creator (isCreator: true)
  const primaryCreator = data.response.find(c => c.isCreator);
  const others = data.response.filter(c => !c.isCreator);
  
  // Map creator response to our format
  const mapCreator = (c: CreatorResponseItem): ExtendedCreatorInfo => {
    const displayName = c.providerUsername || c.username || null;
    return {
      wallet: c.wallet || null,
      username: displayName,
      pfp: c.pfp || null,
      royaltyBps: c.royaltyBps ?? null,
      provider: c.provider || null,
      royaltyPercent: c.royaltyBps ? c.royaltyBps / 100 : null,
      profileUrl: buildProfileUrl(c.provider, displayName || undefined),
    };
  };

  const result = {
    creator: primaryCreator ? mapCreator(primaryCreator) : defaultResult.creator,
    royaltyEarners: others.map(mapCreator),
  };

  console.log(`[BagsAPI] Creator: @${result.creator.username} (${result.creator.provider})`);
  console.log(`[BagsAPI] Royalty earners: ${result.royaltyEarners.length}`);
  
  setCache(key, result, CACHE_TTL.CREATOR_INFO);
  return result;
}

/**
 * GET /token-launch/claim-stats?tokenMint={MINT}
 * Returns array with totalClaimed as string of lamports
 */
export async function getClaimStats(mint: string): Promise<bigint> {
  const key = cacheKey('claim-stats', mint);
  const cached = getCached<string>(key);
  if (cached !== null) return BigInt(cached);

  const data = await fetchBagsApi<ClaimStatsRow[]>(
    `/token-launch/claim-stats?tokenMint=${mint}`
  );

  if (!data.success || !data.response || !Array.isArray(data.response)) {
    console.log(`[BagsAPI] No claim stats for ${mint}`);
    setCache(key, '0', CACHE_TTL.FEE_STATS);
    return BigInt(0);
  }

  // Sum all totalClaimed (string lamports) using BigInt
  const totalClaimedLamports = data.response.reduce(
    (acc, row) => acc + BigInt(row.totalClaimed || '0'),
    BigInt(0)
  );

  console.log(`[BagsAPI] Total claimed (lamports): ${totalClaimedLamports}`);
  setCache(key, totalClaimedLamports.toString(), CACHE_TTL.FEE_STATS);
  return totalClaimedLamports;
}

/**
 * GET /fee-share/token/claim-events?tokenMint={MINT}&mode=offset&limit=100&offset=0
 * Returns array of claim events
 */
export async function getClaimEvents(mint: string, limit = 100): Promise<ClaimEvent[]> {
  const key = cacheKey('claim-events', mint);
  const cached = getCached<ClaimEvent[]>(key);
  if (cached !== null) return cached;

  const data = await fetchBagsApi<ClaimEventItem[]>(
    `/fee-share/token/claim-events?tokenMint=${mint}&mode=offset&limit=${limit}&offset=0`
  );

  if (!data.success || !data.response || !Array.isArray(data.response)) {
    console.log(`[BagsAPI] No claim events for ${mint}`);
    setCache(key, [], CACHE_TTL.CLAIM_EVENTS);
    return [];
  }

  // Convert to our format, converting lamports to SOL
  const events: ClaimEvent[] = data.response.map((e) => ({
    wallet: e.wallet,
    amount: lamportsToSol(e.amount),
    signature: e.signature,
    timestamp: e.timestamp,
    isCreator: e.isCreator,
  }));

  console.log(`[BagsAPI] Claim events: ${events.length}`);
  setCache(key, events, CACHE_TTL.CLAIM_EVENTS);
  return events;
}

/**
 * Get all token data combined
 */
export async function getTokenData(mint: string): Promise<{
  fees: FeeData;
  creator: ExtendedCreatorInfo;
  royaltyEarners: ExtendedCreatorInfo[];
  lastClaim: LastClaimData;
  recentClaims: ClaimEvent[];
  errors: string[];
}> {
  const errors: string[] = [];

  // Fetch all data in parallel
  const results = await Promise.allSettled([
    getLifetimeFees(mint),
    getClaimStats(mint),
    getCreatorInfo(mint),
    getClaimEvents(mint),
  ]);

  // Extract results
  const lifetimeLamports = results[0].status === 'fulfilled' ? results[0].value : null;
  const claimedLamports = results[1].status === 'fulfilled' ? results[1].value : BigInt(0);
  const creatorData = results[2].status === 'fulfilled' 
    ? results[2].value 
    : { 
        creator: { wallet: null, username: null, pfp: null, royaltyBps: null, provider: null, royaltyPercent: null, profileUrl: null },
        royaltyEarners: []
      };
  const claimEvents = results[3].status === 'fulfilled' ? results[3].value : [];

  // Collect errors
  if (results[0].status === 'rejected') errors.push(`Lifetime fees: ${results[0].reason}`);
  if (results[1].status === 'rejected') errors.push(`Claim stats: ${results[1].reason}`);
  if (results[2].status === 'rejected') errors.push(`Creator: ${results[2].reason}`);
  if (results[3].status === 'rejected') errors.push(`Claim events: ${results[3].reason}`);

  // Calculate unclaimed (in lamports)
  let unclaimedLamports = BigInt(0);
  if (lifetimeLamports !== null) {
    unclaimedLamports = lifetimeLamports > claimedLamports 
      ? lifetimeLamports - claimedLamports 
      : BigInt(0);
  }

  // Convert lamports to SOL for display
  const fees: FeeData = {
    lifetime: lifetimeLamports !== null ? lamportsToSol(lifetimeLamports) : null,
    claimed: lamportsToSol(claimedLamports),
    unclaimed: lifetimeLamports !== null ? lamportsToSol(unclaimedLamports) : null,
  };

  console.log(`[BagsAPI] Fees: lifetime=${fees.lifetime}, claimed=${fees.claimed}, unclaimed=${fees.unclaimed}`);

  // Last claim from most recent event
  const lastClaim: LastClaimData = { timestamp: null, signature: null };
  if (claimEvents.length > 0) {
    const sorted = [...claimEvents].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    lastClaim.timestamp = sorted[0].timestamp;
    lastClaim.signature = sorted[0].signature;
  }

  return {
    fees,
    creator: creatorData.creator,
    royaltyEarners: creatorData.royaltyEarners,
    lastClaim,
    recentClaims: claimEvents,
    errors,
  };
}

export function isConfigured(): boolean {
  return !!getApiKey();
}
