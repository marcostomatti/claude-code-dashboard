import { Brain, Cpu, ChevronDown } from 'lucide-react';
import type { TokenTotals } from '@/types';

// ── Helpers ───────────────────────────────────────────────────────

/** "claude-sonnet-4-6-20251022" → "sonnet-4-6" */
function shortName(model: string): string {
  return model.replace(/^claude-/, '').replace(/-\d{8}$/, '');
}

/** Derive family label and accent colour from model string */
function modelFamily(model: string): { label: string; color: string } {
  const m = model.toLowerCase();
  if (m.includes('opus'))   return { label: 'Opus',   color: '#f5a623' };
  if (m.includes('haiku'))  return { label: 'Haiku',  color: '#4eca8b' };
  return                           { label: 'Sonnet', color: '#7c6af7' };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Tooltip row ───────────────────────────────────────────────────
function Row({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div className="flex items-center justify-between gap-4" style={{ minWidth: 220 }}>
      <span style={{ fontSize: 10, color: 'var(--muted)', flexShrink: 0 }}>{label}</span>
      <span
        style={{
          fontSize: 11,
          fontFamily: 'var(--font-mono)',
          color: accent ?? 'white',
          textAlign: 'right',
        }}
      >
        {value}
      </span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────
interface ModelChipProps {
  tokens: TokenTotals | undefined;
  permissionMode?: string;
}

export function ModelChip({ tokens, permissionMode }: ModelChipProps) {
  const model = tokens?.model;
  if (!model) return null;

  const { label: family, color } = modelFamily(model);
  const short = shortName(model);
  const hasThinking = (tokens?.thinkingBlocks ?? 0) > 0;
  const tier  = tokens?.serviceTier ? capitalize(tokens.serviceTier) : 'Standard';
  const mode  = permissionMode ?? '—';

  return (
    <div className="relative group flex items-center" style={{ zIndex: 10 }}>
      {/* ── Chip ── */}
      <div
        className="flex items-center gap-1.5 rounded-md px-2 py-1 cursor-default select-none"
        style={{
          background: 'var(--bg3)',
          border: '1px solid var(--border)',
          color,
        }}
      >
        {hasThinking
          ? <Brain size={11} style={{ flexShrink: 0 }} />
          : <Cpu   size={11} style={{ flexShrink: 0 }} />
        }
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'white' }}>{short}</span>
        <ChevronDown size={9} style={{ color: 'var(--muted)', flexShrink: 0 }} />
      </div>

      {/* ── Tooltip (shown on hover) ── */}
      <div
        className="absolute top-full left-0 mt-2 invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 pointer-events-none"
        style={{
          background: 'var(--bg3)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: '10px 12px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          minWidth: 240,
        }}
      >
        {/* Header */}
        <div
          className="flex items-center gap-2 pb-2 mb-2"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div
            className="flex items-center justify-center rounded-md"
            style={{ width: 22, height: 22, background: `${color}20`, color }}
          >
            {hasThinking ? <Brain size={11} /> : <Cpu size={11} />}
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'white' }}>Model Settings</span>
        </div>

        {/* Rows */}
        <div className="flex flex-col gap-1.5">
          <Row label="Model"    value={model} />
          <Row label="Family"   value={family} accent={color} />
          <Row
            label="Thinking"
            value={
              hasThinking
                ? `✓ ${tokens!.thinkingBlocks} block${tokens!.thinkingBlocks !== 1 ? 's' : ''} detected`
                : '— not detected'
            }
            accent={hasThinking ? '#4eca8b' : 'var(--muted)'}
          />
          <Row label="Tier"     value={tier} />
          <Row label="Mode"     value={mode} />
        </div>

        {/* Note */}
        <div
          style={{
            fontSize: 9,
            color: 'var(--muted)',
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid var(--border)',
            lineHeight: 1.4,
          }}
        >
          Thinking detection based on transcript analysis.
          Tier &amp; mode from API response metadata.
        </div>
      </div>
    </div>
  );
}
