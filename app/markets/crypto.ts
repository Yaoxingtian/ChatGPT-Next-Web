const catalog = [
  ["bitcoin", "BTC", "比特币", "核心", "#ee941c"],
  ["ethereum", "ETH", "以太坊", "核心", "#637ced"],
  ["solana", "SOL", "Solana", "公链", "#5945a3"],
  ["binancecoin", "BNB", "币安币", "公链", "#dca00d"],
  ["ripple", "XRP", "瑞波币", "公链", "#283742"],
  ["cardano", "ADA", "卡尔达诺", "公链", "#2567b9"],
  ["sui", "SUI", "Sui", "公链", "#449fdf"],
  ["bittensor", "TAO", "Bittensor", "AI", "#313e44"],
  ["render-token", "RENDER", "Render", "AI", "#d54f43"],
  ["fetch-ai", "FET", "Fetch.ai", "AI", "#395dae"],
  ["chainlink", "LINK", "Chainlink", "DeFi", "#315bd5"],
  ["aave", "AAVE", "Aave", "DeFi", "#8b6fc4"],
  ["uniswap", "UNI", "Uniswap", "DeFi", "#dd5091"],
  ["dogecoin", "DOGE", "狗狗币", "Meme", "#b69738"],
  ["pepe", "PEPE", "Pepe", "Meme", "#4b9749"],
  ["shiba-inu", "SHIB", "柴犬币", "Meme", "#e36822"],
  ["tether", "USDT", "泰达币", "稳定币", "#28947a"],
  ["usd-coin", "USDC", "USD Coin", "稳定币", "#2678c6"],
];

export const coins = catalog.map(([id, code, name, category, color]) => ({
  id,
  code,
  name,
  category,
  color,
  group: "加密市场" as const,
}));
export type Coin = (typeof coins)[number];
export type Spot = {
  price: number;
  change: number | null;
  volume: number | null;
  cap: number | null;
  high: number | null;
  low: number | null;
  week: number[];
  updated: number;
};
export type CryptoMarket = {
  quotes: Partial<Record<string, Spot>>;
  global?: {
    cap: number;
    volume: number;
    dominance: number;
    capChange: number | null;
    volumeChange: number | null;
    updated: number;
  };
  mood?: { score: number; updated: number };
  trending: {
    id: string;
    code: string;
    name: string;
    price: number;
    change: number | null;
  }[];
  fetched: number;
};

export function coinPrice(value: number) {
  // Preserve small token prices and stablecoin depegs.
  return (
    "$" +
    value.toLocaleString(
      "en-US",
      value < 1.01
        ? { maximumSignificantDigits: 6, minimumFractionDigits: 2 }
        : {
            minimumFractionDigits: 2,
            maximumFractionDigits: value < 10 ? 4 : 2,
          },
    )
  );
}

export function rankedCoins(quotes: CryptoMarket["quotes"], mode: string) {
  if (mode === "全部") return coins;
  const field = mode === "成交额" ? "volume" : "change";
  const sign = mode === "跌幅榜" ? -1 : 1;
  return coins
    .filter((i) => {
      const n = quotes[i.id]?.[field];
      return n != null && (field === "volume" || sign * n > 0);
    })
    .sort((a, b) => sign * (quotes[b.id]![field]! - quotes[a.id]![field]!));
}
