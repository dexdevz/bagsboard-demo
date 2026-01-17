// /lib/types.ts

/**
 * Claim status derived from fee analysis
 */
export type ClaimStatus = 'CLAIMED' | 'PARTIAL' | 'UNCLAIMED' | 'UNKNOWN';

/**
 * Fee data for a token
 */
export interface FeeData {
  lifetime: number | null;  // Total fees generated (SOL)
  claimed: number | null;   // Fees already claimed (SOL)
  unclaimed: number | null; // Fees available to claim (SOL)
}

/**
 * Creator information
 */
export interface CreatorInfo {
  wallet: string | null;
  username: string | null;
  pfp: string | null;
  royaltyBps: number | null;
}

/**
 * Last claim data
 */
export interface LastClaimData {
  timestamp: string | null;
  signature: string | null;
}

/**
 * Individual claim event
 */
export interface ClaimEvent {
  wallet: string;
  amount: number;      // Amount in SOL
  signature: string;
  timestamp: string;   // ISO 8601
  isCreator?: boolean; // Whether claimer is the creator
}

/**
 * Explorer links
 */
export interface ExplorerLinks {
  mint: string;
  creator: string | null;
  tx: string | null;
}

/**
 * Token status item (for list views)
 */
export interface TokenStatusItem {
  mint: string;
  label: string | null;
  creator: CreatorInfo;
  fees: FeeData;
  lastClaim: LastClaimData;
  status: ClaimStatus;
  links: {
    explorer: ExplorerLinks;
  };
  errors?: string[];
}

/**
 * Token detail item (for detail views)
 */
export interface TokenDetailItem extends TokenStatusItem {
  recentClaims: ClaimEvent[];
}

/**
 * API response for /api/token/[mint]
 */
export interface TokenDetailResponse extends TokenDetailItem {
  updatedAt: string;
}

/**
 * API response for /api/status
 */
export interface StatusResponse {
  configured: boolean;
  apiKeySet: boolean;
}

// ============================================
// Bags API Response Types (for reference)
// ============================================

export interface BagsLifetimeFeesResponse {
  success: boolean;
  response: string; // lamports as string
}

export interface BagsCreatorResponse {
  success: boolean;
  response: {
    wallet: string;
    username?: string;
    providerUsername?: string;
    pfp?: string;
    royaltyBps?: number;
    isCreator?: boolean;
  }[];
}

export interface BagsClaimStatsResponse {
  success: boolean;
  response: {
    wallet: string;
    totalClaimed: string; // lamports as string
    isCreator?: boolean;
  }[];
}

export interface BagsClaimEvent {
  wallet: string;
  isCreator: boolean;
  amount: string;      // lamports as string
  signature: string;
  timestamp: string;   // ISO 8601
}

export interface BagsClaimEventsResponse {
  success: boolean;
  response: BagsClaimEvent[];
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}
