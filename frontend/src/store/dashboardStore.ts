import { create } from 'zustand';
import type { DashboardEvent, FilterGroup, Stats, TokenTotals, ViewMode } from '../types';

const MAX_EVENTS = 500;

const EMPTY_TOKENS: TokenTotals = {
  inputTokens: 0, outputTokens: 0,
  cacheWriteTokens: 0, cacheReadTokens: 0,
  costUSD: 0,
};

const EMPTY_STATS: Stats = {
  total: 0, byType: {}, byTool: {},
  sessions: 0, agents: 0, errors: 0, uptimeMs: 0,
  tokens: EMPTY_TOKENS,
};

interface DashboardState {
  events: DashboardEvent[];
  stats: Stats;
  connected: boolean;
  filterGroup: FilterGroup;
  view: ViewMode;
  // Actions
  applySnapshot:  (events: DashboardEvent[], stats: Stats) => void;
  applyEvent:     (event: DashboardEvent, stats: Stats) => void;
  applyReset:     (stats: Stats) => void;
  applyTokens:    (tokens: TokenTotals) => void;
  setConnected:   (v: boolean) => void;
  setFilterGroup: (f: FilterGroup) => void;
  setView:        (v: ViewMode) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  events: [],
  stats: EMPTY_STATS,
  connected: false,
  filterGroup: 'all',
  view: 'feed',

  applySnapshot: (events, stats) => set({ events, stats: { ...EMPTY_STATS, ...stats } }),

  applyEvent: (event, stats) =>
    set((s) => ({
      stats: { ...s.stats, ...stats, tokens: stats.tokens ?? s.stats.tokens },
      events: [event, ...s.events].slice(0, MAX_EVENTS),
    })),

  applyReset: (stats) => set({ events: [], stats: { ...EMPTY_STATS, ...stats } }),

  applyTokens: (tokens) =>
    set((s) => ({ stats: { ...s.stats, tokens } })),

  setConnected:   (connected)    => set({ connected }),
  setFilterGroup: (filterGroup)  => set({ filterGroup }),
  setView:        (view)         => set({ view }),
}));
