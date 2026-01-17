# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.0] - 2025-01-16

### Added
- **Search Icon**: Added magnifying glass icon in search bar
- **Creator X Handle**: Display creator's Twitter/X username with link
- **Fee Earner X Handle**: Display fee earner's Twitter/X username with link  
- **Copyable Wallets**: Click to copy creator/fee earner wallet addresses
- **PersonInfo Component**: Unified display for creator/fee earner info

### Changed
- **Background Color**: Updated to match logo (dark navy purple #141428)
- **Card Colors**: Darker cards (#1a1a2e) for better contrast
- **Border Colors**: Purple-tinted borders (#2a2a4a)
- **API Calls**: Disabled Next.js cache for fresh data on each request
- **Types Updated**: Added CreatorInfo interface with xHandle, displayName, etc.

### Fixed
- Data now fetches fresh from Bags.fm API (no caching issues)
- Proper parsing of creator and fee earner from API response

## [2.0.0] - 2025-01-16

### Added
- **🔗 Solana Wallet Integration**: Full wallet connectivity support
  - Phantom
  - Solflare  
  - Torus
  - Ledger
  - Coinbase Wallet
- **WalletProvider Component**: Context wrapper for wallet state
- **WalletButton Component**: Custom styled connect/disconnect button
- **ClientLayout Component**: Client-side layout with wallet provider
- **Connected State UI**: Shows truncated address with copy functionality
- **Wallet Modal Styling**: Custom dark theme matching Bagsboard design

### Changed
- Layout architecture refactored for client-side wallet context
- Header now displays connected wallet address
- Upgraded to modular component structure

### Dependencies Added
- `@solana/wallet-adapter-base`
- `@solana/wallet-adapter-react`
- `@solana/wallet-adapter-react-ui`
- `@solana/wallet-adapter-wallets`
- `@solana/web3.js`

## [0.5.0] - 2025-01-16

### Added
- **Custom Logo**: Added Bagsboard logo to header
- **Wallet Connect Button**: Placeholder for upcoming wallet integration
- **Mobile Card Layout**: Token cards on mobile instead of table
- **Touch-Friendly UI**: Larger tap targets and better spacing

### Changed
- **Fully Mobile Responsive**: All pages optimized for mobile devices
- **Updated Header**: Logo + title + wallet connect button layout
- **Responsive Stats Cards**: 2-column on mobile, 4-column on desktop
- **Improved Tables**: Hidden on mobile, shown on desktop (lg+)
- **Better Typography**: Responsive font sizes throughout

### Fixed
- iOS zoom on input focus (16px minimum font size)
- Safe area insets for notch devices
- Scrollbar styling improvements

## [0.4.0] - 2025-01-16

### Added
- **Real Bags.fm API Integration**: Now fetches live data from Bags.fm API
- Connected to `https://public-api-v2.bags.fm/api/v1` endpoints:
  - `/token-launch/lifetime-fees` - Get token fee data
  - `/token-launch/creators` - Get token creator info
  - `/token-launch/claim-stats` - Get claim statistics
  - `/token-launch/claim-events` - Get recent claim history

### Changed
- Simplified configuration: Only `BAGS_API_KEY` env var required
- Authentication uses `x-api-key` header (Bags.fm standard)
- Removed placeholder endpoint configuration

### Fixed
- App now fetches real-time data instead of static/mock data

## [0.3.1] - 2025-01-16

### Fixed
- Added `vercel.json` to configure Next.js framework detection
- Fixes "No Output Directory named public" error on Vercel deployment

## [0.3.0] - 2025-01-16

### Changed
- **New Primary Color**: Bags Green (#02ff40) replaces purple/magenta theme
- **New Tagline**: "An Autonomous Bags Tracker"
- **USD Display**: All fees now shown in USD amounts (using SOL price conversion)
- **Updated Status Colors**: Claimed status now uses Bags Green

### Fixed
- TypeScript iterator error in cache.ts (using Array.from())
- Updated Next.js to 15.1.3 (latest secure version)
- Updated React to 19.0.0
- Updated all dependencies to latest versions

### Technical
- Package upgrades: next@15.1.3, react@19.0.0, eslint@9, @types/*@latest
- Fixed Map iteration compatibility issue

## [0.2.1] - 2025-01-16

### Fixed
- Added missing `autoprefixer` dependency (build was failing on Vercel)
- Updated Next.js from 14.2.21 to 14.2.28 (security patch)
- Updated eslint-config-next to match Next.js version

## [0.2.0] - 2025-01-16

### Changed
- **Rebranded to "Bagsboard"** - New name and identity
- **Updated theme colors** to match Bags.fm branding:
  - Primary: Purple (#8B5CF6)
  - Secondary: Magenta (#D946EF)
  - Accent: Cyan (#06B6D4)
- Improved UI with gradient effects and glow shadows
- Updated status badge colors for better visibility
- New dark background with subtle gradient overlays
- Enhanced button hover effects with glow

### Added
- Custom Tailwind color tokens for Bags.fm brand
- CSS custom properties for consistent theming
- Gradient text utility class
- Card glow variant for highlighted sections

## [0.1.0] - 2025-01-16

### Added
- Initial MVP release
- Dashboard page with sortable table (by unclaimed, status, lastClaim, tokenName)
- Token detail drilldown page with fee breakdown and progress bar
- Search functionality (by mint, name, creator)
- Dark mode UI with Tailwind CSS
- In-memory caching system
  - Fee snapshots: 60 second TTL
  - Token metadata: 30 minute TTL
  - Claim scans: 10 minute TTL
- API routes
  - `GET /api/status` - Aggregated status for all watchlist tokens
  - `GET /api/token/[mint]` - Detailed token information
- Bags.fm API adapter with configurable endpoints
- Solana RPC adapter with explorer link generation
- Status computation logic (CLAIMED, PARTIAL, UNCLAIMED, UNKNOWN)
- Watchlist-driven architecture (watchlist.json)
- Environment-based configuration
- Comprehensive documentation

### Security
- API keys stored in gitignored files
- Environment variable based configuration
- No hardcoded secrets

## [Unreleased]

### Planned
- Redis/Vercel KV cache support
- Database integration for historical tracking
- Real Bags.fm API integration (pending documentation)
- On-chain claim detection (pending program IDs)
- WebSocket support for real-time updates
- Multi-wallet support
- Export functionality (CSV/JSON)
