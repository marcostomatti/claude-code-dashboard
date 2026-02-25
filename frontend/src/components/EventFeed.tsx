import { useMemo } from 'react';
import { Radio } from 'lucide-react';
import { EventCard } from './EventCard';
import { FilterBar } from './FilterBar';
import { useDashboardStore } from '@/store/dashboardStore';
import { getEventMeta, FILTER_LABELS } from '@/constants';
import type { FilterGroup } from '@/types';

export function EventFeed() {
  const { events, filterGroup, setFilterGroup } = useDashboardStore();

  // Count per group
  const counts = useMemo(() => {
    const c: Record<FilterGroup, number> = { all: events.length, tools: 0, agents: 0, prompts: 0, sessions: 0 };
    for (const ev of events) {
      const g = getEventMeta(ev.hook_event_name).filterGroup;
      if (g !== 'all') c[g]++;
    }
    return c;
  }, [events]);

  const filtered = useMemo(
    () =>
      filterGroup === 'all'
        ? events
        : events.filter((e) => getEventMeta(e.hook_event_name).filterGroup === filterGroup),
    [events, filterGroup]
  );

  return (
    <div className="flex flex-col" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {/* Filter bar */}
      <div
        className="flex items-center gap-3 px-4 shrink-0"
        style={{
          paddingTop: 10, paddingBottom: 10,
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg2)',
        }}
      >
        <span style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
          {filtered.length} {FILTER_LABELS[filterGroup].toLowerCase()} event{filtered.length !== 1 ? 's' : ''}
        </span>
        <FilterBar active={filterGroup} counts={counts} onChange={setFilterGroup} />
      </div>

      {/* List */}
      <div className="overflow-y-auto flex-1 px-4 py-3">
        {filtered.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-3 h-full"
            style={{ color: 'var(--muted)' }}
          >
            <Radio size={36} style={{ opacity: 0.2 }} />
            <p className="font-semibold" style={{ color: 'var(--text)', fontSize: 14 }}>
              Waiting for events
            </p>
            <p style={{ fontSize: 12, textAlign: 'center', maxWidth: 260, lineHeight: 1.6 }}>
              Start a Claude Code session with hooks configured.<br />
              Events will appear here in real time.
            </p>
          </div>
        ) : (
          filtered.map((ev) => <EventCard key={ev.id} event={ev} />)
        )}
      </div>
    </div>
  );
}
