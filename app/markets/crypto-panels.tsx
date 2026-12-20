import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  ChartNoAxesCombined,
  Landmark,
  Zap,
} from "lucide-react";
import { benchmarks, compareReturns, type Prices } from "./markets";
import type { CryptoMarket } from "./crypto";
import type { CryptoPulse } from "./pulse";
import type { Story } from "./brief";
import {
  dollars,
  Percent,
  stamp,
  Trending,
  CoinBoard,
  type BoardProps,
} from "./crypto-quotes";

function Snapshot({ data }: { data?: CryptoMarket }) {
  const g = data?.global,
    mood = data?.mood;
  const n = mood?.score;
  return (
    <section className="gl-panel gl-snapshot">
      <div>
        <span>加密总市值</span>
        <strong>{dollars(g?.cap)}</strong>
        <small>
          <Percent n={g?.capChange} /> · 24h
        </small>
      </div>
      <div>
        <span>24h 成交额</span>
        <strong>{dollars(g?.volume)}</strong>
        <small>
          <Percent n={g?.volumeChange} /> · 较前日
        </small>
      </div>
      <div>
        <span>BTC 市占率</span>
        <strong>{g ? g.dominance.toFixed(2) + "%" : "—"}</strong>
        {g && (
          <i>
            <i style={{ width: g.dominance + "%" }} />
          </i>
        )}
      </div>
      <a
        href="https://alternative.me/crypto/fear-and-greed-index/"
        target="_blank"
        rel="noreferrer"
      >
        <span>恐惧与贪婪指数</span>
        <strong>
          {n ?? "—"}{" "}
          <small>
            {n == null
              ? ""
              : n < 25
              ? "极度恐惧"
              : n < 45
              ? "恐惧"
              : n < 56
              ? "中性"
              : n < 75
              ? "贪婪"
              : "极度贪婪"}
          </small>
        </strong>
        <small>Alternative.me {mood && stamp(mood.updated).slice(0, 5)}</small>
        {n != null && (
          <svg viewBox="0 0 100 57" aria-hidden>
            {["#df674d", "#eda453", "#e6c76b", "#8dbe89", "#169888"].map(
              (color, j) => (
                <path
                  key={color}
                  d="M 6 50 A 44 44 0 0 1 94 50"
                  pathLength="100"
                  stroke={color}
                  strokeWidth="9"
                  strokeDasharray="18 82"
                  strokeDashoffset={-j * 20}
                  fill="none"
                />
              ),
            )}
            <path
              d="M 15 50 L 50 47 L 50 53 Z"
              transform={`rotate(${n * 1.8} 50 50)`}
              fill="currentColor"
            />
            <circle cx="50" cy="50" r="5" fill="currentColor" />
          </svg>
        )}
      </a>
    </section>
  );
}

