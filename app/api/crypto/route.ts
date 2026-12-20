import { NextResponse } from "next/server";
import { coins, type CryptoMarket } from "../../markets/crypto";
import { download } from "../brief/sources";

export const revalidate = 120;
const base = "https://api.coingecko.com/api/v3/";
const number = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

async function prices(): Promise<CryptoMarket["quotes"]> {
  const ids = coins.map((i) => i.id).join(",");
  const rows = JSON.parse(
    await download(
      `${base}coins/markets?vs_currency=usd&ids=${ids}&sparkline=true`,
      120,
    ),
  );
  const quotes: CryptoMarket["quotes"] = {};
  for (const row of rows) {
    const updated = Date.parse(row?.last_updated);
    if (
      !coins.some((c) => c.id === row?.id) ||
      !updated ||
      (number(row.current_price) ?? 0) <= 0
    )
      continue;
    const spark = row.sparkline_in_7d?.price;
    quotes[row.id] = {
      price: row.current_price,
      change: number(row.price_change_percentage_24h),
      high: number(row.high_24h),
      low: number(row.low_24h),
      volume: number(row.total_volume),
      cap: number(row.market_cap),
      week: Array.isArray(spark)
        ? spark.filter((v: unknown) => number(v) != null).slice(-168)
        : [],
      updated,
    };
  }
  return quotes;
}

async function overview(): Promise<CryptoMarket["global"]> {
  const { data } = JSON.parse(await download(base + "global", 120));
  const cap = number(data.total_market_cap.usd),
    volume = number(data.total_volume.usd),
    dominance = number(data.market_cap_percentage.btc),
    updated = number(data.updated_at);
  if (
    !cap ||
    volume == null ||
    !dominance ||
    !updated ||
    !Number.isFinite(new Date(updated * 1000).getTime())
  )
    return;
  return {
    cap,
    volume,
    dominance,
    updated: updated * 1000,
    capChange: number(data.market_cap_change_percentage_24h_usd),
    volumeChange: number(data.volume_change_percentage_24h_usd),
  };
}

async function trending(): Promise<CryptoMarket["trending"]> {
  const feed = JSON.parse(await download(base + "search/trending", 300));
  const rows: CryptoMarket["trending"] = [];
  for (const { item } of feed.coins) {
    if (
      typeof item?.id !== "string" ||
      !/^[\w-]+$/.test(item.id) ||
      typeof item.symbol !== "string" ||
      typeof item.name !== "string" ||
      number(item.data?.price) == null
    )
      continue;
    rows.push({
      id: item.id,
      code: item.symbol.toUpperCase(),
      name: item.name,
      price: item.data.price,
      change: number(item.data.price_change_percentage_24h?.usd),
    });
  }
  return rows.slice(0, 10);
}

async function sentiment(): Promise<CryptoMarket["mood"]> {
  const { data } = JSON.parse(
    await download("https://api.alternative.me/fng/", 3600),
  );
  const score = Number(data[0].value),
    updated = Number(data[0].timestamp) * 1000;
  if (
    /^\d+$/.test(data[0].value) &&
    score <= 100 &&
    Number.isFinite(new Date(updated).getTime()) &&
    updated > 0
  )
    return { score, updated };
}

export async function GET() {
  if (process.env.BUILD_APP) return NextResponse.json({});
  const [quotes, global, mood, hot] = await Promise.all([
    prices().catch(() => ({})),
    overview().catch(() => undefined),
    sentiment().catch(() => undefined),
    trending().catch(() => []),
  ]);
  return NextResponse.json({
    quotes,
    global,
    mood,
    trending: hot,
    fetched: Date.now(),
  } satisfies CryptoMarket);
}
