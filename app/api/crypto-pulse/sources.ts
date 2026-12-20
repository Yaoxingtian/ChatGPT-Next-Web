import { XMLParser } from "fast-xml-parser";
import type { Story } from "../../markets/brief";
import type { Asset, EtfFlow } from "../../markets/pulse";
import { beijing, day, download } from "../brief/sources";

const scales: Record<string, number> = { "": 1, K: 1e3, M: 1e6, B: 1e9 };

// Only the finalized daily table, never a provisional "as of" headline.
export function latestFlow(html: string, now: number) {
  const table = html.match(/<table\b[^]*?<\/table>/gi)?.find((t) =>
    t
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .startsWith("Date Net flow Value traded"),
  );
  if (!table) return null;

  const today = new Date(now).toLocaleDateString("sv-SE", {
    timeZone: "America/New_York",
  });
  const rows = table.matchAll(
    /<tr\b[^>]*>\s*<td\b[^>]*>\s*(\d{4}-\d\d-\d\d)\s*<\/td>\s*<td\b[^>]*>\s*([+-]?)\$(\d+(?:\.\d+)?)([KMB]?)\s*<\/td>/gi,
  );
  let latest: { date: string; netUsd: number } | null = null;
  for (const [, date, sign, amount, unit] of rows) {
    const d = new Date(date);
    const netUsd = Math.round(Number(sign + amount) * scales[unit]);
    if (
      !Number.isSafeInteger(netUsd) ||
      !(d.getTime() >= now - 10 * day) ||
      d.toISOString().slice(0, 10) !== date ||
      d.getUTCDay() % 6 === 0 ||
      date > today ||
      (latest && date <= latest.date)
    )
      continue;
    latest = { date, netUsd };
  }
  return latest;
}

export async function readEtf(asset: Asset): Promise<EtfFlow> {
  const url = `https://bykaranteli.com/etf/${asset.toLowerCase()}`;
  const flow = await download(url, 900)
    .then((html) => latestFlow(html, Date.now()))
    .catch(() => null);
  return {
    asset,
    source: "ByKaranteli",
    url,
    date: flow?.date ?? null,
    netUsd: flow?.netUsd ?? null,
  };
}

export const feed = {
  source: "PANews",
  url: "https://www.panewslab.com/rss.xml",
};
const cryptoTopic =
  /加密|比特币|以太|区块链|代币|稳定币|数字资产|链上|钱包|交易所|公链|跨链|巨鲸|爆仓|空投|质押|矿工|BTC|ETH|SOL\b|USDT|USDC|Web3|DeFi|NFT|Hyperliquid|Binance|币安|Coinbase/i;

export async function readNews(): Promise<Story[]> {
  const parser = new XMLParser({
    parseTagValue: false,
    processEntities: false,
  });
  const items = parser.parse(await download(feed.url)).rss?.channel?.item;
  const now = Date.now();
  const stories: Story[] = [];
  const seen = new Set<string>();
  for (const item of [items].flat()) {
    if (typeof item?.title !== "string" || typeof item.link !== "string")
      continue;
    const title = item.title.replace(/\s+/g, " ").replace(/&amp;/g, "&").trim();
    const time = Date.parse(item.pubDate);
    if (
      !item.link.startsWith("https://www.panewslab.com/zh/articles/") ||
      !cryptoTopic.test(title) ||
      !(time <= now && time >= now - 7 * day) ||
      seen.has(item.link)
    )
      continue;
    seen.add(item.link);
    stories.push({
      title,
      time: beijing(time),
      source: feed.source,
      tag: "加密",
      important: /现货\s*ETF|SEC\b|监管|黑客|被盗/.test(title),
      url: item.link,
    });
  }
  return stories.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 20);
}
