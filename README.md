# Agent Compete Web

A web application for running head-to-head competitions between AI coding agents.

![Agent Compete](https://img.shields.io/badge/AI-Competition-blue)

## Features

- **Multi-Provider Support**: Claude, GPT-4, Gemini, Kimi, and custom OpenAI-compatible APIs
- **Image/Screenshot Upload**: Drag & drop screenshots for visual context
- **Real-time Progress**: Watch the competition unfold phase by phase
- **Rich Results**: Detailed scoring, side-by-side solutions, cross-reviews
- **Competition History**: Review past competitions stored locally
- **Dark Mode**: Easy on the eyes

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Run the development server

```bash
npm run dev
```

### 3. Open [http://localhost:3000](http://localhost:3000)

### 4. Add your agents

Click "Add New Agent" and enter:
- Name (e.g., "Claude Sonnet")
- Provider (Claude, OpenAI, Gemini, Kimi)
- Model
- API Key

### 5. Start a competition!

- Enter a task description
- Optionally add context (error logs, code) or screenshots
- Select two agents to compete
- Click "Start Competition"

## How It Works

### Phase 1: Solving
Both agents receive the same task and work independently. Each knows they're competing.

### Phase 2: Cross-Review
Each agent reviews the other's solution, identifying strengths and weaknesses.

### Phase 3: Judgment
A judge evaluates both solutions based on:
- **Correctness** (40%): Does it solve the problem?
- **Code Quality** (25%): Is it clean and well-structured?
- **Explanation** (20%): Is the reasoning clear?
- **Efficiency** (15%): Is it performant?

## API Keys

Your API keys are stored locally in your browser (localStorage). They are sent to the server only during competition execution and are never persisted server-side.

Required environment variables (optional, for default agents):
- `ANTHROPIC_API_KEY` - Claude
- `OPENAI_API_KEY` - GPT-4
- `GOOGLE_API_KEY` - Gemini
- `MOONSHOT_API_KEY` - Kimi

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **UI**: Tailwind CSS, Framer Motion
- **State**: Zustand
- **AI SDKs**: Anthropic, OpenAI, Google Generative AI

## Development

```bash
# Run dev server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint
npm run lint
```

## Deploy

Deploy easily to Vercel:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/agent-compete-web)

## License

MIT
