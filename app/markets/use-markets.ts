import { useEffect, useState } from "react";
import { initialBrief } from "./brief";
import {
  benchmarks,
  featured,
  instruments,
  type Prices,
  readSeries,
  type Series,
} from "./markets";

export function stored<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("guanlan:" + key) ?? "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem("guanlan:" + key, JSON.stringify(value));
  } catch {
    /* Private tabs can still use in-memory state. */
  }
}

// The browser requests its own research data. Do not expose a redistribution API.
const requests = new Map<string, Promise<Series>>();
function load(id: string) {
  const pending = requests.get(id);
  if (pending) return pending;
  const url = new URL("https://www.algogp.com/api/v1/candles");
  url.search = new URLSearchParams({
    symbol: id,
    interval: "1d",
    lookbackDays: benchmarks.some((b) => b.id === id) ? "395" : "145",
  }).toString();
  const request = fetch(url, {
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15000),
  })
    .then(async (res) => {
      if (!res.ok) throw Error(String(res.status));
      const series = readSeries(await res.json(), id);
      save(id, series);
      return series;
    })
    .finally(() => requests.delete(id));
  requests.set(id, request);
  return request;
}

export function useMarkets(crypto = false) {
  const [prices, setPrices] = useState<Prices>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, reload] = useState(0);
  useEffect(() => {
    let active = true;
    const queue = Array.from(
      new Set(
        [...(crypto ? benchmarks : []), ...featured, ...instruments].map(
          (i) => i.id,
        ),
      ),
    );
    const cached: Prices = {};
    for (const id of queue) {
      const value = stored<Series | null>(id, null);
      if (
        value &&
        Array.isArray(value.points) &&
        value.points.length > 1 &&
        value.points.every(
          (p) => typeof p?.date === "string" && Number.isFinite(p.value),
        )
      )
        cached[id] = value;
    }
    setPrices((old) => ({ ...cached, ...old }));
    setLoading(true);
    setFailed([]);
    // Six concurrent reads; a refresh within the freshness window only retries missing symbols.
    const next = async () => {
      while (active && queue.length) {
        const id = queue.shift()!;
        const oldHistory =
          benchmarks.some((b) => b.id === id) &&
          cached[id]?.points.length === 90;
        if (!oldHistory && Date.now() - (cached[id]?.fetched || 0) < 30 * 60000)
          continue;
        try {
          const series = await load(id);
          if (active) setPrices((old) => ({ ...old, [id]: series }));
        } catch {
          if (active) setFailed((ids) => [...ids, id]);
        }
      }
    };
    Promise.all(Array.from({ length: 6 }, next)).then(() => {
      if (active) setLoading(false);
    });
    const timer = setInterval(() => {
      if (!document.hidden) reload((n) => n + 1);
    }, 30 * 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [tick, crypto]);
  return { prices, failed, loading, retry: () => reload((n) => n + 1) };
}

export function useBrief() {
  const [brief, setBrief] = useState(initialBrief);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const res = await fetch("/api/brief", {
          signal: AbortSignal.timeout(20000),
        });
        if (!res.ok) throw Error("Brief unavailable");
        const result = await res.json();
        if (!active) return;
        setOffline(!result.updatedAt);
        setBrief((old) =>
          result.updatedAt || !old.updatedAt
            ? result
            : { ...result, news: old.news, updatedAt: old.updatedAt },
        );
      } catch {
        if (active) setOffline(true);
      }
    }
    refresh();
    const timer = setInterval(refresh, 5 * 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return { brief, offline };
}

// The two panels refresh independently: a news or ETF outage must not
// suppress quotes. Keep the last successful response visibly marked.
export function useFeed<T>(path: string, minutes: number, enabled = true) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function refresh() {
      setRefreshing(true);
      try {
        const res = await fetch(path, { signal: AbortSignal.timeout(15000) });
        if (!res.ok) throw Error("Feed unavailable");
        const value = await res.json();
        if (active) {
          setData(value);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setRefreshing(false);
      }
    }
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, minutes * 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path, minutes, enabled, tick]);
  return { data, error, refreshing, retry: () => setTick((n) => n + 1) };
}
