'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import type { CompetitionResult } from '@/types';
import { formatDuration, cn } from '@/lib/utils';
import { MarkdownRenderer } from './MarkdownRenderer';

interface CompetitionResultsProps {
  result: CompetitionResult;
}

export function CompetitionResults({ result }: CompetitionResultsProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>('scores');

  const { judgment, solutions, reviews, winner, agents, totalDurationMs } = result;

  const winnerName = winner === 'a' ? agents.a.name : winner === 'b' ? agents.b.name : 'Tie';
  const winnerColor = winner === 'a' ? 'text-agent-a' : winner === 'b' ? 'text-agent-b' : 'text-yellow-400';

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="space-y-6">
      {/* Winner Banner */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="text-center py-8 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700"
      >
        <Trophy className={cn('w-16 h-16 mx-auto mb-4', winnerColor)} />
        <h2 className="text-2xl font-bold mb-2">
          {winner === 'tie' ? (
            <span className="text-yellow-400">It&apos;s a Tie!</span>
          ) : (
            <>
              Winner: <span className={winnerColor}>{winnerName}</span>
            </>
          )}
        </h2>
        <div className="flex items-center justify-center gap-2 text-gray-400">
          <Clock className="w-4 h-4" />
          <span>Completed in {formatDuration(totalDurationMs)}</span>
        </div>
      </motion.div>

      {/* Scores Table */}
      <Section
        title="Scores"
        id="scores"
        expanded={expandedSection === 'scores'}
        onToggle={() => toggleSection('scores')}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Criterion</th>
                <th className="text-center py-3 px-4 text-agent-a font-medium">{agents.a.name}</th>
                <th className="text-center py-3 px-4 text-agent-b font-medium">{agents.b.name}</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Winner</th>
              </tr>
            </thead>
            <tbody>
              {judgment.scores.agentA.map((scoreA, i) => {
                const scoreB = judgment.scores.agentB[i];
                const rowWinner = scoreA.score > scoreB.score ? 'a' : scoreB.score > scoreA.score ? 'b' : null;

                return (
                  <tr key={scoreA.criterion} className="border-b border-gray-800">
                    <td className="py-3 px-4 capitalize">{scoreA.criterion.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={cn(rowWinner === 'a' && 'font-bold text-agent-a')}>
                        {scoreA.score}/{scoreA.maxScore}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={cn(rowWinner === 'b' && 'font-bold text-agent-b')}>
                        {scoreB.score}/{scoreB.maxScore}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {rowWinner === 'a' && <span className="text-agent-a">A</span>}
                      {rowWinner === 'b' && <span className="text-agent-b">B</span>}
                      {!rowWinner && <span className="text-gray-500">-</span>}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-bold">
                <td className="py-3 px-4">Total</td>
                <td className="py-3 px-4 text-center text-agent-a">{judgment.totalScores.agentA.toFixed(1)}</td>
                <td className="py-3 px-4 text-center text-agent-b">{judgment.totalScores.agentB.toFixed(1)}</td>
                <td className="py-3 px-4 text-center">
                  <span className={winnerColor}>{winner.toUpperCase()}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Judge Reasoning */}
        <div className="mt-4 p-4 rounded-lg bg-gray-800/50">
          <h4 className="font-medium mb-2 text-gray-300">Judge&apos;s Reasoning</h4>
          <p className="text-sm text-gray-400 leading-relaxed">{judgment.reasoning}</p>
        </div>
      </Section>

      {/* Agent A Solution */}
      <Section
        title={`${agents.a.name}'s Solution`}
        id="solutionA"
        expanded={expandedSection === 'solutionA'}
        onToggle={() => toggleSection('solutionA')}
        color="cyan"
      >
        <div className="p-4 bg-gray-800/50 rounded-lg max-h-96 overflow-y-auto">
          <MarkdownRenderer content={solutions.a.content} />
        </div>
        <div className="mt-2 text-xs text-gray-500">
          {solutions.a.tokensUsed.input + solutions.a.tokensUsed.output} tokens • {formatDuration(solutions.a.latencyMs)}
        </div>
      </Section>

      {/* Agent B Solution */}
      <Section
        title={`${agents.b.name}'s Solution`}
        id="solutionB"
        expanded={expandedSection === 'solutionB'}
        onToggle={() => toggleSection('solutionB')}
        color="fuchsia"
      >
        <div className="p-4 bg-gray-800/50 rounded-lg max-h-96 overflow-y-auto">
          <MarkdownRenderer content={solutions.b.content} />
        </div>
        <div className="mt-2 text-xs text-gray-500">
          {solutions.b.tokensUsed.input + solutions.b.tokensUsed.output} tokens • {formatDuration(solutions.b.latencyMs)}
        </div>
      </Section>

      {/* Cross Reviews */}
      {reviews && (
        <Section
          title="Cross Reviews"
          id="reviews"
          expanded={expandedSection === 'reviews'}
          onToggle={() => toggleSection('reviews')}
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2 text-agent-a">{agents.a.name}&apos;s Review of {agents.b.name}</h4>
              <div className="p-4 bg-gray-800/50 rounded-lg max-h-64 overflow-y-auto">
                <MarkdownRenderer content={reviews.aReviewsB.content} />
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2 text-agent-b">{agents.b.name}&apos;s Review of {agents.a.name}</h4>
              <div className="p-4 bg-gray-800/50 rounded-lg max-h-64 overflow-y-auto">
                <MarkdownRenderer content={reviews.bReviewsA.content} />
              </div>
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  id,
  expanded,
  onToggle,
  color,
  children,
}: {
  title: string;
  id: string;
  expanded: boolean;
  onToggle: () => void;
  color?: 'cyan' | 'fuchsia';
  children: React.ReactNode;
}) {
  const borderColor = color === 'cyan' ? 'border-agent-a/30' : color === 'fuchsia' ? 'border-agent-b/30' : 'border-gray-700';

  return (
    <div className={cn('rounded-lg border', borderColor, 'overflow-hidden')}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 bg-gray-800/50 hover:bg-gray-800 transition-colors"
      >
        <span className="font-medium">{title}</span>
        {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
      </button>
      {expanded && <div className="p-4 border-t border-gray-700">{children}</div>}
    </div>
  );
}
