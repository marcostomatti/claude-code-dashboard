import { cn } from '@/lib/utils';
import { FILTER_LABELS } from '@/constants';
import type { FilterGroup } from '@/types';

interface Props {
  active: FilterGroup;
  counts: Partial<Record<FilterGroup, number>>;
  onChange: (f: FilterGroup) => void;
}

const GROUPS: FilterGroup[] = ['all', 'tools', 'agents', 'prompts', 'sessions'];

const GROUP_COLORS: Record<FilterGroup, string> = {
  all:      '#7c6af7',
  tools:    '#4eca8b',
  agents:   '#e879f9',
  prompts:  '#f07ab0',
  sessions: '#5de8d5',
};

export function FilterBar({ active, counts, onChange }: Props) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {GROUPS.map((g) => {
        const isActive = active === g;
        const color = GROUP_COLORS[g];
        const count = counts[g] ?? 0;
        return (
          <button
            key={g}
            onClick={() => onChange(g)}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-all border',
              'focus:outline-none'
            )}
            style={{
              borderColor: isActive ? `${color}60` : 'var(--border)',
              background: isActive ? `${color}14` : 'transparent',
              color: isActive ? color : 'var(--muted)',
              cursor: 'pointer',
            }}
          >
            {FILTER_LABELS[g]}
            {count > 0 && (
              <span
                className="rounded-full px-1.5 tabular-nums leading-none"
                style={{
                  fontSize: 10,
                  background: isActive ? `${color}28` : 'var(--bg3)',
                  color: isActive ? color : 'var(--muted)',
                  paddingTop: 2, paddingBottom: 2,
                }}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
