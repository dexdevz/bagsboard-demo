// /lib/discovery.ts

/**
 * Automatic Token Discovery for Bags.fm
 * 
 * Uses getProgramAccounts() on Bags Fee Share V2 program to discover
 * ALL tokens with fee share configured - this is the source of truth!
 * 
 * Program ID: FEE2tBhCKAt7shrod19QttSVREUYPiyMzoku1mL1gqVK (Fee Share V2)
 * Legacy: FEESngU3nYjjgVbNSrGZHgCLfTCkykUFgew1XdPU3aX1 (Fee Share V1)
 * 
 * This is FREE - only requires standard Solana RPC!
 */

import { getCached, setCache, CACHE_TTL } from './cache';

// Bags.fm Fee Share Program IDs
export const BAGS_FEE_SHARE_V2 = 'FEE2tBhCKAt7shrod19QttSVREUYPiyMzoku1mL1gqVK';
export const BAGS_FEE_SHARE_V1 = 'FEESngU3nYjjgVbNSrGZHgCLfTCkykUFgew1XdPU3aX1';

const DISCOVERY_CACHE_KEY = 'bags:discovered-tokens';

export interface DiscoveredToken {
  mint: string;
  name: string;
  symbol: string;
  image: string | null;
}

interface RPCResponse {
  result?: Array<{
    pubkey: string;
    account: {
      data: [string, string];
      owner: string;
      lamports: number;
    };
  }>;
  error?: {
    message: string;
    code?: number;
  };
}

/**
 * Base58 encoding (Solana standard)
 */
function encodeBase58(bytes: Uint8Array): string {
  const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  
  let num = BigInt(0);
  for (let i = 0; i < bytes.length; i++) {
    num = num * BigInt(256) + BigInt(bytes[i]);
  }
  
  let result = '';
  while (num > 0) {
    const remainder = Number(num % BigInt(58));
    num = num / BigInt(58);
    result = ALPHABET[remainder] + result;
  }
  
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0) {
      result = '1' + result;
    } else {
      break;
    }
  }
  
  return result || '1';
}

/**
 * Decode a Solana public key from buffer (32 bytes)
 */
function decodePublicKey(buffer: Uint8Array, offset: number): string {
  const keyBytes = buffer.slice(offset, offset + 32);
  return encodeBase58(keyBytes);
}

/**
 * Get RPC URL from environment
 */
function getRpcUrl(): string {
  return process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
}

/**
 * Query a single program for accounts and extract token mints
 */
async function queryProgramAccounts(programId: string): Promise<Set<string>> {
  const rpcUrl = getRpcUrl();
  const tokenMints = new Set<string>();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: `bags-discovery-${programId}`,
        method: 'getProgramAccounts',
        params: [
          programId,
          {
            encoding: 'base64',
            commitment: 'confirmed',
          },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.error(`[Discovery] HTTP error for ${programId}: ${response.status}`);
      return tokenMints;
    }

    const text = await response.text();
    
    // Try to parse JSON, handle errors gracefully
    let data: RPCResponse;
    try {
      data = JSON.parse(text);
    } catch (parseError) {
      console.error(`[Discovery] JSON parse error for ${programId}:`, text.substring(0, 100));
      return tokenMints;
    }

    if (data.error) {
      console.error(`[Discovery] RPC error for ${programId}:`, data.error.message);
      return tokenMints;
    }

    const accounts = data.result || [];
    console.log(`[Discovery] ${programId}: ${accounts.length} accounts`);

    // Parse each account to extract token mint
    for (let i = 0; i < accounts.length; i++) {
      const account = accounts[i];
      try {
        const [base64Data] = account.account.data;
        const binaryString = atob(base64Data);
        const buffer = new Uint8Array(binaryString.length);
        for (let j = 0; j < binaryString.length; j++) {
          buffer[j] = binaryString.charCodeAt(j);
        }
        
        // Fee share accounts have the token mint at offset 8 (after 8-byte discriminator)
        if (buffer.length >= 40) {
          const tokenMint = decodePublicKey(buffer, 8);
          
          // Validate it looks like a valid Solana address
          if (tokenMint.length >= 32 && tokenMint.length <= 44) {
            tokenMints.add(tokenMint);
          }
        }
      } catch {
        continue;
      }
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[Discovery] Timeout querying ${programId}`);
    } else {
      console.error(`[Discovery] Error querying ${programId}:`, error);
    }
  }

  return tokenMints;
}

/**
 * Discover all Bags.fm tokens using getProgramAccounts
 */
export async function discoverBagsTokens(): Promise<DiscoveredToken[]> {
  // Check cache first
  const cached = getCached<DiscoveredToken[]>(DISCOVERY_CACHE_KEY);
  if (cached && cached.length > 0) {
    console.log(`[Discovery] Cache hit: ${cached.length} tokens`);
    return cached;
  }

  console.log('[Discovery] Querying Bags Fee Share programs on-chain...');
  const startTime = Date.now();

  const allMints = new Set<string>();

  // Query Fee Share V2 (current)
  try {
    const v2Mints = await queryProgramAccounts(BAGS_FEE_SHARE_V2);
    v2Mints.forEach(mint => allMints.add(mint));
  } catch (error) {
    console.error('[Discovery] V2 query failed:', error);
  }

  // Query Fee Share V1 (legacy)
  try {
    const v1Mints = await queryProgramAccounts(BAGS_FEE_SHARE_V1);
    v1Mints.forEach(mint => allMints.add(mint));
  } catch (error) {
    console.error('[Discovery] V1 query failed:', error);
  }

  const elapsed = Date.now() - startTime;
  console.log(`[Discovery] Found ${allMints.size} unique tokens in ${elapsed}ms`);

  // Convert to DiscoveredToken array
  const tokens: DiscoveredToken[] = Array.from(allMints).map(mint => ({
    mint,
    name: '',
    symbol: '',
    image: null,
  }));

  // Cache results
  if (tokens.length > 0) {
    setCache(DISCOVERY_CACHE_KEY, tokens, CACHE_TTL.DISCOVERY);
  }

  return tokens;
}

/**
 * Check if discovery is working
 */
export function isDiscoveryConfigured(): boolean {
  return true;
}