type History = {
  prices: Prices;
  loading: boolean;
  failed: string[];
  retry: () => void;
};
function Comparison({ history }: { history: History }) {
  const [days, period] = useState(30);
  const [selected, select] = useState(benchmarks.slice(0, 3));
  const [hover, focus] = useState<number>();
  const { prices, loading, failed, retry } = history;
  const series = compareReturns(
    prices,
    selected.map((i) => i.id),
    days,
  );
  const values = series?.lines.flat() ?? [];
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values);
  const spread = high - low || 1;
  const last = (series?.dates.length ?? 1) - 1;
  const idx = Math.min(hover ?? last, last);
  const incomplete = selected.some((i) => failed.includes(i.id));
  return (
    <section className="gl-panel gl-compare">
      <div className="gl-bar">
        <h2>
          <ChartNoAxesCombined />
          跨资产对比
        </h2>
        <div className="gl-tabs">
          {[7, 30, 90, 365].map((n) => (
            <button
              key={n}
              aria-pressed={days === n}
              onClick={() => {
                period(n);
                focus(undefined);
              }}
            >
              {n === 365 ? "1年" : n + "日"}
            </button>
          ))}
        </div>
      </div>
      <div className="gl-legend">
        {benchmarks.map((i) => {
          const on = selected.includes(i);
          return (
            <button
              key={i.id}
              aria-pressed={on}
              disabled={on && selected.length === 1}
              onClick={() => {
                select(on ? selected.filter((b) => b !== i) : [...selected, i]);
                focus(undefined);
              }}
            >
              <i style={{ background: on ? i.color : undefined }} />
              {i.name}
            </button>
          );
        })}
      </div>
      {series ? (
        <div className="gl-series">
          <div className="gl-readout">
            <small>{series.dates[idx]}</small>
            {selected.map((i, j) => (
              <span key={i.id}>
                {i.name} <Percent n={series.lines[j][idx]} />
              </span>
            ))}
          </div>
          <div
            className="gl-lines"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              focus(
                Math.max(
                  0,
                  Math.round((last * (e.clientX - r.left)) / r.width),
                ),
              );
            }}
            onPointerLeave={() => focus(undefined)}
          >
            {[0, 1, 2, 3, 4].map((n) => (
              <small key={n} style={{ top: `${n * 25}%` }}>
                {(high - (spread * n) / 4).toFixed(1)}%
              </small>
            ))}
            <svg
              viewBox="0 0 600 200"
              preserveAspectRatio="none"
              aria-label="区间累计收益率"
            >
              <line
                x1="0"
                x2="600"
                y1={(200 * high) / spread}
                y2={(200 * high) / spread}
                stroke="var(--muted)"
                strokeDasharray="4 4"
              />
              {series.lines.map((line, j) => (
                <polyline
                  key={selected[j].id}
                  points={line
                    .map(
                      (v, i) =>
                        `${(600 * i) / last},${(200 * (high - v)) / spread}`,
                    )
                    .join(" ")}
                  fill="none"
                  stroke={selected[j].color}
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                />
              ))}
            </svg>
            {hover != null && <i style={{ left: `${(100 * idx) / last}%` }} />}
          </div>
          <div className="gl-between">
            <small>{series.dates[0]}</small>
            <small>{series.dates[last]}</small>
          </div>
        </div>
      ) : (
        <div className="gl-empty">
          {loading
            ? "正在对齐交易日期…"
            : "所选资产暂无足够的共同日线，请切换资产或区间"}
        </div>
      )}
      <small className="gl-asof">
        AlgoGP ·
        选中资产共同交易日的累计涨跌，起点取目标日或之前的最近共同日，不含当日。
      </small>
      {incomplete && (
        <button className="gl-bottom" onClick={retry}>
          部分日线缺失或为缓存 · 重试
        </button>
      )}
    </section>
  );
}

function Flows({ pulse }: { pulse?: CryptoPulse }) {
  return (
    <section className="gl-panel gl-flow">
      <div className="gl-bar">
        <h2>
          <Landmark />
          现货 ETF 净流入
        </h2>
        <small>美国 · 美元</small>
      </div>
      <div>
        {pulse?.etfs.map((f) => (
          <a key={f.asset} href={f.url} target="_blank" rel="noreferrer">
            <b>
              {f.asset} <ArrowUpRight size={13} />
            </b>
            <strong
              className={
                f.netUsd == null || !f.netUsd
                  ? ""
                  : f.netUsd > 0
                  ? "positive"
                  : "negative"
              }
            >
              {f.netUsd != null && f.netUsd > 0 ? "+" : ""}
              {dollars(f.netUsd)}
            </strong>
            <small>{f.date ?? "暂无数据"}</small>
          </a>
        ))}
      </div>
      <small className="gl-asof">
        {pulse?.etfs[0]?.source} · 按美国交易日，负值表示净流出
      </small>
    </section>
  );
}
function Contracts({ pulse }: { pulse: CryptoPulse }) {
  const { liquidations: l } = pulse;
  return (
    <section className="gl-panel gl-contracts">
      <div className="gl-bar">
        <h2>
          <Activity />
          合约风险
        </h2>
        <small>OKX · USDT 永续</small>
      </div>
      {pulse.perpetuals.map((p) => (
        <a key={p.asset} href={p.url} target="_blank" rel="noreferrer">
          <b>
            {p.asset} <ArrowUpRight size={13} />
          </b>
          <span>
            <small>资金费率</small>
            {p.fundingRate == null
              ? "—"
              : (p.fundingRate * 100).toFixed(4) + "%"}
            <small>
              {p.fundingTime ? stamp(p.fundingTime) + " 结算" : "暂无数据"}
            </small>
          </span>
          <span>
            <small>未平仓量</small>
            {dollars(p.openInterestUsd)}
            <small>
              {p.openInterestTime ? stamp(p.openInterestTime) : "暂无数据"}
            </small>
          </span>
        </a>
      ))}
      <a href={l.url} target="_blank" rel="noreferrer">
        <b>
          爆仓样本 <ArrowUpRight size={13} />
        </b>
        <strong>{dollars(l.usd)}</strong>
      </a>
      <small className="gl-asof">
        {l.scope} · {stamp(pulse.updatedAt)} 北京时间
      </small>
    </section>
  );
}

