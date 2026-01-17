// /app/page.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';

// Default BAGS tokens to display on dashboard
const DEFAULT_TOKENS = [
  'BBSAW49Sru7jiSajWVKTSWs39psrjjHbMMtWGWTJBAGS',
  '2uS7QJ27gS8UfCWPTMh8qBE5FS8K7NjAJTTnvU3yBAGS',
  'DtTPiFFX5oNnozjfoyYfDRFcSdPDuJNkYaZeEvSCBAGS',
  'GLy5g87gQceq5fcrWn2UgDXACYzQa3pCGcQ1jSt5BAGS',
  '96zMCM9nALK2cDv5p2CiDkGrgbJX9McCnQkxyBaoBAGS',
  'CxWPdDBqxVo3fnTMRTvNuSrd4gkp78udSrFvkVDBAGS',
  '7pskt3A1Zsjhngazam7vHWjWHnfgiRump916Xj7ABAGS',
  'GJ9LEQZgoxW487LRaRnajr6DWzouswd29EruRqwZBAGS',
  'W6n4FdEd7D6SetV5FxMMo8kNrduoj9qLWUu2v64BAGS',
];

const MAX_PINS = 3;

// DexScreener token result
interface DexToken {
  address: string;
  name: string;
  symbol: string;
  priceUsd: string | null;
  priceChange24h: number | null;
  volume24h: number | null;
  liquidity: number | null;
  marketCap: number | null;
  imageUrl: string | null;
  url: string;
  createdAt: number | null;
}

// Extended creator info with provider details
interface ExtendedCreator {
  wallet: string | null;
  username: string | null;
  pfp: string | null;
  royaltyBps: number | null;
  provider: string | null;
  royaltyPercent: number | null;
  profileUrl: string | null;
}

// Tracked token with fee data
interface TrackedToken extends DexToken {
  creator?: ExtendedCreator;
  royaltyEarners?: ExtendedCreator[];
  fees?: {
    lifetime: number | null;
    claimed: number | null;
    unclaimed: number | null;
  };
  lastClaim?: {
    timestamp: string | null;
    signature: string | null;
  };
  status?: 'CLAIMED' | 'PARTIAL' | 'UNCLAIMED' | 'UNKNOWN';
  loadingFees?: boolean;
  loadingDex?: boolean;
  pinned?: boolean;
}

// Helper functions
function formatSol(amount: number | null): string {
  if (amount === null || amount === undefined) return '—';
  return `${amount.toFixed(1)} SOL`;
}

function formatUsd(solAmount: number | null, solPrice: number): string {
  if (solAmount === null || solAmount === undefined) return '';
  const usdValue = solAmount * solPrice;
  if (usdValue >= 1000000) {
    return `($${(usdValue / 1000000).toFixed(2)}M)`;
  }
  if (usdValue >= 1000) {
    return `($${(usdValue / 1000).toFixed(2)}K)`;
  }
  return `($${usdValue.toFixed(2)})`;
}

function formatMarketCap(value: number | null): string {
  if (value === null || value === undefined) return '—';
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

function truncateCA(ca: string): string {
  return `${ca.slice(0, 6)}...${ca.slice(-4)}`;
}

function getStatusColor(status?: string): string {
  switch (status) {
    case 'CLAIMED': return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'PARTIAL': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'UNCLAIMED': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}

function formatAge(timestamp: number | null): string {
  if (!timestamp) return '—';
  const now = Date.now();
  const diff = now - timestamp;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days > 30) {
    const months = Math.floor(days / 30);
    return `${months}mo`;
  }
  if (days > 0) return `${days}d`;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours > 0) return `${hours}h`;
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes > 0) return `${minutes}m`;
  return 'new';
}

function formatLastClaimed(timestamp: string | null): string {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Copy to clipboard function
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
  } catch (err) {
    console.error('Failed to copy:', err);
    return false;
  }
}

