import type { FilterGroup, HookEventName } from './types';

export interface EventMeta {
  color: string;
  bgColor: string;
  icon: string;          // lucide-react component name
  filterGroup: FilterGroup;
  label?: string;
}

export const EVENT_META: Record<string, EventMeta> = {
  // Synthetic / session
  SessionStart:        { color: '#5de8d5', bgColor: 'rgba(93,232,213,.08)',  icon: 'Play',          filterGroup: 'sessions' },
  Stop:                { color: '#f5a623', bgColor: 'rgba(245,166,35,.08)',  icon: 'StopCircle',    filterGroup: 'sessions' },
  PreCompact:          { color: '#94a3b8', bgColor: 'rgba(148,163,184,.06)', icon: 'Minimize2',     filterGroup: 'sessions' },
  ConfigChange:        { color: '#94a3b8', bgColor: 'rgba(148,163,184,.06)', icon: 'Settings',      filterGroup: 'sessions' },
  // Tool events
  PreToolUse:          { color: '#7c6af7', bgColor: 'rgba(124,106,247,.08)', icon: 'Wrench',        filterGroup: 'tools' },
  PostToolUse:         { color: '#4eca8b', bgColor: 'rgba(78,202,139,.08)',  icon: 'CheckCircle2',  filterGroup: 'tools' },
  PostToolUseFailure:  { color: '#f06a6a', bgColor: 'rgba(240,106,106,.08)', icon: 'XCircle',       filterGroup: 'tools' },
  PermissionRequest:   { color: '#f5a623', bgColor: 'rgba(245,166,35,.08)',  icon: 'ShieldAlert',   filterGroup: 'tools' },
  // Agent events
  SubagentStart:       { color: '#e879f9', bgColor: 'rgba(232,121,249,.08)', icon: 'Bot',           filterGroup: 'agents' },
  SubagentStop:        { color: '#a855f7', bgColor: 'rgba(168,85,247,.08)',  icon: 'BotOff',        filterGroup: 'agents' },
  TaskCompleted:       { color: '#4eca8b', bgColor: 'rgba(78,202,139,.08)',  icon: 'BadgeCheck',    filterGroup: 'agents' },
  Notification:        { color: '#5ab4f5', bgColor: 'rgba(90,180,245,.08)',  icon: 'Bell',          filterGroup: 'agents' },
  // Prompt events
  UserPromptSubmit:    { color: '#f07ab0', bgColor: 'rgba(240,122,176,.08)', icon: 'MessageSquare', filterGroup: 'prompts' },
};

export const DEFAULT_EVENT_META: EventMeta = {
  color: '#5a6175',
  bgColor: 'rgba(90,97,117,.06)',
  icon: 'Circle',
  filterGroup: 'all',
};

export function getEventMeta(type: HookEventName | string): EventMeta {
  return EVENT_META[type] ?? DEFAULT_EVENT_META;
}

export const TOOL_ICONS: Record<string, string> = {
  Bash:         'Terminal',
  Read:         'BookOpen',
  Write:        'FileEdit',
  Edit:         'Pencil',
  MultiEdit:    'PencilLine',
  Glob:         'FolderSearch',
  Grep:         'Search',
  Task:         'Bot',
  WebFetch:     'Globe',
  WebSearch:    'SearchCode',
  TodoWrite:    'CheckSquare',
  NotebookEdit: 'BookMarked',
  ExitPlanMode: 'LogOut',
  AskUserQuestion: 'HelpCircle',
};

export const FILTER_LABELS: Record<FilterGroup, string> = {
  all:      'All',
  tools:    'Tools',
  agents:   'Agents',
  prompts:  'Prompts',
  sessions: 'Sessions',
};

export const MODE_COLORS: Record<string, string> = {
  plan:    '#7c6af7',
  explore: '#5ab4f5',
  main:    '#4eca8b',
  auto:    '#f5a623',
  bypass:  '#f06a6a',
};
