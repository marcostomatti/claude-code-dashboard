import { useMemo } from 'react';
import {
  ReactFlow, Background, Controls, MiniMap,
  MarkerType, type Node, type Edge,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from '@dagrejs/dagre';
import { Bot } from 'lucide-react';
import { AgentNode } from './AgentNode';
import { useDashboardStore } from '@/store/dashboardStore';
import type { AgentNodeData, DashboardEvent } from '@/types';

const NODE_W = 200;
const NODE_H = 90;
const nodeTypes = { agentNode: AgentNode };

function deriveGraph(events: DashboardEvent[]) {
  // Process oldest → newest
  const ordered = [...events].reverse();
  const sessionMap = new Map<string, AgentNodeData>();
  const edgeSet = new Map<string, Edge>();

  for (const ev of ordered) {
    const sid = ev.session_id;
    if (!sid) continue;

    if (!sessionMap.has(sid)) {
      sessionMap.set(sid, {
        sessionId: sid,
        agentType: ev.agent_type ?? (ev._synthetic ? 'main' : 'session'),
        agentId: ev.agent_id ?? null,
        label: `${ev.agent_type ?? 'session'} (…${sid.slice(-6)})`,
        eventCount: 0,
        status: 'active',
        modeLabel: ev._mode ?? 'main',
      });
    }
    sessionMap.get(sid)!.eventCount++;

    // SubagentStart: current session is parent, agent_id will become child session_id
    if (ev.hook_event_name === 'SubagentStart' && ev.agent_id) {
      const childId = ev.agent_id;
      const edgeId = `${sid}->${childId}`;
      if (!edgeSet.has(edgeId)) {
        edgeSet.set(edgeId, {
          id: edgeId,
          source: sid,
          target: childId,
          type: 'smoothstep',
          animated: true,
          markerEnd: { type: MarkerType.ArrowClosed, color: '#e879f9' },
          style: { stroke: '#e879f940', strokeWidth: 1.5 },
        });
      }
      // Pre-create the child node if not yet seen
      if (!sessionMap.has(childId)) {
        sessionMap.set(childId, {
          sessionId: childId,
          agentType: ev.agent_type ?? 'subagent',
          agentId: childId,
          label: `subagent (…${childId.slice(-6)})`,
          eventCount: 0,
          status: 'active',
          modeLabel: ev._mode ?? 'main',
        });
      }
    }

    // SubagentStop: mark child as stopped
    if (ev.hook_event_name === 'SubagentStop' && ev.agent_id) {
      const child = sessionMap.get(ev.agent_id);
      if (child) child.status = 'stopped';
    }
    if (ev.hook_event_name === 'Stop') {
      const node = sessionMap.get(sid);
      if (node) node.status = 'stopped';
    }
  }

  // Dagre layout
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 80 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const [id] of sessionMap) {
    g.setNode(id, { width: NODE_W, height: NODE_H });
  }
  for (const [, edge] of edgeSet) {
    if (sessionMap.has(edge.source) && sessionMap.has(edge.target)) {
      g.setEdge(edge.source, edge.target);
    }
  }
  dagre.layout(g);

  const nodes: Node[] = [];
  for (const [id, data] of sessionMap) {
    const pos = g.node(id);
    nodes.push({
      id,
      type: 'agentNode',
      position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 },
      data,
    });
  }

  const edges = [...edgeSet.values()].filter(
    (e) => sessionMap.has(e.source) && sessionMap.has(e.target)
  );

  return { nodes, edges };
}

export function AgentsGraph() {
  const { events } = useDashboardStore();

  // Only rebuild when relevant events change
  const agentEvents = useMemo(
    () => events.filter((e) =>
      e.hook_event_name === 'SubagentStart' ||
      e.hook_event_name === 'SubagentStop' ||
      e.hook_event_name === 'SessionStart' ||
      e.hook_event_name === 'Stop' ||
      !!e.session_id
    ),
    [events]
  );

  const { nodes, edges } = useMemo(() => deriveGraph(agentEvents), [agentEvents]);

  if (nodes.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 flex-1"
        style={{ color: 'var(--muted)' }}
      >
        <Bot size={40} style={{ opacity: 0.15 }} />
        <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: 14 }}>No agents yet</p>
        <p style={{ fontSize: 12, textAlign: 'center', maxWidth: 260, lineHeight: 1.6 }}>
          Sub-agents spawn when Claude uses the Task tool.<br />
          Their hierarchy will appear here as a live graph.
        </p>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, minHeight: 0 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--border)"
        />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(n) => {
            const d = n.data as AgentNodeData;
            return d.status === 'active' ? '#e879f9' : '#5a6175';
          }}
          maskColor="rgba(13,15,20,.7)"
          style={{ bottom: 10, right: 10 }}
        />
      </ReactFlow>
    </div>
  );
}
