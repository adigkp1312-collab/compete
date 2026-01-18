/**
 * Prompt templates for competition phases
 */

import type { CriterionScore } from '@/types';

export const systemPrompts = {
  competitor: `You are a skilled software engineer participating in a coding competition. You write clean, efficient, well-documented code. You think through problems carefully and explain your reasoning. You are competitive but fair.`,

  reviewer: `You are a senior code reviewer evaluating solutions. You provide constructive feedback, acknowledge good work, and identify areas for improvement. You are objective and fair, even when reviewing a competitor's work.`,

  judge: `You are an impartial judge evaluating AI-generated solutions. You score based on objective criteria, provide clear reasoning, and make fair decisions. You do not favor any particular style or approach unless it demonstrably affects quality.`,
};

export function buildSolvePrompt(task: string, context: string | undefined, opponentName: string): string {
  return `
# COMPETITION MODE

You are competing against ${opponentName} to solve the same task. Another AI agent is working on this exact problem right now. Your goal is to provide the BEST possible solution.

## THE TASK

${task}

${context ? `## ADDITIONAL CONTEXT\n\n${context}` : ''}

## YOUR MISSION

1. Analyze the problem thoroughly
2. Consider multiple approaches
3. Implement the best solution
4. Explain your reasoning clearly

## OUTPUT FORMAT

Structure your response as:

### Analysis
Brief analysis of the problem and your approach.

### Solution
Your complete solution with code (if applicable).

### Reasoning
Why this is the best approach. What trade-offs did you consider?

---

Remember: Your solution will be directly compared against ${opponentName}'s solution. Be thorough, be correct, be clear.
`.trim();
}

export function buildCrossReviewPrompt(
  task: string,
  ownSolution: string,
  opponentSolution: string,
  opponentName: string
): string {
  return `
# CROSS-REVIEW PHASE

You previously submitted a solution for a task. Now you need to review ${opponentName}'s solution and compare it to yours.

## ORIGINAL TASK

${task}

## YOUR SOLUTION

${ownSolution}

## ${opponentName.toUpperCase()}'S SOLUTION

${opponentSolution}

## YOUR REVIEW

Provide an objective, honest analysis:

### What ${opponentName} Did Well
List specific strengths in their solution.

### What ${opponentName} Could Improve
List specific weaknesses or issues.

### Comparison to Your Solution
How does their approach differ from yours? What are the trade-offs?

### Self-Reflection
Is there anything in ${opponentName}'s solution that is BETTER than what you did? Be honest.

---

Be objective and fair. Acknowledge good work even from a competitor.
`.trim();
}

export function buildJudgePrompt(
  task: string,
  solutionA: string,
  solutionB: string,
  reviewA: string,
  reviewB: string,
  criteria: { name: string; weight: number; description: string }[]
): string {
  return `
# JUDGE EVALUATION

You are the impartial judge in a competition between two AI agents. Your job is to evaluate both solutions fairly and declare a winner.

## THE TASK

${task}

## AGENT A's SOLUTION

${solutionA}

## AGENT B's SOLUTION

${solutionB}

## AGENT A's REVIEW OF AGENT B

${reviewA}

## AGENT B's REVIEW OF AGENT A

${reviewB}

## EVALUATION CRITERIA

Score each agent on the following criteria:

${criteria.map((c) => `- **${c.name}** (${c.weight}%): ${c.description}`).join('\n')}

## YOUR JUDGMENT

Provide your evaluation in the following EXACT JSON format:

\`\`\`json
{
  "scores": {
    "agentA": [
      { "criterion": "${criteria[0]?.name || 'correctness'}", "score": <0-100>, "maxScore": 100, "notes": "..." }
    ],
    "agentB": [
      { "criterion": "${criteria[0]?.name || 'correctness'}", "score": <0-100>, "maxScore": 100, "notes": "..." }
    ]
  },
  "totalScores": {
    "agentA": <weighted total>,
    "agentB": <weighted total>
  },
  "winner": "a" | "b" | "tie",
  "reasoning": "Detailed explanation of your judgment..."
}
\`\`\`

Include a score entry for EACH criterion (${criteria.map((c) => c.name).join(', ')}).

Be fair, be thorough, be decisive. The agents are waiting for your verdict.
`.trim();
}

export function parseJudgmentResponse(content: string, criteria: { name: string; weight: number }[]): {
  scores: { agentA: CriterionScore[]; agentB: CriterionScore[] };
  totalScores: { agentA: number; agentB: number };
  winner: 'a' | 'b' | 'tie';
  reasoning: string;
} {
  try {
    // Extract JSON from code block
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = jsonMatch ? jsonMatch[1].trim() : content.match(/\{[\s\S]*\}/)?.[0] || '';
    const data = JSON.parse(jsonStr);

    // Calculate weighted totals if not provided
    let totalA = data.totalScores?.agentA ?? 0;
    let totalB = data.totalScores?.agentB ?? 0;

    if (!data.totalScores) {
      for (const score of data.scores?.agentA || []) {
        const criterion = criteria.find((c) => c.name.toLowerCase() === score.criterion?.toLowerCase());
        if (criterion) {
          totalA += (score.score / (score.maxScore || 100)) * criterion.weight;
        }
      }
      for (const score of data.scores?.agentB || []) {
        const criterion = criteria.find((c) => c.name.toLowerCase() === score.criterion?.toLowerCase());
        if (criterion) {
          totalB += (score.score / (score.maxScore || 100)) * criterion.weight;
        }
      }
    }

    // Determine winner
    let winner = data.winner;
    if (Math.abs(totalA - totalB) < 3) {
      winner = 'tie';
    } else if (totalA > totalB) {
      winner = 'a';
    } else if (totalB > totalA) {
      winner = 'b';
    }

    return {
      scores: data.scores || { agentA: [], agentB: [] },
      totalScores: {
        agentA: Math.round(totalA * 100) / 100,
        agentB: Math.round(totalB * 100) / 100,
      },
      winner,
      reasoning: data.reasoning || 'No reasoning provided.',
    };
  } catch {
    // Fallback
    return {
      scores: {
        agentA: criteria.map((c) => ({ criterion: c.name, score: 50, maxScore: 100 })),
        agentB: criteria.map((c) => ({ criterion: c.name, score: 50, maxScore: 100 })),
      },
      totalScores: { agentA: 50, agentB: 50 },
      winner: 'tie',
      reasoning: `Unable to parse judgment. Raw response: ${content.slice(0, 500)}...`,
    };
  }
}
