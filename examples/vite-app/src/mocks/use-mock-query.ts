import { useLocation, type CollectionVariables } from "@tailor-platform/app-shell";
import { useEffect, useMemo, useState } from "react";

const simulatedError = new Error("Simulated query failure");

export function useMockQuery(variables: CollectionVariables) {
  const { search } = useLocation();
  const [attempt, setAttempt] = useState(0);
  const fail = attempt === 0 && new URLSearchParams(search).get("demoError") === "1";
  const request = useMemo(() => ({ variables, attempt, fail }), [variables, attempt, fail]);
  const [resolved, setResolved] = useState<typeof request | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setResolved(request), 350);
    return () => clearTimeout(timer);
  }, [request]);

  const loading = resolved !== request;
  return {
    loading,
    error: !loading && request.fail ? simulatedError : null,
    retry: () => setAttempt((current) => current + 1),
  };
}
