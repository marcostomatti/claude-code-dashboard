import { Handle, Position } from '@xyflow/react';
import { Badge } from './ui/badge';
import type { AgentNodeData } from '@/types';

interface Props {
  data: AgentNodeData;
  selected: boolean;
}

export function AgentNode({ data, selected }: Props) {
  const isActive = data.status === 'active';
  const accentColor = isActive ? '#e879f9' : '#5a6175';

  return (
    <div
      style={{
        background: 'var(--bg2)',
        border: `1px solid ${selected ? accentColor : 'var(--border)'}`,
        borderLeft: `3px solid ${accentColor}`,
        borderRadius: 8,
        padding: '8px 12px',
        minWidth: 160,
        maxWidth: 220,
        boxShadow: isActive ? `0 0 12px ${accentColor}22` : 'none',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: 'var(--border)', border: 'none' }} />

      <div className="flex items-center gap-2 mb-1">
        <span
          style={{
            width: 7, height: 7,
            borderRadius: '50%',
            background: isActive ? '#e879f9' : 'var(--muted)',
            boxShadow: isActive ? '0 0 5px #e879f9' : 'none',
            display: 'inline-block',
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: 'white',
            fontFamily: 'var(--font-mono)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {data.agentType}
        </span>
      </div>

      <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>
        …{data.sessionId.slice(-8)}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <Badge color={isActive ? '#e879f9' : 'var(--muted)'}>
          {isActive ? 'active' : 'stopped'}
        </Badge>
        <Badge color="var(--muted)">
          {data.modeLabel}
        </Badge>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--muted)' }}>
          {data.eventCount} events
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} style={{ background: 'var(--border)', border: 'none' }} />
    </div>
  );
}
