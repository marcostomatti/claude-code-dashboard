import { useState } from 'react';
import { ChevronDown, Terminal, BookOpen, FileEdit, Pencil, FolderSearch,
  Search, Bot, Globe, SearchCode, CheckSquare, BookMarked,
  Play, StopCircle, Wrench, CheckCircle2, XCircle, Bell,
  MessageSquare, BotOff, BadgeCheck, ShieldAlert, Minimize2,
  Settings, Circle, PencilLine, LogOut, HelpCircle, type LucideIcon } from 'lucide-react';
import { Badge } from './ui/badge';
import { cn, fmtTime, truncate } from '@/lib/utils';
import { getEventMeta, TOOL_ICONS, MODE_COLORS } from '@/constants';
import type { DashboardEvent } from '@/types';

// ── Icon map ────────────────────────────────────────────────────
const ICON_MAP: Record<string, LucideIcon> = {
  Terminal, BookOpen, FileEdit, Pencil, FolderSearch, Search, Bot, Globe,
  SearchCode, CheckSquare, BookMarked, Play, StopCircle, Wrench, CheckCircle2,
  XCircle, Bell, MessageSquare, BotOff, BadgeCheck, ShieldAlert, Minimize2,
  Settings, Circle, PencilLine, LogOut, HelpCircle,
};

function EventIcon({ name, color }: { name: string; color: string }) {
  const Icon: LucideIcon = ICON_MAP[name] ?? Circle;
  return (
    <div
      className="flex items-center justify-center rounded-md shrink-0"
      style={{ width: 30, height: 30, background: `${color}18`, color }}
    >
      <Icon size={15} />
    </div>
  );
}

// ── Human-friendly summary ───────────────────────────────────────
function buildSummary(ev: DashboardEvent): string {
  const type = ev.hook_event_name;
  const inp = ev.tool_input ?? {};

  if (type === 'UserPromptSubmit' && ev.prompt)
    return truncate(String(ev.prompt), 120);

  if (type === 'Notification' && ev.message)
    return truncate(String(ev.message), 120);

  if (type === 'SubagentStart') {
    const desc = inp.description as string | undefined;
    const at = ev.agent_type ?? 'agent';
    return desc ? `${at}: ${truncate(desc, 100)}` : at;
  }

  if (type === 'Stop')
    return ev.is_error ? 'Session ended with error' : 'Session completed';

  if (type === 'SessionStart')
    return ev.session_id ? `Session ${ev.session_id.slice(-8)}` : 'New session';

  // Tool events
  const tool = ev.tool_name;
  if (tool) {
    if (inp.command)   return truncate(String(inp.command), 120);
    if (inp.file_path) return truncate(String(inp.file_path), 120);
    if (inp.pattern)   return truncate(String(inp.pattern), 100);
    if (inp.query)     return truncate(String(inp.query), 100);
    if (inp.prompt)    return truncate(String(inp.prompt as string), 100);
    if (inp.description) return truncate(String(inp.description as string), 100);
  }

  return '';
}

// ── Icon resolution ──────────────────────────────────────────────
function resolveIcon(ev: DashboardEvent): string {
  const meta = getEventMeta(ev.hook_event_name);
  if (ev.tool_name && TOOL_ICONS[ev.tool_name]) return TOOL_ICONS[ev.tool_name];
  return meta.icon;
}

// ── Main component ───────────────────────────────────────────────
interface Props { event: DashboardEvent; }

export function EventCard({ event: ev }: Props) {
  const [expanded, setExpanded] = useState(false);
  const meta = getEventMeta(ev.hook_event_name);
  const iconName = resolveIcon(ev);
  const summary = buildSummary(ev);
  const modeColor = MODE_COLORS[ev._mode ?? ''] ?? 'var(--muted)';
  const isError = ev.is_error || ev.hook_event_name === 'PostToolUseFailure';

  const detail = JSON.stringify(
    Object.fromEntries(
      Object.entries(ev).filter(([k]) => !k.startsWith('_') && k !== 'id' && k !== 'receivedAt')
    ),
    null, 2
  );

  return (
    <div
      className="event-enter rounded-lg mb-2 overflow-hidden cursor-pointer transition-colors"
      style={{
        background: 'var(--bg2)',
        border: `1px solid ${expanded ? meta.color + '50' : 'var(--border)'}`,
        borderLeft: `3px solid ${meta.color}`,
      }}
      onClick={() => setExpanded((v) => !v)}
    >
      {/* Main row */}
      <div className="flex items-start gap-2.5 p-2.5 pr-3">
        <EventIcon name={iconName} color={meta.color} />

        <div className="flex-1 min-w-0">
          {/* Top line */}
          <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 3 }}>
            <span
              className="font-semibold text-white"
              style={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
            >
              {ev.tool_name ?? ev.hook_event_name}
            </span>

            {ev.tool_name && (
              <Badge color={meta.color} className="text-[10px]">
                {ev.hook_event_name}
              </Badge>
            )}

            {ev._mode && (
              <Badge color={modeColor} className="text-[10px]">
                {ev._mode}
              </Badge>
            )}

            {isError && (
              <Badge color="#f06a6a" className="text-[10px]">error</Badge>
            )}

            {ev.duration_ms != null && (
              <Badge color="var(--accent2)" className="text-[10px]">
                {ev.duration_ms}ms
              </Badge>
            )}

            {/* Time — top right */}
            <span
              className="ml-auto shrink-0 tabular-nums"
              style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}
            >
              {fmtTime(ev.receivedAt)}
            </span>
          </div>

          {/* Summary */}
          {summary && (
            <p
              className="truncate"
              style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.4 }}
            >
              {summary}
            </p>
          )}
        </div>

        {/* Expand chevron */}
        <ChevronDown
          size={13}
          className={cn('shrink-0 mt-1 transition-transform', expanded && 'rotate-180')}
          style={{ color: 'var(--muted)' }}
        />
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div
          className="px-3 pb-3"
          onClick={(e) => e.stopPropagation()}
        >
          <pre
            className="rounded p-2 overflow-auto text-[11px] leading-relaxed"
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              fontFamily: 'var(--font-mono)',
              maxHeight: 240,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {detail}
          </pre>
        </div>
      )}
    </div>
  );
}