// Provider icon component
function ProviderIcon({ provider }: { provider: string | null }) {
  if (!provider) return null;
  
  const p = provider.toLowerCase();
  if (p === 'twitter' || p === 'x') {
    return (
      <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (p === 'tiktok') {
    return <span className="text-xs">🎵</span>;
  }
  if (p === 'kick') {
    return <span className="text-xs text-green-400">K</span>;
  }
  if (p === 'github') {
    return (
      <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
      </svg>
    );
  }
  return null;
}

// Profile link component
function ProfileLink({ creator, showPercent = true }: { creator: ExtendedCreator | undefined; showPercent?: boolean }) {
  if (!creator?.username) return <span className="text-gray-500">—</span>;
  
  const url = creator.profileUrl || `https://bags.fm/${creator.username}`;
  
  return (
    <a 
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-bags-cyan hover:text-white transition-colors"
    >
      <ProviderIcon provider={creator.provider} />
      <span>@{creator.username}</span>
      {showPercent && creator.royaltyPercent !== null && (
        <span className="text-xs text-gray-500">({creator.royaltyPercent}%)</span>
      )}
    </a>
  );
}

// Compact profile link for carousel
function CompactProfileLink({ creator }: { creator: ExtendedCreator | undefined }) {
  if (!creator?.username) return null;
  
  const url = creator.profileUrl || `https://bags.fm/${creator.username}`;
  
  return (
    <a 
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-bags-cyan hover:text-white transition-colors text-xs"
    >
      <ProviderIcon provider={creator.provider} />
      <span>@{creator.username}</span>
    </a>
  );
}

// Copy button component with feedback
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const success = await copyToClipboard(text);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  return (
    <button
      onClick={handleCopy}
      className={`transition-colors ${copied ? 'text-green-400' : 'text-gray-500 hover:text-white'}`}
      title={copied ? 'Copied!' : 'Copy CA'}
    >
      {copied ? (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  );
}

// Fee display component with SOL and USD
function FeeDisplay({ 
  label, 
  amount, 
  solPrice, 
  colorClass = 'text-white' 
}: { 
  label: string; 
  amount: number | null; 
  solPrice: number;
  colorClass?: string;
}) {
  return (
    <div>
      <div className="text-gray-500 text-xs mb-1">{label}</div>
      <div className={colorClass}>{formatSol(amount)}</div>
      {amount !== null && amount > 0 && (
        <div className="text-gray-500 text-xs">{formatUsd(amount, solPrice)}</div>
      )}
    </div>
  );
}

// Search Result Item Component
function SearchResultItem({ 
  token, 
  onSelect,
  isSelected 
}: { 
  token: DexToken; 
  onSelect: () => void;
  isSelected: boolean;
}) {
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-3 p-3 hover:bg-bags-green/10 transition-colors text-left border-b border-bags-border last:border-0 ${isSelected ? 'bg-bags-green/10' : ''}`}
    >
      {token.imageUrl ? (
        <Image
          src={token.imageUrl}
          alt={token.symbol}
          width={36}
          height={36}
          className="rounded-full"
          unoptimized
        />
      ) : (
        <div className="w-9 h-9 rounded-full bg-bags-border flex items-center justify-center text-gray-500 text-sm">
          {token.symbol.slice(0, 2)}
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-white truncate">{token.name}</div>
        <div className="text-bags-cyan text-sm font-mono">${token.symbol}</div>
        <div className="text-xs text-gray-500 font-mono">{truncateCA(token.address)}</div>
      </div>
      
      <div className="text-right shrink-0 text-sm">
        <div className="text-gray-400">Age: {formatAge(token.createdAt)}</div>
      </div>
    </button>
  );
}

// Recently Claimed Carousel Item
function RecentlyClaimedItem({ token, solPrice }: { token: TrackedToken; solPrice: number }) {
  if (!token.fees?.claimed || token.fees.claimed === 0) return null;
  
  const claimer = token.royaltyEarners && token.royaltyEarners.length > 0 
    ? token.royaltyEarners[0] 
    : token.creator;
  
  return (
    <div className="flex-shrink-0 w-64 bg-gradient-to-br from-green-900/30 to-bags-card border border-green-500/20 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-3">
        {token.imageUrl ? (
          <Image
            src={token.imageUrl}
            alt={token.symbol}
            width={40}
            height={40}
            className="rounded-full"
            unoptimized
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-bags-border flex items-center justify-center text-gray-500">
            {token.symbol?.slice(0, 2) || '?'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-white truncate">{token.name || 'Unknown'}</div>
          <div className="text-xs text-bags-cyan">${token.symbol || '???'}</div>
        </div>
      </div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-400">Claimed</span>
        <span className="text-green-400 font-bold">{formatSol(token.fees.claimed)}</span>
      </div>
      <div className="text-right text-xs text-gray-500 mb-2">
        {formatUsd(token.fees.claimed, solPrice)}
      </div>
      {claimer?.username && (
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <span>by</span>
          <CompactProfileLink creator={claimer} />
        </div>
      )}
      {token.lastClaim?.timestamp && (
        <div className="mt-1 text-xs text-gray-600">
          {formatLastClaimed(token.lastClaim.timestamp)}
        </div>
      )}
    </div>
  );
}

// Recently Claimed Carousel
function RecentlyClaimedCarousel({ tokens, solPrice }: { tokens: TrackedToken[]; solPrice: number }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const claimedTokens = tokens
    .filter(t => t.fees?.claimed && t.fees.claimed > 0)
    .sort((a, b) => (b.fees?.claimed || 0) - (a.fees?.claimed || 0));
  
  if (claimedTokens.length === 0) return null;
  
  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const amount = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };
  
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="text-green-400">💰</span>
          Recently Claimed
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => scroll('left')}
            className="p-1.5 rounded-lg bg-bags-dark hover:bg-bags-border transition-colors"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-1.5 rounded-lg bg-bags-dark hover:bg-bags-border transition-colors"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {claimedTokens.map(token => (
          <RecentlyClaimedItem key={token.address} token={token} solPrice={solPrice} />
        ))}
      </div>
    </div>
  );
}

// Tracked Token Card Component
function TokenCard({ 
  token, 
  onRemove,
  onTogglePin,
  pinnedCount,
  solPrice
}: { 
  token: TrackedToken; 
  onRemove: () => void;
  onTogglePin: () => void;
  pinnedCount: number;
  solPrice: number;
}) {
  const isLoading = token.loadingDex || token.loadingFees;
  const canPin = token.pinned || pinnedCount < MAX_PINS;
  
  return (
    <div className={`card p-4 ${token.pinned ? 'ring-2 ring-bags-green/50' : ''}`}>
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        {token.imageUrl ? (
          <Image
            src={token.imageUrl}
            alt={token.symbol || ''}
            width={48}
            height={48}
            className="rounded-xl"
            unoptimized
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-bags-border flex items-center justify-center text-gray-500">
            {token.symbol?.slice(0, 2) || '?'}
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <>
              <div className="h-5 w-32 bg-bags-border rounded animate-pulse mb-1" />
              <div className="h-4 w-20 bg-bags-border rounded animate-pulse mb-1" />
              <div className="h-3 w-28 bg-bags-border rounded animate-pulse" />
            </>
          ) : (
            <>
              <div className="font-bold text-white text-lg truncate">{token.name || 'Unknown'}</div>
              <div className="text-bags-cyan font-mono text-sm">${token.symbol || '???'}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-gray-500 font-mono">{truncateCA(token.address)}</span>
                <CopyButton text={token.address} />
              </div>
            </>
          )}
        </div>
        
        <div className="flex items-start gap-1">
          <button
            onClick={onTogglePin}
            disabled={!canPin && !token.pinned}
            className={`p-1.5 rounded-lg transition-colors ${
              token.pinned 
                ? 'text-bags-green bg-bags-green/20' 
                : canPin 
                  ? 'text-gray-500 hover:text-bags-green hover:bg-bags-green/10' 
                  : 'text-gray-700 cursor-not-allowed'
            }`}
            title={token.pinned ? 'Unpin' : canPin ? 'Pin to top' : `Max ${MAX_PINS} pins`}
          >
            <svg className="w-4 h-4" fill={token.pinned ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </button>
          
          {token.loadingFees ? (
            <div className="spinner h-5 w-5" />
          ) : token.status ? (
            <span className={`status-badge ${getStatusColor(token.status)} text-xs`}>
              {token.status}
            </span>
          ) : null}
          
          <button
            onClick={onRemove}
            className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
            title="Remove"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Age */}
      <div className="mb-3 text-sm">
        <span className="text-gray-500">Age: </span>
        <span className="text-white">{formatAge(token.createdAt)}</span>
      </div>

      {/* Creator & Royalties */}
      <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
        <div>
          <div className="text-gray-500 text-xs mb-1">Creator</div>
          <ProfileLink creator={token.creator} />
        </div>
        <div>
          <div className="text-gray-500 text-xs mb-1">Royalties</div>
          {token.royaltyEarners && token.royaltyEarners.length > 0 ? (
            <div className="space-y-1">
              {token.royaltyEarners.map((earner, idx) => (
                <ProfileLink key={idx} creator={earner} />
              ))}
            </div>
          ) : (
            <ProfileLink creator={token.creator} />
          )}
        </div>
      </div>

      {/* Fee Data */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-bags-border">
          <div>
            <div className="text-gray-500 text-xs mb-1">Lifetime Fees</div>
            <div className="h-4 w-20 bg-bags-border rounded animate-pulse" />
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Claimed</div>
            <div className="h-4 w-20 bg-bags-border rounded animate-pulse" />
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Unclaimed</div>
            <div className="h-4 w-20 bg-bags-border rounded animate-pulse" />
          </div>
        </div>
      ) : token.fees ? (
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-bags-border text-sm">
          <FeeDisplay 
            label="Lifetime Fees" 
            amount={token.fees.lifetime} 
            solPrice={solPrice}
            colorClass="text-white"
          />
          <FeeDisplay 
            label="Claimed" 
            amount={token.fees.claimed} 
            solPrice={solPrice}
            colorClass={token.fees.claimed && token.fees.claimed > 0 ? 'text-green-400' : 'text-gray-500'}
          />
          <FeeDisplay 
            label="Unclaimed" 
            amount={token.fees.unclaimed} 
            solPrice={solPrice}
            colorClass={token.fees.unclaimed && token.fees.unclaimed > 0 ? 'text-rose-400 font-semibold' : 'text-gray-500'}
          />
        </div>
      ) : null}

      {/* Bottom Links + Last Claimed */}
      <div className="flex items-center justify-between pt-3 mt-3 border-t border-bags-border">
        <div className="flex items-center gap-3">
          <a
            href={`https://bags.fm/${token.address}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-bags-green hover:text-bags-cyan transition-colors"
          >
            Bags.fm ↗
          </a>
          <a
            href={`https://solscan.io/token/${token.address}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-gray-400 hover:text-white transition-colors"
          >
            Solscan ↗
          </a>
        </div>
        {token.lastClaim?.timestamp && (
          <div className="text-xs text-gray-500">
            Last Claimed: <span className="text-gray-400">{formatLastClaimed(token.lastClaim.timestamp)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Main Dashboard Component
export default function DashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DexToken[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const [trackedTokens, setTrackedTokens] = useState<TrackedToken[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [solPrice, setSolPrice] = useState<number>(0);
  
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const pinnedCount = trackedTokens.filter(t => t.pinned).length;

  const sortedTokens = [...trackedTokens].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return 0;
  });

  // Fetch SOL price
  useEffect(() => {
    const fetchSolPrice = async () => {
      try {
        const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
        const data = await res.json();
        if (data.solana?.usd) {
          setSolPrice(data.solana.usd);
        }
      } catch (e) {
        console.error('Failed to fetch SOL price:', e);
        setSolPrice(200); // Fallback price
      }
    };
    
    fetchSolPrice();
    // Refresh price every 60 seconds
    const interval = setInterval(fetchSolPrice, 60000);
    return () => clearInterval(interval);
  }, []);

  // Load default tokens on mount
  useEffect(() => {
    const loadDefaultTokens = async () => {
      const initialTokens: TrackedToken[] = DEFAULT_TOKENS.map(address => ({
        address,
        name: '',
        symbol: '',
        priceUsd: null,
        priceChange24h: null,
        volume24h: null,
        liquidity: null,
        marketCap: null,
        imageUrl: null,
        url: '',
        createdAt: null,
        loadingDex: true,
        loadingFees: true,
        pinned: false,
      }));
      
      setTrackedTokens(initialTokens);
      setInitialLoading(false);

      for (const address of DEFAULT_TOKENS) {
        // Fetch DexScreener data
        try {
          const dexRes = await fetch(`/api/search?q=${address}`);
          const dexData = await dexRes.json();
          
          if (dexData.results && dexData.results.length > 0) {
            const dexToken = dexData.results[0];
            setTrackedTokens(prev => prev.map(t => 
              t.address === address 
                ? { ...t, ...dexToken, loadingDex: false }
                : t
            ));
          } else {
            setTrackedTokens(prev => prev.map(t => 
              t.address === address ? { ...t, loadingDex: false } : t
            ));
          }
        } catch (e) {
          console.error(`Failed to load DexScreener data for ${address}:`, e);
          setTrackedTokens(prev => prev.map(t => 
            t.address === address ? { ...t, loadingDex: false } : t
          ));
        }

        // Fetch Bags API data
        try {
          const bagsRes = await fetch(`/api/token/${address}`);
          const bagsData = await bagsRes.json();
          
          setTrackedTokens(prev => prev.map(t => 
            t.address === address 
              ? { 
                  ...t, 
                  creator: bagsData.creator,
                  royaltyEarners: bagsData.royaltyEarners || [],
                  fees: bagsData.fees,
                  lastClaim: bagsData.lastClaim,
                  status: bagsData.status,
                  loadingFees: false,
                }
              : t
          ));
        } catch (e) {
          console.error(`Failed to load Bags data for ${address}:`, e);
          setTrackedTokens(prev => prev.map(t => 
            t.address === address ? { ...t, loadingFees: false } : t
          ));
        }
      }
    };

    loadDefaultTokens();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const performSearch = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      
      setSearchResults(data.results || []);
      setShowDropdown(true);
      setSelectedIndex(-1);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    if (value.trim().length >= 2) {
      debounceRef.current = setTimeout(() => {
        performSearch(value.trim());
      }, 300);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || searchResults.length === 0) return;
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, searchResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelectToken(searchResults[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleSelectToken = async (token: DexToken) => {
    if (trackedTokens.some(t => t.address === token.address)) {
      setShowDropdown(false);
      setSearchQuery('');
      return;
    }

    const newToken: TrackedToken = {
      ...token,
      loadingFees: true,
      pinned: false,
    };
    
    setTrackedTokens(prev => [newToken, ...prev]);
    setShowDropdown(false);
    setSearchQuery('');
    setSearchResults([]);

    try {
      const res = await fetch(`/api/token/${token.address}`);
      const data = await res.json();
      
      setTrackedTokens(prev => prev.map(t => {
        if (t.address === token.address) {
          return {
            ...t,
            creator: data.creator,
            royaltyEarners: data.royaltyEarners || [],
            fees: data.fees,
            lastClaim: data.lastClaim,
            status: data.status,
            loadingFees: false,
          };
        }
        return t;
      }));
    } catch (error) {
      console.error('Failed to fetch fee data:', error);
      setTrackedTokens(prev => prev.map(t => 
        t.address === token.address ? { ...t, loadingFees: false } : t
      ));
    }
  };

  const handleTogglePin = (address: string) => {
    setTrackedTokens(prev => prev.map(t => {
      if (t.address === address) {
        if (!t.pinned && pinnedCount >= MAX_PINS) return t;
        return { ...t, pinned: !t.pinned };
      }
      return t;
    }));
  };

  const handleRemoveToken = (address: string) => {
    setTrackedTokens(prev => prev.filter(t => t.address !== address));
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-6">
      {/* SOL Price Indicator */}
      {solPrice > 0 && (
        <div className="text-right text-xs text-gray-500">
          SOL: <span className="text-white">${solPrice.toFixed(2)}</span>
        </div>
      )}

      {/* Search Section */}
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-white mb-3">Search BAGS Tokens</h2>
        
        <div ref={searchRef} className="relative">
          <div className="relative">
            <svg 
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
              placeholder="Search by ticker or CA..."
              className="input pl-10 pr-16"
            />
            
            {isSearching && (
              <div className="absolute right-10 top-1/2 -translate-y-1/2">
                <div className="spinner h-4 w-4" />
              </div>
            )}
            
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {showDropdown && (
            <div className="absolute z-50 w-full mt-2 bg-bags-card border border-bags-border rounded-xl shadow-2xl overflow-hidden max-h-96 overflow-y-auto">
              {searchResults.length > 0 ? (
                searchResults.map((token, index) => (
                  <SearchResultItem
                    key={token.address}
                    token={token}
                    onSelect={() => handleSelectToken(token)}
                    isSelected={index === selectedIndex}
                  />
                ))
              ) : !isSearching && searchQuery.length >= 2 ? (
                <div className="p-4 text-center text-gray-400">
                  No BAGS tokens found for &quot;{searchQuery}&quot;
                </div>
              ) : null}
            </div>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-3">
          Only tokens with CA ending in &quot;BAGS&quot; will appear
        </p>
      </div>

      {/* Recently Claimed Carousel */}
      <RecentlyClaimedCarousel tokens={trackedTokens} solPrice={solPrice} />

      {/* All Tracked Tokens */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            All Tokens ({trackedTokens.length})
            {pinnedCount > 0 && (
              <span className="ml-2 text-sm text-bags-green">📌 {pinnedCount} pinned</span>
            )}
          </h2>
          {trackedTokens.length > DEFAULT_TOKENS.length && (
            <button
              onClick={() => setTrackedTokens(prev => prev.filter(t => DEFAULT_TOKENS.includes(t.address)))}
              className="text-xs text-gray-500 hover:text-red-400 transition-colors"
            >
              Reset to Default
            </button>
          )}
        </div>
        
        {initialLoading ? (
          <div className="card p-8 text-center">
            <div className="spinner h-8 w-8 mx-auto mb-4" />
            <p className="text-gray-400">Loading tokens...</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sortedTokens.map(token => (
              <TokenCard
                key={token.address}
                token={token}
                onRemove={() => handleRemoveToken(token.address)}
                onTogglePin={() => handleTogglePin(token.address)}
                pinnedCount={pinnedCount}
                solPrice={solPrice}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