export function CryptoPage({
  board,
  history,
  pulse,
  pulseError,
  refreshing,
  open,
  retry,
}: {
  board: BoardProps;
  history: History;
  pulse?: CryptoPulse;
  pulseError: boolean;
  refreshing: boolean;
  open: (item: Story) => void;
  retry: () => void;
}) {
  const { data, error } = board;
  const [frozen, freeze] = useState<Story[]>();
  const [more, expand] = useState(false);
  const news = frozen ?? pulse?.news ?? [];
  return (
    <div className="gl-crypto">
      <Snapshot data={data} />
      <div className="gl-credits">
        <a target="_blank" rel="noreferrer" href="https://www.coingecko.com/">
          数据由 CoinGecko 提供 ↗
        </a>
        <span>
          {data?.global && `${stamp(data.global.updated)} 北京时间 · `}约每 2
          分钟检查更新
        </span>
        <button onClick={retry} disabled={refreshing}>
          {refreshing ? "更新中…" : "刷新"}
        </button>
      </div>
      <div className="gl-grid">
        <CoinBoard {...board} />
        <div className="gl-aside">
          <Trending data={data} error={error} />
          {pulse ? (
            <Flows pulse={pulse} />
          ) : (
            <div className="gl-panel gl-empty">
              {pulseError ? "ETF 资金流暂不可用" : "正在读取 ETF 资金流…"}
            </div>
          )}
        </div>
        <Comparison history={history} />
        {pulse ? (
          <Contracts pulse={pulse} />
        ) : (
          <div className="gl-panel gl-empty">
            {pulseError ? "合约数据暂不可用" : "正在读取合约数据…"}
          </div>
        )}
        <section className="gl-panel gl-coin-news">
          <div className="gl-bar">
            <h2>
              <Zap />
              加密快讯
            </h2>
            <small>{pulse?.newsSources[0]?.source} · 北京时间</small>
            {!!news.length && (
              <button
                className="gl-link"
                onClick={() => freeze(frozen ? undefined : news)}
              >
                {frozen ? "继续更新" : "暂停更新"}
              </button>
            )}
          </div>
          {news.slice(0, more ? news.length : 5).map((n) => (
            <button className="gl-result" key={n.url} onClick={() => open(n)}>
              <small>{stamp(n.time)}</small>
              {n.title}
              <ArrowUpRight size={14} />
            </button>
          ))}
          {!news.length && (
            <div className="gl-empty">
              {pulse || pulseError ? "快讯暂不可用" : "正在获取快讯…"}
            </div>
          )}
          {news.length > 5 && (
            <button className="gl-bottom" onClick={() => expand(!more)}>
              {more ? "收起" : "查看全部快讯"}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
