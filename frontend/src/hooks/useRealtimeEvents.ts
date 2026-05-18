import { useEffect, useState } from 'react';

const wsUrl = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080/ws/events';

export interface RealtimeEvent {
  type: string;
  event?: {
    id?: string;
    source?: string;
    label?: string;
    confidence?: number;
    trackId?: string;
    sector?: string;
    timestamp?: string;
  };
  time?: string;
}

export function useRealtimeEvents() {
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed' | 'fallback'>('connecting');

  useEffect(() => {
    let socket: WebSocket | null = null;

    try {
      socket = new WebSocket(wsUrl);
    } catch {
      setStatus('fallback');
      return undefined;
    }

    socket.onopen = () => setStatus('open');
    socket.onclose = () => setStatus('closed');
    socket.onerror = () => setStatus('fallback');
    socket.onmessage = (message) => {
      try {
        const event = JSON.parse(message.data) as RealtimeEvent;
        setEvents((current) => [event, ...current].slice(0, 8));
      } catch {
        setEvents((current) => [{ type: 'unparsed.message', time: new Date().toISOString() }, ...current].slice(0, 8));
      }
    };

    return () => {
      socket?.close();
    };
  }, []);

  return { events, status };
}
