import { useState } from "react";
import {
  Bitcoin,
  ChevronDown,
  Coins,
  Flame,
  Star,
  ArrowUpRight,
} from "lucide-react";
import {
  coins,
  rankedCoins,
  coinPrice,
  type Coin,
  type CryptoMarket,
  type Spot,
} from "./crypto";
import { chinaDate } from "./markets";
import { Favorite, Spark } from "./quotes";

export function dollars(n?: number | null) {
  if (n == null) return "—";
  const abs = Math.abs(n);
  const [scale, suffix] =
    abs >= 1e12
      ? ([1e12, "万亿"] as const)
      : abs >= 1e8
      ? ([1e8, "亿"] as const)
      : abs >= 1e4
      ? ([1e4, "万"] as const)
      : ([1, ""] as const);
  return (
    (n < 0 ? "−" : "") +
    "$" +
    (abs / scale).toLocaleString("en-US", { maximumFractionDigits: 2 }) +
    suffix
  );
}
export function stamp(n: number | string) {
  return chinaDate(n).slice(5, 16).replace("T", " ");
}
export function Percent({ n }: { n?: number | null }) {
  if (n == null) return <>—</>;
  return (
    <span className={n > 0 ? "positive" : n < 0 ? "negative" : ""}>
      {n > 0 ? "+" : ""}
      {n.toFixed(2)}%
    </span>
  );
}

function CoinIcon({ coin }: { coin: Coin }) {
  return (
    <span
      className={"gl-badge gl-token " + coin.code}
      style={{ background: coin.color }}
      aria-hidden
    >
      {coin.code === "BTC" ? (
        <Bitcoin size={18} />
      ) : coin.code === "ETH" ? (
        <svg width="14" height="19" viewBox="0 0 14 22" fill="white">
          <path d="M7 0 0 11l7 4 7-4zM0 12.5 7 22l7-9.5L7 17Z" />
          <path fill="#c5d4ff" d="M7 0v15l7-4ZM7 22v-5l7-4.5Z" />
        </svg>
      ) : coin.code === "SOL" ? (
        <svg width="16" height="14" viewBox="0 0 16 14" fill="#98f6d4">
          <path d="M3 0h13l-3 3H0zM0 5h13l3 3H3zm3 5h13l-3 3H0z" />
        </svg>
      ) : coin.code === "BNB" ? (
        "❖"
      ) : coin.code === "DOGE" ? (
        "Ð"
      ) : (
        coin.code[0]
      )}
    </span>
  );
}
function mini(spot: Spot) {
  if (spot.week.length < 2) return null;
  return (
    <Spark large points={spot.week.map((value) => ({ value, date: "" }))} />
  );
}
export function BitcoinCard({
  data,
  open,
  error,
}: {
  data?: CryptoMarket;
  open: (item: Coin) => void;
  error: boolean;
}) {
  const btc = data?.quotes.bitcoin;
  return (
    <button
      className="gl-highlight gl-panel gl-btc"
      onClick={() => open(coins[0])}
      title={
        btc
          ? `CoinGecko · ${stamp(btc.updated)} 北京时间 · 近7日走势`
          : "比特币"
      }
    >
      <span className="gl-asset">
        <CoinIcon coin={coins[0]} />
        比特币 <small>{error && btc ? "缓存" : "BTC"}</small>
      </span>
      {btc ? (
        <>
          <strong>{coinPrice(btc.price)}</strong>
          <span className="gl-change">
            <Percent n={btc.change} />
            <small>24h</small>
          </span>
          <div
            className={
              "gl-mini " + ((btc.change ?? 0) < 0 ? "negative" : "positive")
            }
          >
            {mini(btc)}
          </div>
        </>
      ) : (
        <span className={error || data ? "gl-missing" : "gl-placeholder"}>
          {error || data ? "暂无数据 · 查看详情" : ""}
        </span>
      )}
    </button>
  );
}

export function CoinDetail({
  item,
  spot,
  error,
  retry,
}: {
  item: Coin;
  spot?: Spot;
  error: boolean;
  retry: () => void;
}) {
  if (!spot)
    return (
      <div className="gl-empty">
        {error ? (
          <>
            暂无行情数据
            <button className="gl-primary" onClick={retry}>
              重试
            </button>
          </>
        ) : (
          "正在读取行情…"
        )}
      </div>
    );
  return (
    <div className="gl-detail">
      <small>
        {item.code} · {item.category} · {error ? "缓存 · " : ""}
        {stamp(spot.updated)} 北京时间
      </small>
      <div className="gl-price">
        {coinPrice(spot.price)} <Percent n={spot.change} /> <small>24h</small>
      </div>
      {spot.week.length > 1 && (
        <>
          <small>近 7 日走势 · 美元</small>
          <div
            className={
              "gl-plot " +
              (spot.week.at(-1)! >= spot.week[0] ? "positive" : "negative")
            }
          >
            {mini(spot)}
          </div>
        </>
      )}
      <div className="gl-facts">
        <div>
          <small>24h 最低</small>
          {spot.low == null ? "—" : coinPrice(spot.low)}
        </div>
        <div>
          <small>24h 最高</small>
          {spot.high == null ? "—" : coinPrice(spot.high)}
        </div>
        <div>
          <small>24h 成交额</small>
          {dollars(spot.volume)}
        </div>
      </div>
      <p>
        流通市值 {dollars(spot.cap)} · 汇总现货参考价，可能延迟。涨跌幅按滚动 24
        小时计算，与日线涨跌口径不同。
      </p>
      <a
        href={`https://www.coingecko.com/en/coins/${item.id}`}
        target="_blank"
        rel="noreferrer"
      >
        来源：CoinGecko ↗
      </a>
    </div>
  );
}

