# DOM Contract Monitor

A headless browser system for monitoring AI platform DOM stability. Detects structural changes that could break widget injection before users report issues.

## Features

- 🔍 **Daily DOM Monitoring** - Automated checks via Vercel Cron
- 🧠 **Smart Comparison** - Distinguishes breaking vs. safe changes
- 📊 **Dashboard** - Visual status overview for all platforms
- 🔒 **Hash-based Detection** - Normalized DOM signatures with SHA-256
- 🔐 **Persistent Authentication** - Save login sessions for gated platforms

## Supported Platforms

| Platform | URL | Requires Auth |
|----------|-----|---------------|
| ChatGPT | chatgpt.com | ✅ |
| Claude | claude.ai | ✅ |
| Grok | grok.com | ✅ |
| Gemini | gemini.google.com | ✅ |
| Perplexity | perplexity.ai | ❌ |
| Copilot | copilot.microsoft.com | ❌ |

## Getting Started

### Installation

```bash
npm install
npx playwright install chromium
```

### Authentication Setup

For platforms requiring login, run the interactive login script:

```bash
# Log into ChatGPT
npx ts-node scripts/login.ts chatgpt

# Log into Claude
npx ts-node scripts/login.ts claude

# Log into Grok
npx ts-node scripts/login.ts grok

# Log into Gemini
npx ts-node scripts/login.ts gemini
```

This opens a visible browser where you log in manually. Your session is saved to the `auth/` folder.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the dashboard.

### Manual Platform Check

```bash
# Check a single platform
curl http://localhost:3000/api/check/chatgpt

# Run all platform checks
curl http://localhost:3000/api/cron

# View auth status
curl http://localhost:3000/api/auth
```

## Deployment

### Vercel

1. Push to GitHub
2. Import to Vercel
3. Set environment variable `CRON_SECRET` in Vercel dashboard
4. Deploy

The cron job runs daily at 6:00 AM UTC automatically.

> ⚠️ **Note**: For Vercel deployment, auth files need to be committed or stored in a persistent volume. Consider using Vercel KV for auth persistence in production.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/cron` | GET/POST | Run all platform checks |
| `/api/check/[platform]` | GET/POST | Check single platform |
| `/api/status` | GET | Get dashboard data |
| `/api/auth` | GET | View auth status for all platforms |

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── cron/route.ts
│   │   │   ├── check/[platform]/route.ts
│   │   │   ├── status/route.ts
│   │   │   └── auth/route.ts
│   │   ├── page.tsx
│   │   └── globals.css
│   └── lib/
│       ├── platforms/         # Platform configurations
│       ├── extractor/         # Playwright DOM extraction
│       ├── diff/              # Comparison logic
│       ├── storage/           # State persistence
│       └── auth/              # Authentication storage
├── scripts/
│   └── login.ts               # Interactive login script
├── auth/                      # Saved auth states (gitignored)
└── data/                      # Platform state storage
```

## How It Works

1. **Authentication** - Load saved cookies/localStorage for gated platforms
2. **Navigation** - Playwright opens each AI platform
3. **Extraction** - Locates input element and anchor container
4. **Normalization** - Strips dynamic content (random IDs, styles)
5. **Hashing** - Creates SHA-256 signature
6. **Comparison** - Detects changes, classifies as safe/breaking
7. **Storage** - Persists state for historical comparison

### Breaking vs Safe Changes

**Breaking** (alerts you):
- Input element tag changed (textarea → div)
- Input type changed (standard → contenteditable)
- Anchor root tag changed
- Significant depth change (>2 levels)
- Child element order changed near input

**Safe** (logged only):
- Class name changes
- Minor depth adjustments
- Wrapper elements added above anchor
