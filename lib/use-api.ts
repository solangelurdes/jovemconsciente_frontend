"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorText } from "./api";

const REFRESH = "jc:refresh";

// Pede a todas as listas abertas que recarreguem (ex.: chegou um aviso pelo socket)
export const refreshAll = () => window.dispatchEvent(new Event(REFRESH));

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    apiFetch<T>(path).then(
      (result) => {
        if (!alive) return;
        setData(result);
        setError("");
      },
      (err) => alive && setError(errorText(err))
    );
    return () => {
      alive = false;
    };
  }, [path, version]);

  useEffect(() => {
    window.addEventListener(REFRESH, reload);
    return () => window.removeEventListener(REFRESH, reload);
  }, [reload]);

  return { data, error, reload };
}
