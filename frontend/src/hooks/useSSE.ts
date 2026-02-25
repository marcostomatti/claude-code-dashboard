import { useEffect, useRef } from 'react';
import { useDashboardStore } from '../store/dashboardStore';
import type { SSEMessage } from '../types';

const SSE_URL = '/stream';
const RECONNECT_MS = 3000;

export function useSSE() {
  const esRef = useRef<EventSource | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const { applySnapshot, applyEvent, applyReset, applyTokens, setConnected } = useDashboardStore();

  useEffect(() => {
    function connect() {
      setConnected(false);
      const es = new EventSource(SSE_URL);
      esRef.current = es;

      es.onopen = () => setConnected(true);

      es.onmessage = (e: MessageEvent) => {
        const msg: SSEMessage = JSON.parse(e.data as string);
        if      (msg.type === 'snapshot') applySnapshot(msg.events, msg.stats);
        else if (msg.type === 'event')   applyEvent(msg.event, msg.stats);
        else if (msg.type === 'reset')   applyReset(msg.stats);
        else if (msg.type === 'tokens')  applyTokens(msg.tokens);
      };

      es.onerror = () => {
        setConnected(false);
        es.close();
        timerRef.current = setTimeout(connect, RECONNECT_MS);
      };
    }

    connect();

    return () => {
      esRef.current?.close();
      clearTimeout(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
