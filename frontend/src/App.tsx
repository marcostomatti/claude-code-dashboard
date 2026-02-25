import { useSSE } from './hooks/useSSE';
import { useDashboardStore } from './store/dashboardStore';
import { Header } from './components/Header';
import { CounterRow } from './components/CounterRow';
import { UsageRow } from './components/UsageRow';
import { EventFeed } from './components/EventFeed';
import { AgentsGraph } from './components/AgentsGraph';
import { cn } from './lib/utils';

const TABS = [
  { id: 'feed',  label: 'Event Feed' },
  { id: 'graph', label: 'Agents Graph' },
] as const;

export default function App() {
  useSSE();
  const { view, setView } = useDashboardStore();

  return (
    <div
      className="flex flex-col"
      style={{ height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}
    >
      <Header />
      <CounterRow />
      <UsageRow />

      {/* View switcher */}
      <div
        className="flex items-center gap-1 px-4 shrink-0"
        style={{
          paddingTop: 10, paddingBottom: 10,
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg2)',
        }}
      >
        {TABS.map((t) => {
          const isActive = view === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none',
              )}
              style={{
                background: isActive ? 'var(--bg3)' : 'transparent',
                color: isActive ? 'white' : 'var(--muted)',
                border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex flex-col" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {view === 'feed'  && <EventFeed />}
        {view === 'graph' && <AgentsGraph />}
      </div>
    </div>
  );
}
