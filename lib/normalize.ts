// /lib/normalize.ts

/**
 * Normalize and compute derived status
 */

import {
  ClaimStatus,
  FeeData,
  CreatorInfo,
  LastClaimData,
  TokenStatusItem,
  TokenDetailItem,
  ClaimEvent,
  ExplorerLinks,
} from './types';

// Simple item interface (replaces WatchlistItem)
interface TokenItem {
  mint: string;
  label?: string;
}

/**
 * Compute claim status based on fees
 * 
 * Rules:
 * - If lifetimeFees is null → UNKNOWN
 * - If claimedFees === 0 and unclaimedFees > 0 → UNCLAIMED
 * - If claimedFees > 0 and unclaimedFees > 0 → PARTIAL
 * - If claimedFees > 0 and unclaimedFees === 0 → CLAIMED
 * - Else → UNKNOWN
 */
export function computeStatus(fees: FeeData): ClaimStatus {
  const { lifetime, claimed, unclaimed } = fees;

  if (lifetime === null || lifetime === 0) return 'UNKNOWN';

  if (claimed !== null && claimed > 0 && (unclaimed === null || unclaimed === 0)) {
    return 'CLAIMED';
  }

  if ((claimed === null || claimed === 0) && unclaimed !== null && unclaimed > 0) {
    return 'UNCLAIMED';
  }

  if (claimed !== null && claimed > 0 && unclaimed !== null && unclaimed > 0) {
    return 'PARTIAL';
  }

  return 'UNKNOWN';
}

/**
 * Generate Solscan explorer links
 */
export function generateExplorerLinks(
  mint: string,
  creatorWallet: string | null,
  lastClaimSignature: string | null
): ExplorerLinks {
  const base = 'https://solscan.io';
  return {
    mint: `${base}/token/${mint}`,
    creator: creatorWallet ? `${base}/account/${creatorWallet}` : null,
    tx: lastClaimSignature ? `${base}/tx/${lastClaimSignature}` : null,
  };
}

/**
 * Normalize token data into TokenStatusItem
 */
export function normalizeTokenStatus(
  item: TokenItem,
  fees: FeeData,
  creator: CreatorInfo,
  lastClaim: LastClaimData,
  errors: string[]
): TokenStatusItem {
  const status = computeStatus(fees);
  const links = generateExplorerLinks(item.mint, creator.wallet, lastClaim.signature);

  return {
    mint: item.mint,
    label: item.label || null,
    creator,
    fees,
    lastClaim,
    status,
    links: { explorer: links },
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Normalize token data into TokenDetailItem
 */
export function normalizeTokenDetail(
  item: TokenItem,
  fees: FeeData,
  creator: CreatorInfo,
  lastClaim: LastClaimData,
  recentClaims: ClaimEvent[],
  errors: string[]
): TokenDetailItem {
  const statusItem = normalizeTokenStatus(item, fees, creator, lastClaim, errors);
  return { ...statusItem, recentClaims };
}

export function truncateAddress(addr: string, start = 4, end = 4): string {
  if (addr.length <= start + end) return addr;
  return `${addr.slice(0, start)}...${addr.slice(-end)}`;
}

export function formatSol(amount: number | null): string {
  if (amount === null) return '—';
  return `${amount.toFixed(4)} SOL`;
}
