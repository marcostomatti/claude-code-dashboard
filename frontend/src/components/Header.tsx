import { useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { ResetModal } from './ResetModal';
import { ModelChip } from './ModelChip';
import { useDashboardStore } from '@/store/dashboardStore';
import { fmtUptime } from '@/lib/utils';

export function Header() {
  const { connected, stats, applyReset } = useDashboardStore();
  // Derive last-seen permission mode from most recent event (if any)
  const lastMode = useDashboardStore((s) =>
    s.events.find((e) => e._mode)?._mode
  );
  const [showReset, setShowReset] = useState(false);

  async function handleReset() {
    try {
      await fetch('/api/reset', { method: 'POST' });
    } catch {
      // If fetch fails (e.g. dev server not up), still clear local state
      applyReset({ total: 0, byType: {}, byTool: {}, sessions: 0, agents: 0, errors: 0, uptimeMs: 0 });
    }
    setShowReset(false);
  }

  return (
    <>
      <header
        className="flex items-center gap-3 px-4 shrink-0"
        style={{
          height: '48px',
          background: 'var(--bg2)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 mr-2">
          <div
            className="flex items-center justify-center rounded-md"
            style={{
              width: 26, height: 26,
              background: 'linear-gradient(135deg, #7c6af7, #5ab4f5)',
            }}
          >
            <Zap size={13} className="text-white" />
          </div>
          <span className="font-semibold text-sm text-white tracking-tight">
            Claude Code <span style={{ color: 'var(--muted)', fontWeight: 400 }}>· Monitor</span>
          </span>
        </div>

        {/* Status */}
        <div className="flex items-center gap-1.5">
          <span
            className={connected ? 'status-live' : ''}
            style={{
              display: 'inline-block',
              width: 8, height: 8,
              borderRadius: '50%',
              background: connected ? 'var(--green)' : 'var(--muted)',
              boxShadow: connected ? '0 0 6px var(--green)' : 'none',
              color: connected ? 'var(--green)' : 'var(--muted)',
            }}
          />
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {/* Model chip */}
        <ModelChip tokens={stats.tokens} permissionMode={lastMode} />

        <div style={{ flex: 1 }} />

        {/* Uptime */}
        <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
          {fmtUptime(stats.uptimeMs)}
        </span>

        {/* Reset */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowReset(true)}
          className="gap-1"
        >
          <RotateCcw size={11} />
          Reset
        </Button>
      </header>

      <ResetModal
        open={showReset}
        onConfirm={handleReset}
        onCancel={() => setShowReset(false)}
      />
    </>
  );
}
