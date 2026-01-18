/**
 * Competition API route
 * POST /api/compete - Run a competition between two agents
 */

import { NextRequest, NextResponse } from 'next/server';
import { callAgent } from '@/lib/agents';
import {
  systemPrompts,
  buildSolvePrompt,
  buildCrossReviewPrompt,
  buildJudgePrompt,
  parseJudgmentResponse,
} from '@/lib/prompts';
import type { AgentConfig, CompetitionImage, CompetitionResult, DEFAULT_CRITERIA } from '@/types';

interface CompeteRequest {
  task: {
    description: string;
    context?: string;
    images?: CompetitionImage[];
  };
  agentA: AgentConfig;
  agentB: AgentConfig;
  judge: AgentConfig;
  criteria: typeof DEFAULT_CRITERIA;
  skipCrossReview?: boolean;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const body: CompeteRequest = await request.json();
    const { task, agentA, agentB, judge, criteria, skipCrossReview } = body;

    // Validate request
    if (!task?.description || !agentA || !agentB || !judge) {
      return NextResponse.json(
        { error: 'Missing required fields: task, agentA, agentB, judge' },
        { status: 400 }
      );
    }

    // Phase 1: Solve (parallel)
    console.log('[Competition] Phase 1: Solving...');
    const [solutionA, solutionB] = await Promise.all([
      callAgent(
        agentA,
        buildSolvePrompt(task.description, task.context, agentB.name),
        systemPrompts.competitor,
        task.images
      ),
      callAgent(
        agentB,
        buildSolvePrompt(task.description, task.context, agentA.name),
        systemPrompts.competitor,
        task.images
      ),
    ]);

    if (solutionA.error || solutionB.error) {
      return NextResponse.json(
        {
          error: 'Solve phase failed',
          details: {
            agentA: solutionA.error,
            agentB: solutionB.error,
          },
        },
        { status: 500 }
      );
    }

    // Phase 2: Cross-Review (optional, parallel)
    let reviews = null;
    if (!skipCrossReview) {
      console.log('[Competition] Phase 2: Cross-reviewing...');
      const [aReviewsB, bReviewsA] = await Promise.all([
        callAgent(
          agentA,
          buildCrossReviewPrompt(task.description, solutionA.content, solutionB.content, agentB.name),
          systemPrompts.reviewer
        ),
        callAgent(
          agentB,
          buildCrossReviewPrompt(task.description, solutionB.content, solutionA.content, agentA.name),
          systemPrompts.reviewer
        ),
      ]);
      reviews = { aReviewsB, bReviewsA };
    }

    // Phase 3: Judgment
    console.log('[Competition] Phase 3: Judging...');
    const judgeResponse = await callAgent(
      judge,
      buildJudgePrompt(
        task.description,
        solutionA.content,
        solutionB.content,
        reviews?.aReviewsB.content || 'No cross-review performed.',
        reviews?.bReviewsA.content || 'No cross-review performed.',
        criteria
      ),
      systemPrompts.judge
    );

    if (judgeResponse.error) {
      return NextResponse.json(
        { error: 'Judgment phase failed', details: judgeResponse.error },
        { status: 500 }
      );
    }

    // Parse judgment
    const judgment = parseJudgmentResponse(judgeResponse.content, criteria);

    // Build result
    const result: CompetitionResult = {
      id: crypto.randomUUID(),
      task: {
        id: crypto.randomUUID(),
        description: task.description,
        context: task.context,
        images: task.images,
        createdAt: new Date(),
      },
      agents: { a: agentA, b: agentB },
      solutions: { a: solutionA, b: solutionB },
      reviews: reviews || undefined,
      judgment,
      winner: judgment.winner,
      totalDurationMs: Date.now() - startTime,
      createdAt: new Date(),
    };

    console.log(`[Competition] Complete! Winner: ${judgment.winner}, Duration: ${result.totalDurationMs}ms`);

    return NextResponse.json(result);
  } catch (error) {
    console.error('[Competition] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
