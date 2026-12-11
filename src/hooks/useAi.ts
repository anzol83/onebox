import { useCallback, useEffect, useRef, useState } from 'react';
import { requestAi, getAiStatus, AiError, DEFAULT_AI_MAX_CHARS, type AiTask } from '../services/ai';

/** Shared state machine for the AI-backed writing tools. */
export function useAi<T>(task: AiTask) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [maxChars, setMaxChars] = useState(DEFAULT_AI_MAX_CHARS);
  const [result, setResult] = useState<T | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;
    getAiStatus().then((s) => {
      if (!alive) return;
      if (s.available === false) setUnavailable(true);
      setMaxChars(s.maxChars);
    });
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  const run = useCallback(
    async (text: string, option?: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      setResult(null);
      try {
        setResult(await requestAi<T>({ task, text, option }, controller.signal));
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof AiError && err.code === 'UNAVAILABLE') setUnavailable(true);
        else setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      } finally {
        if (abortRef.current === controller) setLoading(false);
      }
    },
    [task],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setLoading(false);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  return { run, reset, cancel, loading, error, result, unavailable, maxChars };
}
