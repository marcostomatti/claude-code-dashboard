// ── Hook event types ─────────────────────────────────────────────
export type HookEventName =
  | 'PreToolUse'
  | 'PostToolUse'
  | 'PostToolUseFailure'
  | 'UserPromptSubmit'
  | 'Notification'
  | 'Stop'
  | 'SessionStart'     // synthetic: server-derived
  | 'SubagentStart'
  | 'SubagentStop'
  | 'TaskCompleted'
  | 'PermissionRequest'
  | 'PreCompact'
  | 'ConfigChange'
  | string;

export type FilterGroup = 'all' | 'tools' | 'agents' | 'prompts' | 'sessions';

export type ViewMode = 'feed' | 'graph';

// ── Enriched event (stored + streamed) ───────────────────────────
export interface DashboardEvent {
  id: string;
  receivedAt: string;
  hook_event_name: HookEventName;
  session_id?: string;
  permission_mode?: string;
  cwd?: string;
  transcript_path?: string;
  // Tool events
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  tool_response?: unknown;
  tool_use_id?: string;
  is_error?: boolean;
  duration_ms?: number;
  // SubagentStart / SubagentStop
  agent_id?: string;
  agent_type?: string;
  last_assistant_message?: string;
  stop_hook_active?: boolean;
  // UserPromptSubmit
  prompt?: string;
  // Notification
  message?: string;
  notification?: string;
  notification_type?: string;
  // Stop
  model?: string;
  // Synthetic fields added by server
  _mode?: string;
  _synthetic?: boolean;
  // catch-all
  [key: string]: unknown;
}

// ── Token usage totals ───────────────────────────────────────────
export interface TokenTotals {
  inputTokens:      number;
  outputTokens:     number;
  cacheWriteTokens: number;
  cacheReadTokens:  number;
  costUSD:          number;
  // Model info — derived from transcript + SessionStart hook payload
  model?:           string | null;   // e.g. "claude-sonnet-4-6"
  thinkingBlocks?:  number;          // total thinking blocks detected (0 = not used)
  serviceTier?:     string | null;   // "standard" | "priority" | …
}

// ── Stats ────────────────────────────────────────────────────────
export interface Stats {
  total: number;
  byType: Record<string, number>;
  byTool: Record<string, number>;
  sessions: number;
  agents: number;
  errors: number;
  uptimeMs: number;
  tokens?: TokenTotals;
}

// ── SSE messages ─────────────────────────────────────────────────
export type SSEMessage =
  | { type: 'snapshot'; events: DashboardEvent[]; stats: Stats }
  | { type: 'event';    event: DashboardEvent;   stats: Stats }
  | { type: 'reset';    stats: Stats }
  | { type: 'tokens';   tokens: TokenTotals };

// ── Agents graph ─────────────────────────────────────────────────
export interface AgentNodeData extends Record<string, unknown> {
  sessionId: string;
  agentType: string;
  agentId: string | null;
  label: string;
  eventCount: number;
  status: 'active' | 'stopped';
  modeLabel: string;
}
