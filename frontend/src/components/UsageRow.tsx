import { ArrowDownToLine, ArrowUpFromLine, Database, Cpu, DollarSign } from 'lucide-react';
import { useDashboardStore } from '@/store/dashboardStore';
import type { TokenTotals } from '@/types';

// ── Token formatter ──────────────────────────────────────────────
function fmtTokens(n: number): string {
  if (n === 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function fmtCost(usd: number): string {
  if (usd === 0) return '$0.00';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  if (usd < 1)    return `$${usd.toFixed(3)}`;
  return `$${usd.toFixed(2)}`;
}

// ── Individual chip ───────────────────────────────────────────────
interface ChipProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  dim?: boolean;
  wide?: boolean;
}

function UsageChip({ icon, label, value, color, dim, wide }: ChipProps) {
  return (
    <div
      className="flex items-center gap-2 rounded-lg px-3 py-2"
      style={{
        background: 'var(--bg2)',
        border: `1px solid var(--border)`,
        opacity: dim ? 0.5 : 1,
        minWidth: wide ? 130 : 110,
        flex: 1,
      }}
    >
      <div
        className="flex items-center justify-center rounded-md shrink-0"
        style={{ width: 26, height: 26, background: `${color}18`, color }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div
          className="font-bold tabular-nums leading-none"
          style={{ fontSize: 15, color: dim ? 'var(--muted)' : 'white', fontFamily: 'var(--font-mono)' }}
        >
          {value}
        </div>
        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2, whiteSpace: 'nowrap' }}>
          {label}
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────
export function UsageRow() {
  const tokens: TokenTotals = useDashboardStore(
    (s) => s.stats.tokens ?? { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, costUSD: 0 }
  );

  const hasData = tokens.inputTokens > 0 || tokens.outputTokens > 0;

  // Total non-cached tokens billed = input + output + cacheWrite; cacheRead is much cheaper
  const totalBilled = tokens.inputTokens + tokens.outputTokens + tokens.cacheWriteTokens;

  return (
    <div
      className="flex items-center gap-2 px-4 shrink-0 overflow-x-auto"
      style={{
        paddingTop: 8,
        paddingBottom: 8,
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg)',
      }}
    >
      {/* Label */}
      <span
        className="shrink-0 uppercase tracking-widest"
        style={{ fontSize: 9, color: 'var(--muted)', letterSpacing: '0.1em', minWidth: 48 }}
      >
        Usage
      </span>

      <UsageChip
        icon={<ArrowDownToLine size={13} />}
        label="Input tokens"
        value={fmtTokens(tokens.inputTokens)}
        color="#7c6af7"
        dim={!hasData}
      />
      <UsageChip
        icon={<ArrowUpFromLine size={13} />}
        label="Output tokens"
        value={fmtTokens(tokens.outputTokens)}
        color="#4eca8b"
        dim={!hasData}
      />
      <UsageChip
        icon={<Database size={13} />}
        label="Cache write"
        value={fmtTokens(tokens.cacheWriteTokens)}
        color="#f5a623"
        dim={!hasData}
      />
      <UsageChip
        icon={<Cpu size={13} />}
        label="Cache read"
        value={fmtTokens(tokens.cacheReadTokens)}
        color="#5ab4f5"
        dim={!hasData}
      />

      {/* Divider */}
      <div style={{ width: 1, height: 28, background: 'var(--border)', flexShrink: 0, margin: '0 4px' }} />

      <UsageChip
        icon={<DollarSign size={13} />}
        label="Est. cost (USD)"
        value={fmtCost(tokens.costUSD)}
        color={tokens.costUSD > 1 ? '#f06a6a' : '#4eca8b'}
        dim={!hasData}
        wide
      />

      {/* Context note */}
      {!hasData && (
        <span style={{ fontSize: 10, color: 'var(--muted)', whiteSpace: 'nowrap', marginLeft: 4 }}>
          — available once hooks fire with <code style={{ fontFamily: 'var(--font-mono)' }}>transcript_path</code>
        </span>
      )}
    </div>
  );
}
