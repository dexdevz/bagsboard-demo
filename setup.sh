#!/bin/bash
# Setup script for Bagsboard
# Run this after cloning the repository

echo "🎒 Setting up Bagsboard..."

# Check if .env.local already exists
if [ -f .env.local ]; then
    echo "⚠️  .env.local already exists. Skipping..."
else
    # Copy template
    cp .env.example .env.local
    echo "✅ Created .env.local from template"
fi

# Prompt for API key
echo ""
echo "📝 Enter your Bags.fm API key (or press Enter to skip):"
read -r API_KEY

if [ -n "$API_KEY" ]; then
    # Update the API key in .env.local
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        sed -i '' "s/your_bags_api_key_here/$API_KEY/" .env.local
    else
        # Linux
        sed -i "s/your_bags_api_key_here/$API_KEY/" .env.local
    fi
    echo "✅ API key configured"
else
    echo "⏭️  Skipped API key configuration"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
if command -v pnpm &> /dev/null; then
    pnpm install
elif command -v npm &> /dev/null; then
    npm install
else
    echo "❌ Neither pnpm nor npm found. Please install Node.js first."
    exit 1
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit .env.local to configure Bags.fm API endpoints (when available)"
echo "  2. Edit watchlist.json to add your tokens"
echo "  3. Run 'npm run dev' or 'pnpm dev' to start the development server"
echo ""
