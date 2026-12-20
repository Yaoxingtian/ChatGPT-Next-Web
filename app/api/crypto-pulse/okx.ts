import type { Asset, CryptoPulse, Perpetual } from "../../markets/pulse";
import { day, download } from "../brief/sources";

const api = "https://www.okx.com/api/v5/public/";

type OkxRow = {
  instId: string;
  ts?: string;
  fundingRate?: string;
  fundingTime?: string;
  oiUsd?: string;
  ctValCcy?: string;
  ctVal?: string;
  details?: { ts: string; sz: string; bkPx: string }[];
};

async function readOkx(
  instrument: string,
  path: string,
  ttl = 60,
): Promise<OkxRow | undefined> {
  try {
    const result = JSON.parse(await download(api + path, ttl));
    if (result.code === "0" && Array.isArray(result.data)) {
      return result.data.find((row: OkxRow) => row?.instId === instrument);
    }
  } catch {
    // Missing data is not a zero rate, position or liquidation.
  }
}

function decimal(value?: string) {
  if (typeof value !== "string" || !value.trim()) return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

export async function readPerpetual(asset: Asset): Promise<Perpetual> {
  const instrument = `${asset}-USDT-SWAP`;
  const [funding, interest] = await Promise.all([
    readOkx(instrument, `funding-rate?instId=${instrument}`),
    readOkx(instrument, `open-interest?instType=SWAP&instId=${instrument}`),
  ]);
  const now = Date.now();
  const settlement = Number(funding?.fundingTime);
  const snapshot = Number(interest?.ts);
  const rate = decimal(funding?.fundingRate);
  const oi = decimal(interest?.oiUsd);
  const validRate =
    rate !== null && settlement >= now && settlement <= now + day;
  const validOi = oi !== null && oi >= 0 && Math.abs(snapshot - now) < 600_000;
  return {
    asset,
    instrument,
    source: "OKX",
    url: `https://www.okx.com/zh-hans/trade-swap/${instrument.toLowerCase()}`,
    fundingRate: validRate ? rate : null,
    fundingTime: validRate ? new Date(settlement).toISOString() : null,
    openInterestUsd: validOi ? oi : null,
    openInterestTime: validOi ? new Date(snapshot).toISOString() : null,
  };
}

async function sample(asset: Asset) {
  const instrument = `${asset}-USDT-SWAP`;
  const path = `liquidation-orders?instType=SWAP&uly=${asset}-USDT&state=filled&limit=100`;
  const [orders, contract] = await Promise.all([
    readOkx(instrument, path),
    readOkx(instrument, `instruments?instType=SWAP&instId=${instrument}`, 3600),
  ]);
  const size = Number(contract?.ctVal);
  const details = orders?.details;
  if (contract?.ctValCcy !== asset || !(size > 0) || !Array.isArray(details))
    return null;

  // OKX reports contracts, not coins. bkPx is bankruptcy price, not fill price.
  let total = 0;
  let count = 0;
  const now = Date.now();
  for (const order of details) {
    const age = now - Number(order?.ts);
    if (!(age >= 0 && age < day && +order.sz > 0 && +order.bkPx > 0)) continue;
    total += +order.sz * size * +order.bkPx;
    count++;
  }
  if (!count || !Number.isFinite(total)) return null;
  return { asset, count, total, url: api + path };
}

export async function readLiquidations(
  assets: Asset[],
): Promise<CryptoPulse["liquidations"]> {
  const rows = await Promise.all(
    assets.map((a) => sample(a).catch(() => null)),
  );
  const samples = rows.filter(
    (row): row is NonNullable<typeof row> => row !== null,
  );
  const labels = samples.map((s) => `${s.asset} ${s.count} 笔`).join("、");
  return {
    source: "OKX",
    url:
      samples[0]?.url ??
      "https://www.okx.com/docs-v5/zh/#public-data-websocket-liquidation-orders-channel",
    sampleSources: samples.map(({ asset, url }) => ({
      source: `OKX ${asset}`,
      url,
    })),
    scope: samples.length
      ? `USDT 永续近 24h 强平样本（${labels}），按破产价及 1 USDT ≈ 1 USD 估算，非全量`
      : "BTC、ETH USDT 永续近 24h 强平样本暂不可用",
    usd: samples.length
      ? Math.round(samples.reduce((sum, row) => sum + row.total, 0))
      : null,
  };
}
