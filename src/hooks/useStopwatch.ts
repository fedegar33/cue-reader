import { useEffect, useRef, useState } from 'react';

export function formatElapsed(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return `${hours ? `${hours}:` : ''}${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function useStopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);
  const accumulated = useRef(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed(accumulated.current + Date.now() - startedAt.current), 250);
    return () => clearInterval(timer);
  }, [running]);
  function toggle() {
    if (running) {
      accumulated.current += Date.now() - startedAt.current;
      setElapsed(accumulated.current);
    } else startedAt.current = Date.now();
    setRunning(value => !value);
  }
  function reset() { accumulated.current = 0; startedAt.current = Date.now(); setElapsed(0); }
  return { elapsed, running, toggle, reset };
}
