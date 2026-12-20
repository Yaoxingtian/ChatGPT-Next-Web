export const groups = [
  "全球股指",
  "美股焦点",
  "大宗商品",
  "外汇",
  "美债",
] as const;
export type Group = (typeof groups)[number];
export type Instrument = {
  id: string;
  code: string;
  name: string;
  group: Group;
  icon: string;
};

const catalog: [string, string, string, string][][] = [
  [
    ["^GSPC", "SPX", "标普500", "US"],
    ["^IXIC", "IXIC", "纳斯达克", "US"],
    ["^DJI", "DJI", "道琼斯", "US"],
    ["000001.SS", "SSE", "上证指数", "CN"],
    ["^HSI", "HSI", "恒生指数", "HK"],
    ["^N225", "N225", "日经225", "JP"],
    ["^GDAXI", "DAX", "德国DAX", "DE"],
    ["^FTSE", "FTSE", "富时100", "GB"],
    ["^FCHI", "CAC", "法国CAC40", "FR"],
    ["^VIX", "VIX", "波动率指数", "US"],
  ],
  [
    ["AAPL", "AAPL", "苹果", "US"],
    ["MSFT", "MSFT", "微软", "US"],
    ["NVDA", "NVDA", "英伟达", "US"],
    ["GOOGL", "GOOGL", "谷歌", "US"],
    ["AMZN", "AMZN", "亚马逊", "US"],
    ["META", "META", "Meta", "US"],
    ["TSLA", "TSLA", "特斯拉", "US"],
    ["TSM", "TSM", "台积电 ADR", "US"],
  ],
  [
    ["GC=F", "GC", "黄金期货", "gold"],
    ["CL=F", "CL", "WTI原油", "oil"],
    ["BZ=F", "BZ", "布伦特原油", "oil"],
    ["SI=F", "SI", "白银期货", "metal"],
    ["HG=F", "HG", "铜期货", "metal"],
  ],
  [
    ["USD/CNY", "USD/CNY", "美元兑人民币", "CN"],
    ["EUR/USD", "EUR/USD", "欧元兑美元", "EU"],
    ["USD/JPY", "USD/JPY", "美元兑日元", "JP"],
    ["GBP/USD", "GBP/USD", "英镑兑美元", "GB"],
  ],
  [
    ["^TNX", "US10Y", "美国10年期国债", "US"],
    ["^FVX", "US5Y", "美国5年期国债", "US"],
    ["^TYX", "US30Y", "美国30年期国债", "US"],
  ],
];
export const instruments: Instrument[] = catalog.flatMap((rows, i) =>
  rows.map(([id, code, name, icon]) => ({
    id,
    code,
    name,
    icon,
    group: groups[i],
  })),
);
export const featured = ["SPX", "IXIC", "GC", "CL", "US10Y", "USD/CNY"].map(
  (code) => instruments.find((item) => item.code === code)!,
);
export type Point = { date: string; value: number };
export type Series = { points: Point[]; source: string; fetched: number };
export type Prices = Partial<Record<string, Series>>;

export const benchmarks = [
  { id: "BTC/USD", name: "BTC", color: "#e69125" },
  { id: "GC=F", name: "黄金", color: "#119782" },
  { id: "^IXIC", name: "纳斯达克", color: "#5878da" },
  { id: "^GSPC", name: "标普500", color: "#b163a2" },
  { id: "ETH/USD", name: "ETH", color: "#7c68cc" },
  { id: "SOL/USD", name: "SOL", color: "#489cc1" },
];

// Compare only dates present in every selected series. Never use the last
// weekday's close as an invented weekend observation for stocks or gold.
export function compareReturns(
  prices: Prices,
  ids: string[],
  days: number,
  now = Date.now(),
) {
  const maps = ids.map(
    (id) => new Map(prices[id]?.points.map((p) => [p.date, p.value])),
  );
  if (!maps.length) return;
  const today = new Date(now).toISOString().slice(0, 10);
  const common = Array.from(maps[0].keys()).filter(
    (date) => date < today && maps.every((m) => m.has(date)),
  );
  const end = common.at(-1);
  if (!end) return;
  const target = Date.parse(end) - days * 86400000;
  const start = common.filter((date) => Date.parse(date) <= target).at(-1);
  if (
    !start ||
    target - Date.parse(start) > 7 * 86400000 ||
    maps.some((m) => !m.get(start))
  )
    return;
  const dates = common.slice(common.indexOf(start));
  const lines = maps.map((m) =>
    dates.map((date) => (m.get(date)! / m.get(start)! - 1) * 100),
  );
  return { dates, lines };
}

export function readSeries(raw: unknown, id: string): Series {
  const data = raw as {
    symbol: string;
    source: string;
    candles: { time: number; close: number }[];
  };
  if (
    !data ||
    data.symbol !== id ||
    !Array.isArray(data.candles) ||
    typeof data.source !== "string"
  )
    throw Error("Unexpected market response");
  const observed = new Map<string, number>();
  for (const bar of data.candles) {
    if (
      !Number.isFinite(bar?.close) ||
      !(bar.time > 0 && bar.time * 1000 <= Date.now())
    )
      continue;
    // Keep the session date (not the date the browser downloaded the bar).
    const date = new Date(bar.time * 1000).toISOString().slice(0, 10);
    observed.set(date, bar.close);
  }
  if (observed.size < 2) throw Error("No comparable observations");
  const points = Array.from(observed, ([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-396);
  return { points, source: data.source, fetched: Date.now() };
}

export function quote(series: Series, days = 1) {
  const { points } = series;
  const last = points[points.length - 1];
  const prior = points[Math.max(0, points.length - days - 1)];
  const change = last.value - prior.value;
  return {
    ...last,
    change,
    percent: prior.value ? (change / Math.abs(prior.value)) * 100 : null,
  };
}

export function price(n: number, group: Group, signed = false) {
  const digits = group === "外汇" ? 4 : group === "美债" ? 3 : 2;
  return (
    (signed && n > 0 ? "+" : "") +
    n.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }) +
    (group === "美债" ? "%" : "")
  );
}

export function movement(
  series: Series,
  group: Group,
  days = 1,
  basisPoints = group === "美债",
) {
  const { change, percent } = quote(series, days);
  const n = basisPoints ? change * 100 : percent;
  return n === null
    ? "—"
    : (n > 0 ? "+" : "") +
        n.toFixed(basisPoints ? 1 : 2) +
        (basisPoints ? " bp" : "%");
}

export function chinaDate(time: string | number) {
  return new Date(new Date(time).getTime() + 8 * 3600000).toISOString();
}
