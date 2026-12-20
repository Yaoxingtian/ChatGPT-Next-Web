import { NextResponse } from "next/server";
import type { Asset, CryptoPulse } from "../../markets/pulse";
import { readLiquidations, readPerpetual } from "./okx";
import { feed, readEtf, readNews } from "./sources";

export const revalidate = 60;
const assets: Asset[] = ["BTC", "ETH"];

export async function GET() {
  if (process.env.BUILD_APP) return NextResponse.json({});
  const [etfs, perpetuals, liquidations, news] = await Promise.all([
    Promise.all(assets.map(readEtf)),
    Promise.all(assets.map(readPerpetual)),
    readLiquidations(assets),
    readNews().catch(() => []),
  ]);
  const pulse: CryptoPulse = {
    etfs,
    perpetuals,
    liquidations,
    news,
    newsSources: [feed],
    updatedAt: new Date().toISOString(),
  };
  return NextResponse.json(pulse, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
