import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AgentConfig, CompetitionState, CompetitionResult, CompetitionImage } from '@/types';
import { generateId } from './utils';

interface Store {
  // Saved agents (persisted to localStorage)
  savedAgents: AgentConfig[];
  addAgent: (agent: Omit<AgentConfig, 'id'>) => void;
  updateAgent: (id: string, updates: Partial<AgentConfig>) => void;
  removeAgent: (id: string) => void;

  // Competition state
  competition: CompetitionState;
  setPhase: (phase: CompetitionState['phase']) => void;
  setTask: (description: string, context?: string, images?: CompetitionImage[]) => void;
  setAgents: (a: AgentConfig | null, b: AgentConfig | null) => void;
  setProgress: (key: 'agentA' | 'agentB' | 'judge', status: 'idle' | 'working' | 'done' | 'error') => void;
  setSolution: (agent: 'a' | 'b', response: CompetitionState['solutions']['a']) => void;
  setReviews: (reviews: CompetitionState['reviews']) => void;
  setJudgment: (judgment: CompetitionState['judgment']) => void;
  setResult: (result: CompetitionResult) => void;
  setError: (error: string | null) => void;
  resetCompetition: () => void;

  // History (persisted)
  history: CompetitionResult[];
  addToHistory: (result: CompetitionResult) => void;
  clearHistory: () => void;
}

const initialCompetitionState: CompetitionState = {
  phase: 'idle',
  task: null,
  agents: { a: null, b: null },
  solutions: { a: null, b: null },
  reviews: null,
  judgment: null,
  result: null,
  error: null,
  progress: {
    agentA: 'idle',
    agentB: 'idle',
    judge: 'idle',
  },
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      // Saved agents
      savedAgents: [],
      addAgent: (agent) =>
        set((state) => ({
          savedAgents: [...state.savedAgents, { ...agent, id: generateId() }],
        })),
      updateAgent: (id, updates) =>
        set((state) => ({
          savedAgents: state.savedAgents.map((a) =>
            a.id === id ? { ...a, ...updates } : a
          ),
        })),
      removeAgent: (id) =>
        set((state) => ({
          savedAgents: state.savedAgents.filter((a) => a.id !== id),
        })),

      // Competition state
      competition: initialCompetitionState,
      setPhase: (phase) =>
        set((state) => ({
          competition: { ...state.competition, phase },
        })),
      setTask: (description, context, images) =>
        set((state) => ({
          competition: {
            ...state.competition,
            task: {
              id: generateId(),
              description,
              context,
              images,
              createdAt: new Date(),
            },
          },
        })),
      setAgents: (a, b) =>
        set((state) => ({
          competition: { ...state.competition, agents: { a, b } },
        })),
      setProgress: (key, status) =>
        set((state) => ({
          competition: {
            ...state.competition,
            progress: { ...state.competition.progress, [key]: status },
          },
        })),
      setSolution: (agent, response) =>
        set((state) => ({
          competition: {
            ...state.competition,
            solutions: { ...state.competition.solutions, [agent]: response },
          },
        })),
      setReviews: (reviews) =>
        set((state) => ({
          competition: { ...state.competition, reviews },
        })),
      setJudgment: (judgment) =>
        set((state) => ({
          competition: { ...state.competition, judgment },
        })),
      setResult: (result) =>
        set((state) => ({
          competition: { ...state.competition, result },
        })),
      setError: (error) =>
        set((state) => ({
          competition: { ...state.competition, error, phase: error ? 'error' : state.competition.phase },
        })),
      resetCompetition: () =>
        set({ competition: initialCompetitionState }),

      // History
      history: [],
      addToHistory: (result) =>
        set((state) => ({
          history: [result, ...state.history].slice(0, 50), // Keep last 50
        })),
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'agent-compete-storage',
      partialize: (state) => ({
        savedAgents: state.savedAgents,
        history: state.history,
      }),
    }
  )
);
