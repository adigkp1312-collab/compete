'use client';

import { motion } from 'framer-motion';
import { Loader2, Check, X, Swords, MessageSquare, Scale } from 'lucide-react';
import type { CompetitionState } from '@/types';
import { cn } from '@/lib/utils';

interface CompetitionProgressProps {
  state: CompetitionState;
}

export function CompetitionProgress({ state }: CompetitionProgressProps) {
  const { phase, progress, agents } = state;

  const phases = [
    {
      id: 'solving',
      label: 'Solving',
      icon: Swords,
      description: 'Both agents working on the task',
    },
    {
      id: 'reviewing',
      label: 'Cross-Review',
      icon: MessageSquare,
      description: 'Agents reviewing each other',
    },
    {
      id: 'judging',
      label: 'Judging',
      icon: Scale,
      description: 'Evaluating solutions',
    },
  ];

  const currentPhaseIndex = phases.findIndex((p) => p.id === phase);

  return (
    <div className="space-y-6">
      {/* Phase Progress */}
      <div className="flex items-center justify-between">
        {phases.map((p, i) => {
          const isActive = p.id === phase;
          const isComplete = currentPhaseIndex > i || phase === 'complete';
          const Icon = p.icon;

          return (
            <div key={p.id} className="flex-1 flex items-center">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={cn(
                    'w-12 h-12 rounded-full flex items-center justify-center transition-colors',
                    isComplete && 'bg-green-500/20 text-green-400',
                    isActive && 'bg-primary-500/20 text-primary-400',
                    !isActive && !isComplete && 'bg-gray-800 text-gray-500'
                  )}
                >
                  {isComplete ? (
                    <Check className="w-6 h-6" />
                  ) : isActive ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <Loader2 className="w-6 h-6" />
                    </motion.div>
                  ) : (
                    <Icon className="w-6 h-6" />
                  )}
                </div>
                <span
                  className={cn(
                    'mt-2 text-sm font-medium',
                    isActive && 'text-primary-400',
                    isComplete && 'text-green-400',
                    !isActive && !isComplete && 'text-gray-500'
                  )}
                >
                  {p.label}
                </span>
              </div>
              {i < phases.length - 1 && (
                <div
                  className={cn(
                    'h-0.5 flex-1 mx-2',
                    currentPhaseIndex > i ? 'bg-green-500' : 'bg-gray-700'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Agent Status */}
      {phase !== 'judging' && phase !== 'complete' && (
        <div className="grid grid-cols-2 gap-4">
          <AgentStatus
            name={agents.a?.name || 'Agent A'}
            status={progress.agentA}
            color="cyan"
          />
          <AgentStatus
            name={agents.b?.name || 'Agent B'}
            status={progress.agentB}
            color="fuchsia"
          />
        </div>
      )}

      {/* Judge Status */}
      {phase === 'judging' && (
        <div className="flex justify-center">
          <AgentStatus name="Judge" status={progress.judge} color="yellow" />
        </div>
      )}

      {/* Phase Description */}
      {phase !== 'idle' && phase !== 'complete' && phase !== 'error' && (
        <p className="text-center text-gray-400 text-sm">
          {phases.find((p) => p.id === phase)?.description}
        </p>
      )}
    </div>
  );
}

function AgentStatus({
  name,
  status,
  color,
}: {
  name: string;
  status: 'idle' | 'working' | 'done' | 'error';
  color: 'cyan' | 'fuchsia' | 'yellow';
}) {
  const colorClasses = {
    cyan: 'border-agent-a/50 text-agent-a',
    fuchsia: 'border-agent-b/50 text-agent-b',
    yellow: 'border-yellow-500/50 text-yellow-400',
  };

  const bgClasses = {
    cyan: 'bg-agent-a/10',
    fuchsia: 'bg-agent-b/10',
    yellow: 'bg-yellow-500/10',
  };

  return (
    <div
      className={cn(
        'p-4 rounded-lg border flex items-center gap-3',
        colorClasses[color],
        status === 'working' && bgClasses[color]
      )}
    >
      {status === 'idle' && <div className="w-5 h-5 rounded-full bg-gray-600" />}
      {status === 'working' && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Loader2 className="w-5 h-5" />
        </motion.div>
      )}
      {status === 'done' && <Check className="w-5 h-5 text-green-400" />}
      {status === 'error' && <X className="w-5 h-5 text-red-400" />}
      <span className="font-medium">{name}</span>
    </div>
  );
}
