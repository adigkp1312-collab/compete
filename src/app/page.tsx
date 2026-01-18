'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Play, RotateCcw, History, Loader2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { AgentSelector } from '@/components/AgentSelector';
import { ImageUpload } from '@/components/ImageUpload';
import { CompetitionProgress } from '@/components/CompetitionProgress';
import { CompetitionResults } from '@/components/CompetitionResults';
import type { CompetitionImage, CompetitionResult, AgentConfig } from '@/types';
import { DEFAULT_CRITERIA } from '@/types';
import { cn } from '@/lib/utils';

// Wrapper component to handle Suspense for useSearchParams
function HomeContent() {
  const searchParams = useSearchParams();
  const {
    competition,
    savedAgents,
    history,
    setPhase,
    setTask,
    setAgents,
    setProgress,
    setSolution,
    setReviews,
    setJudgment,
    setResult,
    setError,
    resetCompetition,
    addToHistory,
  } = useStore();

  const [taskDescription, setTaskDescription] = useState('');
  const [taskContext, setTaskContext] = useState('');

  // Pre-fill from URL params
  useEffect(() => {
    const task = searchParams.get('task');
    const context = searchParams.get('context');
    if (task) setTaskDescription(decodeURIComponent(task));
    if (context) setTaskContext(decodeURIComponent(context));
  }, [searchParams]);
  const [images, setImages] = useState<CompetitionImage[]>([]);
  const [selectedAgentA, setSelectedAgentA] = useState<AgentConfig | null>(null);
  const [selectedAgentB, setSelectedAgentB] = useState<AgentConfig | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const canStart = taskDescription.trim() && selectedAgentA && selectedAgentB && !isRunning;

  const runCompetition = async () => {
    if (!canStart || !selectedAgentA || !selectedAgentB) return;

    setIsRunning(true);
    resetCompetition();

    // Set up task and agents
    setTask(taskDescription, taskContext, images);
    setAgents(selectedAgentA, selectedAgentB);

    // Use first available agent as judge (or first selected)
    const judgeAgent = savedAgents.find((a) => a.provider === 'claude') || selectedAgentA;

    try {
      setPhase('solving');
      setProgress('agentA', 'working');
      setProgress('agentB', 'working');

      const response = await fetch('/api/compete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: {
            description: taskDescription,
            context: taskContext,
            images,
          },
          agentA: selectedAgentA,
          agentB: selectedAgentB,
          judge: judgeAgent,
          criteria: DEFAULT_CRITERIA,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Competition failed');
      }

      const result: CompetitionResult = await response.json();

      // Update state with results
      setProgress('agentA', 'done');
      setProgress('agentB', 'done');
      setSolution('a', result.solutions.a);
      setSolution('b', result.solutions.b);

      if (result.reviews) {
        setPhase('reviewing');
        setReviews(result.reviews);
      }

      setPhase('judging');
      setProgress('judge', 'working');
      setJudgment(result.judgment);
      setProgress('judge', 'done');

      setResult(result);
      setPhase('complete');
      addToHistory(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unknown error');
      setProgress('agentA', 'error');
      setProgress('agentB', 'error');
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    resetCompetition();
    setTaskDescription('');
    setTaskContext('');
    setImages([]);
    setSelectedAgentA(null);
    setSelectedAgentB(null);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Swords className="w-8 h-8 text-primary-500" />
            <h1 className="text-xl font-bold">Agent Compete</h1>
          </div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
              showHistory ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'
            )}
          >
            <History className="w-4 h-4" />
            History ({history.length})
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {showHistory ? (
            <HistoryView
              history={history}
              onClose={() => setShowHistory(false)}
              onSelect={(result) => {
                setResult(result);
                setPhase('complete');
                setShowHistory(false);
              }}
            />
          ) : competition.phase === 'complete' && competition.result ? (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Competition Results</h2>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  New Competition
                </button>
              </div>
              <CompetitionResults result={competition.result} />
            </motion.div>
          ) : competition.phase !== 'idle' ? (
            <motion.div
              key="progress"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-12"
            >
              <h2 className="text-2xl font-bold text-center mb-8">Competition in Progress</h2>
              <CompetitionProgress state={competition} />
              {competition.error && (
                <div className="mt-8 p-4 rounded-lg bg-red-500/10 border border-red-500/50 text-red-400">
                  <p className="font-medium">Error</p>
                  <p className="text-sm mt-1">{competition.error}</p>
                  <button
                    onClick={handleReset}
                    className="mt-4 px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Task Input */}
              <section>
                <h2 className="text-lg font-semibold mb-4">The Task</h2>
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Describe the coding task for the agents to compete on...

Example: Debug this error and propose a fix
Example: Write a function to debounce async calls
Example: Refactor this code for better performance"
                  className="w-full h-40 px-4 py-3 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 resize-none"
                />
              </section>

              {/* Context & Images */}
              <section>
                <h2 className="text-lg font-semibold mb-4">Context (Optional)</h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Additional text context (error logs, code snippets)
                    </label>
                    <textarea
                      value={taskContext}
                      onChange={(e) => setTaskContext(e.target.value)}
                      placeholder="Paste error logs, stack traces, code snippets, etc."
                      className="w-full h-32 px-4 py-3 rounded-lg bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 resize-none font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Screenshots & Images
                    </label>
                    <ImageUpload images={images} onImagesChange={setImages} />
                  </div>
                </div>
              </section>

              {/* Agent Selection */}
              <section>
                <h2 className="text-lg font-semibold mb-4">Select Competitors</h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <AgentSelector
                    label="Agent A"
                    color="cyan"
                    selectedAgent={selectedAgentA}
                    onSelect={setSelectedAgentA}
                  />
                  <AgentSelector
                    label="Agent B"
                    color="fuchsia"
                    selectedAgent={selectedAgentB}
                    onSelect={setSelectedAgentB}
                  />
                </div>
              </section>

              {/* Start Button */}
              <div className="flex justify-center pt-4">
                <button
                  onClick={runCompetition}
                  disabled={!canStart}
                  className={cn(
                    'flex items-center gap-3 px-8 py-4 rounded-xl text-lg font-semibold transition-all',
                    canStart
                      ? 'bg-gradient-to-r from-agent-a to-agent-b text-white hover:opacity-90 hover:scale-105'
                      : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  )}
                >
                  <Play className="w-6 h-6" />
                  Start Competition
                </button>
              </div>

              {!canStart && (
                <p className="text-center text-sm text-gray-500">
                  {!taskDescription.trim()
                    ? 'Enter a task description'
                    : !selectedAgentA || !selectedAgentB
                    ? 'Select two agents to compete'
                    : 'Ready to compete!'}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function HistoryView({
  history,
  onClose,
  onSelect,
}: {
  history: CompetitionResult[];
  onClose: () => void;
  onSelect: (result: CompetitionResult) => void;
}) {
  if (history.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="text-center py-12"
      >
        <History className="w-16 h-16 mx-auto mb-4 text-gray-600" />
        <p className="text-gray-400">No competition history yet.</p>
        <button
          onClick={onClose}
          className="mt-4 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
        >
          Start a Competition
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-4"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Competition History</h2>
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
        >
          Back
        </button>
      </div>

      <div className="space-y-3">
        {history.map((result) => (
          <button
            key={result.id}
            onClick={() => onSelect(result)}
            className="w-full text-left p-4 rounded-lg border border-gray-700 hover:border-gray-600 bg-gray-800/50 hover:bg-gray-800 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="font-medium line-clamp-1">{result.task.description}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {result.agents.a.name} vs {result.agents.b.name}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={cn(
                    'font-semibold',
                    result.winner === 'a' && 'text-agent-a',
                    result.winner === 'b' && 'text-agent-b',
                    result.winner === 'tie' && 'text-yellow-400'
                  )}
                >
                  {result.winner === 'a'
                    ? result.agents.a.name
                    : result.winner === 'b'
                    ? result.agents.b.name
                    : 'Tie'}
                </span>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(result.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// Main export with Suspense wrapper for useSearchParams
export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
