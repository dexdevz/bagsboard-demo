# 🎒 Bagsboard

**Autonomous Fee Tracker** - Look up any Bags.fm token's fee status instantly.

![Bagsboard](public/logo.png)

**Version:** 3.2.1

## ✨ Features

- 🔍 **Search by CA** - Paste any token mint address to look up its fees
- 💰 **Fee Tracking** - Lifetime, claimed, and unclaimed fees
- 📈 **Status Indicators** - UNCLAIMED, PARTIAL, CLAIMED
- 🕐 **Recently Viewed** - Tokens you search are saved locally
- 📱 **Mobile Responsive** - Works on any device
- 🌙 **Dark Theme** - Easy on the eyes

## 🚀 Setup

### Step 1: Get Bags.fm API Key

1. Go to [dev.bags.fm](https://dev.bags.fm)
2. Sign in and create an API key
3. Copy your API key

### Step 2: Configure Environment

**Vercel deployment**:

1. Go to your Vercel project → Settings → Environment Variables
2. Add `BAGS_API_KEY` with your API key
3. Redeploy

**Local development** - create `.env.local`:

```bash
BAGS_API_KEY=your_bags_api_key
```

## 🔧 How It Works

1. Paste any Bags.fm token's mint address (CA) in the search bar
2. View its fee status, creator info, and claim history
3. Recently viewed tokens are saved in your browser

## 📡 API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/search?mint=CA` | Look up a specific token |
| `GET /api/token/[mint]` | Get detailed token info |
| `GET /api/status` | Health check |

### Bags.fm APIs Used

| Endpoint | Description |
|----------|-------------|
| `/token-launch/lifetime-fees` | Total fees generated |
| `/token-launch/creator/v3` | Creator info |
| `/token-launch/claim-stats` | Claimed fees |
| `/fee-share/token/claim-events` | Claim history |

## 📁 Project Structure

```
bagsboard/
├── app/
│   ├── api/
│   │   ├── search/route.ts    # Search by CA
│   │   ├── status/route.ts    # Health check
│   │   └── token/[mint]/      # Token detail
│   ├── token/[mint]/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── bags.ts        # Bags.fm API adapter
│   ├── cache.ts       # In-memory caching
│   ├── normalize.ts   # Status computation
│   └── types.ts
└── public/
    └── logo.png
```

## 🔄 Status Logic

| Lifetime | Claimed | Unclaimed | Status |
|----------|---------|-----------|--------|
| null/0   | any     | any       | UNKNOWN |
| > 0      | 0       | > 0       | UNCLAIMED |
| > 0      | > 0     | > 0       | PARTIAL |
| > 0      | > 0     | 0         | CLAIMED |

## ⚡ Caching

| Data | TTL |
|------|-----|
| Fee stats | 60 seconds |
| Claim events | 5 minutes |
| Creator info | 10 minutes |

## 🏃 Local Development

```bash
npm install
echo "BAGS_API_KEY=your_key" > .env.local
npm run dev
```

## 📜 License

MIT