export type BoardProps = {
  data?: CryptoMarket;
  error: boolean;
  open: (item: Coin) => void;
  favorites: string[];
  toggle: (item: Coin) => void;
};
export function CoinBoard({
  data,
  error,
  open,
  favorites,
  toggle,
  watch = false,
}: BoardProps & { watch?: boolean }) {
  const [mode, sort] = useState("全部");
  const [category, filter] = useState("全部赛道");
  const [expanded, expand] = useState(false);
  const quotes = data?.quotes ?? {};
  const rows = watch
    ? coins.filter((i) => favorites.includes(i.id))
    : rankedCoins(quotes, mode).filter(
        (i) => category === "全部赛道" || i.category === category,
      );
  const limit = 8;
  const visible = expanded || watch ? rows : rows.slice(0, limit);
  const Icon = watch ? Star : Coins;
  return (
    <section className="gl-panel gl-coins" data-volume={mode === "成交额"}>
      <div className="gl-bar">
        <h2>
          <Icon />
          {watch ? "加密自选" : "币种行情"}
        </h2>
        {!watch && (
          <>
            <select
              aria-label="筛选币种分类"
              value={category}
              onChange={(e) => {
                filter(e.target.value);
                expand(false);
              }}
            >
              {["全部赛道", ...new Set(coins.map((i) => i.category))].map(
                (name) => (
                  <option key={name}>{name}</option>
                ),
              )}
            </select>
            <div className="gl-tabs">
              {["全部", "涨幅榜", "跌幅榜", "成交额"].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    sort(m);
                    expand(false);
                  }}
                  aria-pressed={m === mode}
                >
                  {m}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="gl-crow gl-c-head">
        <span>币种</span>
        <span>美元价格</span>
        <span>24h 涨跌</span>
        <span>24h 成交额</span>
        <span>近7日走势</span>
        <span>自选</span>
      </div>
      {visible.map((i) => {
        const spot = quotes[i.id];
        return (
          <div key={i.id} className="gl-crow" onClick={() => open(i)}>
            <button className="gl-asset">
              <CoinIcon coin={i} />
              <span>
                {i.code}
                <small>{i.name}</small>
              </span>
            </button>
            <span>
              {spot ? coinPrice(spot.price) : data || error ? "—" : "…"}
            </span>
            <span>
              <Percent n={spot?.change} />
            </span>
            <span>{dollars(spot?.volume)}</span>
            <span className={(spot?.change ?? 0) < 0 ? "negative" : "positive"}>
              {spot && mini(spot)}
            </span>
            <Favorite item={i} toggle={toggle} on={favorites.includes(i.id)} />
          </div>
        );
      })}
      {!visible.length && (
        <div className="gl-empty">
          {!data
            ? error
              ? "行情暂不可用"
              : "正在读取…"
            : "当前分类暂无符合条件的币种"}
        </div>
      )}
      {!watch && rows.length > limit && (
        <button
          className="gl-bottom"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? "收起" : `查看全部 ${rows.length} 个币种`}
          <ChevronDown size={15} />
        </button>
      )}
      {data && (
        <small className="gl-asof">
          {error ? "缓存 · " : ""}CoinGecko ·{" "}
          {stamp(
            Math.min(
              ...visible.map((i) => quotes[i.id]?.updated ?? data.fetched),
              data.fetched,
            ),
          )}{" "}
          （北京时间，最早报价） · 榜单仅统计所选币种
        </small>
      )}
    </section>
  );
}

export function Trending({
  data,
  error,
}: {
  data?: CryptoMarket;
  error: boolean;
}) {
  const [more, setMore] = useState(false);
  return (
    <section className="gl-panel gl-hot">
      <div className="gl-bar">
        <h2>
          <Flame />
          热搜榜
        </h2>
        <small>CoinGecko · 近 24h</small>
      </div>
      {data?.trending.slice(0, more ? 10 : 5).map((i, index) => (
        <a
          key={i.id}
          href={`https://www.coingecko.com/en/coins/${i.id}`}
          target="_blank"
          rel="noreferrer"
        >
          <b>{String(index + 1).padStart(2, "0")}</b>
          <strong title={i.name}>{i.code}</strong>
          <span>{coinPrice(data.quotes[i.id]?.price ?? i.price)}</span>
          <Percent n={data.quotes[i.id]?.change ?? i.change} />
          <ArrowUpRight size={13} />
        </a>
      ))}
      {!data?.trending.length && (
        <div className="gl-empty">
          {error || data ? "热搜暂不可用" : "正在读取热搜…"}
        </div>
      )}
      {(data?.trending.length ?? 0) > 5 && (
        <button
          className="gl-bottom"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          {more ? "收起" : "查看完整热搜榜"}
          <ChevronDown size={15} />
        </button>
      )}
    </section>
  );
}
