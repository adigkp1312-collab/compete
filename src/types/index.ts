/**
 * Core types for agent-compete-web
 */

export type Provider = 'claude' | 'openai' | 'gemini' | 'kimi' | 'custom';

export interface AgentConfig {
  id: string;
  name: string;
  provider: Provider;
  model: string;
  apiKey: string;
  temperature?: number;
  maxTokens?: number;
}

export interface CompetitionTask {
  id: string;
  description: string;
  context?: string;
  images?: CompetitionImage[];
  createdAt: Date;
}

export interface CompetitionImage {
  id: string;
  name: string;
  type: string;
  base64: string;
  description?: string;
}

export type CompetitionPhase = 'idle' | 'solving' | 'reviewing' | 'judging' | 'complete' | 'error';

export interface AgentResponse {
  agentId: string;
  agentName: string;
  content: string;
  tokensUsed: {
    input: number;
    output: number;
  };
  latencyMs: number;
  error?: string;
}

export interface CriterionScore {
  criterion: string;
  score: number;
  maxScore: number;
  notes?: string;
}

export interface JudgmentResult {
  scores: {
    agentA: CriterionScore[];
    agentB: CriterionScore[];
  };
  totalScores: {
    agentA: number;
    agentB: number;
  };
  winner: 'a' | 'b' | 'tie';
  reasoning: string;
}

export interface CompetitionResult {
  id: string;
  task: CompetitionTask;
  agents: {
    a: AgentConfig;
    b: AgentConfig;
  };
  solutions: {
    a: AgentResponse;
    b: AgentResponse;
  };
  reviews?: {
    aReviewsB: AgentResponse;
    bReviewsA: AgentResponse;
  };
  judgment: JudgmentResult;
  winner: 'a' | 'b' | 'tie';
  totalDurationMs: number;
  createdAt: Date;
}

export interface CompetitionState {
  phase: CompetitionPhase;
  task: CompetitionTask | null;
  agents: {
    a: AgentConfig | null;
    b: AgentConfig | null;
  };
  solutions: {
    a: AgentResponse | null;
    b: AgentResponse | null;
  };
  reviews: {
    aReviewsB: AgentResponse | null;
    bReviewsA: AgentResponse | null;
  } | null;
  judgment: JudgmentResult | null;
  result: CompetitionResult | null;
  error: string | null;
  progress: {
    agentA: 'idle' | 'working' | 'done' | 'error';
    agentB: 'idle' | 'working' | 'done' | 'error';
    judge: 'idle' | 'working' | 'done' | 'error';
  };
}

// Default scoring criteria
export const DEFAULT_CRITERIA = [
  { name: 'correctness', weight: 40, description: 'Does the solution correctly solve the problem?' },
  { name: 'code_quality', weight: 25, description: 'Is the code clean, readable, and well-structured?' },
  { name: 'explanation', weight: 20, description: 'Is the reasoning and explanation clear?' },
  { name: 'efficiency', weight: 15, description: 'Is the solution efficient and performant?' },
];

// Available models by provider
export const AVAILABLE_MODELS: Record<Provider, { id: string; name: string }[]> = {
  claude: [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4' },
    { id: 'claude-opus-4-20250514', name: 'Claude Opus 4' },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
  ],
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o' },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
    { id: 'o1', name: 'o1' },
    { id: 'o1-mini', name: 'o1-mini' },
  ],
  gemini: [
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
  ],
  kimi: [
    { id: 'moonshot-v1-128k', name: 'Moonshot v1 128K' },
    { id: 'moonshot-v1-32k', name: 'Moonshot v1 32K' },
  ],
  custom: [],
};
