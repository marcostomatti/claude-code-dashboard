import { Activity, Wrench, Bot, Layers } from 'lucide-react';
import { useDashboardStore } from '@/store/dashboardStore';

interface CounterCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

function CounterCard({ label, value, icon, color }: CounterCardProps) {
  return (
    <div
      className="flex items-center gap-3 rounded-lg px-4 py-3"
      style={{
        background: 'var(--bg2)',
        border: '1px solid var(--border)',
        flex: 1,
        minWidth: 0,
      }}
    >
      <div
        className="flex items-center justify-center rounded-md shrink-0"
        style={{ width: 32, height: 32, background: `${color}18`, color }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div
          className="font-bold tabular-nums leading-none"
          style={{ fontSize: 20, color: 'white', fontFamily: 'var(--font-mono)' }}
        >
          {value.toLocaleString()}
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

export function CounterRow() {
  const { stats } = useDashboardStore();

  const toolCalls = Object.entries(stats.byType)
    .filter(([t]) => t === 'PreToolUse' || t === 'PostToolUse' || t === 'PostToolUseFailure')
    .reduce((sum, [, n]) => sum + n, 0);

  return (
    <div
      className="flex gap-3 px-4 shrink-0"
      style={{ paddingTop: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}
    >
      <CounterCard label="Total Events"  value={stats.total}    icon={<Activity size={16} />}  color="#7c6af7" />
      <CounterCard label="Tool Calls"    value={toolCalls}       icon={<Wrench size={16} />}    color="#4eca8b" />
      <CounterCard label="Agents"        value={stats.agents}   icon={<Bot size={16} />}       color="#e879f9" />
      <CounterCard label="Sessions"      value={stats.sessions} icon={<Layers size={16} />}    color="#5ab4f5" />
    </div>
  );
}
