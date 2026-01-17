// /app/token/[mint]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';

type ClaimStatus = 'UNCLAIMED' | 'PARTIAL' | 'CLAIMED' | 'UNKNOWN';

interface CreatorInfo {
  wallet: string | null;
  username: string | null;
  pfp: string | null;
  royaltyBps: number | null;
}

interface FeeData {
  lifetime: number | null;
  claimed: number | null;
  unclaimed: number | null;
}

interface LastClaimData {
  timestamp: string | null;
  signature: string | null;
}

interface ClaimEvent {
  wallet: string;
  amount: number;
  signature: string;
  timestamp: string;
}

interface TokenDetail {
  mint: string;
  label: string | null;
  creator: CreatorInfo;
  fees: FeeData;
  lastClaim: LastClaimData;
  status: ClaimStatus;
  recentClaims: ClaimEvent[];
  links: {
    explorer: {
      mint: string;
      creator: string | null;
      tx: string | null;
    };
  };
  errors?: string[];
}

function getStatusColor(status: ClaimStatus): string {
  switch (status) {
    case 'CLAIMED':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'PARTIAL':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'UNCLAIMED':
      return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}

function formatSol(amount: number | null): string {
  if (amount === null) return '—';
  return `${amount.toFixed(4)} SOL`;
}

function formatDate(timestamp: string | null): string {
  if (!timestamp) return '—';
  try {
    return new Date(timestamp).toLocaleString();
  } catch {
    return '—';
  }
}

function truncateAddress(address: string, start = 6, end = 4): string {
  if (address.length <= start + end) return address;
  return `${address.slice(0, start)}...${address.slice(-end)}`;
}

export default function TokenDetailPage() {
  const params = useParams();
  const mint = params.mint as string;
  
  const [token, setToken] = useState<TokenDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchToken() {
      try {
        const res = await fetch(`/api/token/${mint}`);
        const text = await res.text();
        
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error('Invalid response from server');
        }
        
        if (!res.ok || json.error) {
          throw new Error(json.message || json.error || 'Failed to fetch token');
        }
        
        setToken(json.token);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }

    if (mint) {
      fetchToken();
    }
  }, [mint]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="spinner h-10 w-10" />
        <p className="text-gray-500">Loading token data...</p>
      </div>
    );
  }

  if (error || !token) {
    return (
      <div className="card p-8 text-center">
        <div className="text-4xl mb-4">❌</div>
        <h2 className="text-xl font-semibold text-white mb-2">Token Not Found</h2>
        <p className="text-gray-400 mb-4">{error || 'Unable to load token data'}</p>
        <p className="text-sm text-gray-500 font-mono mb-6">{mint}</p>
        <Link href="/" className="btn-primary">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/" className="inline-flex items-center text-gray-400 hover:text-white">
        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Dashboard
      </Link>

      {/* Token Header */}
      <div className="card p-6">
        <div className="flex items-start gap-4">
          {token.creator.pfp ? (
            <Image
              src={token.creator.pfp}
              alt=""
              width={64}
              height={64}
              className="rounded-xl"
              unoptimized
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-bags-border flex items-center justify-center text-2xl text-gray-500">
              ?
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-white truncate">
                {token.label || token.creator.username || 'Unknown Token'}
              </h1>
              <span className={`status-badge ${getStatusColor(token.status)}`}>
                {token.status}
              </span>
            </div>
            
            <p className="text-sm text-gray-500 font-mono break-all">{token.mint}</p>
            
            {token.creator.username && (
              <p className="text-sm text-gray-400 mt-2">
                Created by <span className="text-bags-cyan">@{token.creator.username}</span>
                {token.creator.royaltyBps !== null && (
                  <span className="ml-2 text-gray-500">
                    ({(token.creator.royaltyBps / 100).toFixed(1)}% royalty)
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Links */}
        <div className="flex gap-3 mt-4 pt-4 border-t border-bags-border">
          <a
            href={token.links.explorer.mint}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-sm"
          >
            Solscan ↗
          </a>
          <a
            href={`https://bags.fm/${token.mint}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-sm"
          >
            Bags.fm ↗
          </a>
          {token.links.explorer.creator && (
            <a
              href={token.links.explorer.creator}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-sm"
            >
              Creator Wallet ↗
            </a>
          )}
        </div>
      </div>

      {/* Fee Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-gray-500 text-sm mb-1">Lifetime Fees</div>
          <div className="text-3xl font-bold text-white">{formatSol(token.fees.lifetime)}</div>
        </div>
        <div className="card p-5">
          <div className="text-gray-500 text-sm mb-1">Claimed</div>
          <div className="text-3xl font-bold text-green-400">{formatSol(token.fees.claimed)}</div>
        </div>
        <div className="card p-5">
          <div className="text-gray-500 text-sm mb-1">Unclaimed</div>
          <div className="text-3xl font-bold text-rose-400">{formatSol(token.fees.unclaimed)}</div>
        </div>
      </div>

      {/* Last Claim */}
      {token.lastClaim.timestamp && (
        <div className="card p-5">
          <h3 className="text-lg font-semibold text-white mb-3">Last Claim</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Time:</span>
              <span className="ml-2 text-white">{formatDate(token.lastClaim.timestamp)}</span>
            </div>
            {token.lastClaim.signature && (
              <div>
                <span className="text-gray-500">Transaction:</span>
                <a
                  href={`https://solscan.io/tx/${token.lastClaim.signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-bags-green hover:text-bags-cyan font-mono"
                >
                  {truncateAddress(token.lastClaim.signature, 8, 8)} ↗
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Claims */}
      {token.recentClaims && token.recentClaims.length > 0 && (
        <div className="card p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Recent Claims</h3>
          <div className="space-y-3">
            {token.recentClaims.slice(0, 10).map((claim, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-bags-border last:border-0">
                <div>
                  <a
                    href={`https://solscan.io/account/${claim.wallet}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-mono text-gray-300 hover:text-bags-green"
                  >
                    {truncateAddress(claim.wallet)}
                  </a>
                  <div className="text-xs text-gray-500">{formatDate(claim.timestamp)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-green-400">
                    +{claim.amount.toFixed(4)} SOL
                  </div>
                  <a
                    href={`https://solscan.io/tx/${claim.signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-gray-500 hover:text-bags-green"
                  >
                    {truncateAddress(claim.signature, 4, 4)} ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Errors */}
      {token.errors && token.errors.length > 0 && (
        <div className="card p-5 bg-amber-900/20 border-amber-700/30">
          <h3 className="text-sm font-semibold text-amber-400 mb-2">Warnings</h3>
          <ul className="text-xs text-amber-300/80 space-y-1">
            {token.errors.map((err, i) => (
              <li key={i}>• {err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
