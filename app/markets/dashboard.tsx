"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Moon,
  Search,
  Settings2,
  Star,
  Sun,
  X,
} from "lucide-react";
import { type Story, type Outlook } from "./brief";
import {
  chinaDate,
  featured,
  groups,
  instruments,
  movement,
  quote,
  type Instrument,
  type Group,
} from "./markets";
import { Favorite, Highlights, MarketTable, PriceDetail } from "./quotes";
import { Calendar, News, Research, MacroPanel } from "./reading";
import { save, stored, useMarkets, useBrief, useFeed } from "./use-markets";
import { coins, type Coin, type CryptoMarket } from "./crypto";
import type { CryptoPulse } from "./pulse";
import { BitcoinCard, CoinBoard, CoinDetail, Percent } from "./crypto-quotes";
import { CryptoPage } from "./crypto-panels";
import "@fontsource-variable/inter";
import "./dashboard.scss";
import "./crypto.scss";

const pages = [
  "市场总览",
  "全球市场",
  "财经快讯",
  "机构观点",
  "财经日历",
  "我的自选",
  "加密市场",
];
const paths = [
  "overview",
  "markets",
  "news",
  "research",
  "calendar",
  "watchlist",
  "crypto",
];
type Reading = Story | Outlook;
type Overlay = "search" | "settings" | "digest" | Reading | Instrument | Coin;

function Dialog({
  title,
  close,
  children,
  action,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  action?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="gl-dialog"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div>
        <div className="gl-bar">
          <h2>{title}</h2>
          {action}
          <button className="gl-icon" onClick={close} aria-label="关闭">
            <X size={20} />
          </button>
        </div>
        <div className="gl-body">{children}</div>
      </div>
    </dialog>
  );
}

function Clock() {
  const [time, setTime] = useState(0);
  useEffect(() => {
    setTime(Date.now());
    const timer = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const iso = chinaDate(time);
  return (
    <span className="gl-clock">
      <Clock3 />
      {time ? iso.slice(11, 19) : "--:--:--"} 北京时间
    </span>
  );
}

function SearchBox({
  stories,
  open,
}: {
  stories: Reading[];
  open: (v: Overlay) => void;
}) {
  const [query, set] = useState("");
  const results = [...instruments, ...coins, ...stories].filter((i) => {
    const terms =
      "id" in i
        ? [i.code, i.name, i.group, i.id]
        : [i.title, i.tag, "source" in i ? i.source : i.institution];
    return terms.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const shown = query.trim() ? results : [...featured, coins[0], coins[1]];
  return (
    <>
      <div className="gl-input">
        <Search size={18} />
        <input
          type="search"
          placeholder="搜索指数、股票、币种、资讯或机构"
          aria-label="搜索关键词"
          value={query}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && shown.length)
              open(shown[0]);
          }}
        />
      </div>
      <small>{query.trim() ? `${shown.length} 条结果` : "热门市场"}</small>
      {shown.map((i) => (
        <button
          className="gl-result"
          key={"id" in i ? i.id : i.url + i.title}
          onClick={() => open(i)}
        >
          {"id" in i ? (
            <>
              {i.name}
              <small>{i.code}</small>
            </>
          ) : (
            <>
              {i.title}
              <small>{"source" in i ? i.source : i.institution}</small>
            </>
          )}
          <ChevronRight size={15} />
        </button>
      ))}
      {!shown.length && (
        <p>未找到匹配内容。试试「黄金」「NVDA」或「美联储」。</p>
      )}
    </>
  );
}

const defaults = {
  dark: false,
  reverse: false,
  favorites: [] as string[],
  saved: [] as Reading[],
};
export default function Dashboard() {
  const [page, navigate] = useState(0);
  const [now, setNow] = useState(0);
  const [prefs, setPrefs] = useState(defaults);
  const [overlay, show] = useState<Overlay | null>(null);
  const [group, select] = useState<Group>(groups[0]);
  const [frozen, freeze] = useState<Story[]>();
  const { brief, offline } = useBrief();
  const { outlooks, events, updatedAt } = brief;
  // Do not show the bundled headlines as today's news while the first
  // request is still pending. Only use them on a confirmed outage.
  const news = frozen ?? (updatedAt || offline ? brief.news : []);
  const crypto = page === 6;
  const history = useMarkets(crypto);
  const { prices, failed, loading, retry } = history;
  const market = useFeed<CryptoMarket>("/api/crypto", 2);
  const pulse = useFeed<CryptoPulse>("/api/crypto-pulse", 2, crypto);
  const { favorites, saved } = prefs;
  const date = chinaDate(now);
  function change(next: Partial<typeof prefs>) {
    const updated = { ...prefs, ...next };
    setPrefs(updated);
    save("prefs", updated);
  }
  function toggle(item: Instrument | Coin) {
    change({
      favorites: favorites.includes(item.id)
        ? favorites.filter((id) => id !== item.id)
        : [...favorites, item.id],
    });
  }
  function bookmark(item: Reading) {
    change({
      saved: saved.some((i) => i.url === item.url)
        ? saved.filter((i) => i.url !== item.url)
        : [item, ...saved],
    });
  }
  useEffect(() => {
    const sync = () => {
      if (location.hash.startsWith("#/")) {
        location.replace("/chat" + location.search + location.hash);
        return;
      }
      navigate(Math.max(0, paths.indexOf(location.hash.slice(1))));
      show(null);
      window.scrollTo(0, 0);
    };
    sync();
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    const settings = stored("prefs", defaults);
    if (Array.isArray(settings?.favorites) && Array.isArray(settings?.saved))
      setPrefs(settings);
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show("search");
      }
    }
    window.addEventListener("hashchange", sync);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("keydown", shortcut);
      clearInterval(timer);
    };
  }, []);
  const go = (n: number) => {
    location.hash = paths[n];
    show(null);
    window.scrollTo(0, 0);
  };
  const overview = page === 0,
    watch = page === 5;
  const close = () => show(null);
  const common = { prices, failed, open: show };
  const board = {
    data: market.data,
    error: market.error,
    open: show,
    favorites,
    toggle,
  };
  const savedCoin = coins.some((i) => favorites.includes(i.id));
  const savedMarket = instruments.some((i) => favorites.includes(i.id));
  const cryptoMissing =
    market.data && Object.keys(market.data.quotes).length < coins.length;
  const refreshCrypto = () => {
    market.retry();
    pulse.retry();
  };
  const status = prices[featured[0].id];
  const day = now
    ? `${date.slice(0, 4)}年${+date.slice(5, 7)}月${+date.slice(
        8,
        10,
      )}日  星期${"日一二三四五六"[new Date(date).getUTCDay()]}`
    : "北京时间";

  function modalBody(item: Overlay) {
    if (item === "search")
      return (
        <Dialog title="搜索市场与资讯" close={close}>
          <SearchBox
            stories={[...news, ...outlooks, ...(pulse.data?.news ?? [])]}
            open={show}
          />
        </Dialog>
      );
    if (item === "settings")
      return (
        <Dialog title="偏好与数据" close={close}>
          <div className="gl-between">
            涨跌颜色
            <div className="gl-tabs">
              {["红涨绿跌", "绿涨红跌"].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={prefs.reverse === !!i}
                  onClick={() => change({ reverse: !!i })}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="gl-between">
            夜间模式
            <button
              className="gl-switch"
              role="switch"
              aria-label="夜间模式"
              aria-checked={prefs.dark}
              onClick={() => change({ dark: !prefs.dark })}
            >
              <i />
            </button>
          </div>
          <p>自选、收藏和偏好保存在当前浏览器，清除网站数据会一并移除。</p>
          <h3>行情与资讯</h3>
          <p>
            个人研究日线来自{" "}
            <a
              href="https://www.algogp.com/docs/data/prices"
              rel="noreferrer"
              target="_blank"
            >
              AlgoGP ↗
            </a>
            （Yahoo Finance、Dukascopy、欧洲央行等）。每 30
            分钟检查更新，非实时行情。各市场交易日可能不同，点击资产查看日期、来源与计价单位。
          </p>
          <p>
            快讯每 5 分钟检查一次。
            {updatedAt
              ? `最近更新：${chinaDate(updatedAt)
                  .slice(0, 16)
                  .replace("T", " ")} 北京时间。`
              : "当前展示带日期的快照。"}
            机构观点为公开资料摘编，实际发布日程以原机构为准。
          </p>
          <p>
            加密现货行情和热搜由{" "}
            <a
              href="https://www.coingecko.com/"
              target="_blank"
              rel="noreferrer"
            >
              CoinGecko
            </a>{" "}
            提供，约每 2 分钟检查一次，涨跌为滚动 24 小时。跨资产对比使用 AlgoGP
            日线，口径与现货快照不同。合约风险仅覆盖 OKX 样本。
          </p>
          <a href="/chat">打开原版 NextChat ↗</a>
        </Dialog>
      );
    if (item === "digest") {
      const headline = news.find((n) => n.important) || news[0];
      const event = events.find((e) => Date.parse(e.time) > now);
      return (
        <Dialog title="今日简报" close={close}>
          <h3>跨市场表现</h3>
          <p>
            {featured
              .filter((i) => prices[i.id])
              .map(
                (i) =>
                  `${i.name} ${movement(prices[i.id]!, i.group)}（${quote(
                    prices[i.id]!,
                  ).date.slice(5)}）`,
              )
              .join("，") || "日线数据暂不可用"}
          </p>
          {market.data?.quotes.bitcoin && (
            <button className="gl-result" onClick={() => go(6)}>
              比特币 · 24h <Percent n={market.data.quotes.bitcoin.change} />{" "}
              查看加密市场 <ChevronRight />
            </button>
          )}
          {headline && (
            <>
              <h3>关注要闻{offline ? "（快照）" : ""}</h3>
              <button className="gl-result" onClick={() => show(headline)}>
                {headline.title}
                <ChevronRight />
              </button>
            </>
          )}
          <h3>最新机构观点</h3>
          <button className="gl-result" onClick={() => show(outlooks[0])}>
            {outlooks[0].institution}：{outlooks[0].title}
            <ChevronRight />
          </button>
          {event && (
            <>
              <h3>接下来</h3>
              <p>
                {chinaDate(event.time).slice(5, 16).replace("T", " ")} 北京时间
                · {event.region} {event.title}
              </p>
            </>
          )}
        </Dialog>
      );
    }
    if ("id" in item)
      return (
        <Dialog
          title={item.name}
          close={close}
          action={
            <Favorite
              item={item}
              on={favorites.includes(item.id)}
              toggle={toggle}
            />
          }
        >
          {item.group === "加密市场" ? (
            <CoinDetail
              item={item}
              spot={market.data?.quotes[item.id]}
              error={
                market.error || !!(market.data && !market.data.quotes[item.id])
              }
              retry={market.retry}
            />
          ) : (
            <PriceDetail
              key={item.id}
              data={prices[item.id]}
              item={item}
              failed={failed.includes(item.id)}
              retry={retry}
            />
          )}
        </Dialog>
      );
    const marked = saved.some((i) => i.url === item.url);
    return (
      <Dialog
        title={"time" in item ? "财经快讯" : "机构观点"}
        close={close}
        action={
          <button className="gl-link" onClick={() => bookmark(item)}>
            <Bookmark size={16} fill={marked ? "currentColor" : "none"} />
            {marked ? "已收藏" : "收藏"}
          </button>
        }
      >
        <small>
          {"time" in item
            ? `${item.source} · ${chinaDate(item.time)
                .slice(0, 16)
                .replace("T", " ")} 北京时间`
            : `${item.institution} · ${item.date}`}{" "}
          · {item.tag}
        </small>
        <h3 className="gl-headline">{item.title}</h3>
        {item.summary && <p>{item.summary}</p>}
        {/^https?:\/\//.test(item.url) && (
          <a
            className="gl-primary"
            target="_blank"
            rel="noreferrer"
            href={item.url}
          >
            阅读原文
            <ArrowUpRight size={16} />
          </a>
        )}
      </Dialog>
    );
  }
  return (
    <div
      className="guanlan"
      data-night={prefs.dark}
      data-reverse={prefs.reverse}
    >
      <header>
        <div className="gl-wrap">
          <a className="gl-logo" href="#overview">
            <i />
            观澜
          </a>
          <nav>
            {[0, 1, 6, 2, 3, 4, 5].map((i) => (
              <a
                href={"#" + paths[i]}
                aria-label={pages[i]}
                onClick={() => window.scrollTo(0, 0)}
                aria-current={i === page ? "page" : undefined}
                key={paths[i]}
              >
                {i === 5 && <Star size={16} />}
                <span className="gl-long">{pages[i]}</span>
                <span className="gl-short">
                  {i === 1 ? "行情" : i === 6 ? "加密" : pages[i].slice(2)}
                </span>
              </a>
            ))}
          </nav>
          <div className="gl-tools">
            <button
              className="gl-search"
              aria-label="搜索"
              onClick={() => show("search")}
            >
              <Search size={17} />
              <span>搜索市场、资讯</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="gl-icon"
              title={prefs.dark ? "日间模式" : "夜间模式"}
              aria-label="切换明暗模式"
              onClick={() => change({ dark: !prefs.dark })}
            >
              {prefs.dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="gl-icon"
              title="偏好与数据"
              aria-label="偏好与数据"
              onClick={() => show("settings")}
            >
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main className="gl-wrap">
        <div className="gl-hero">
          <h1>
            {pages[page]}
            <span>观澜</span>
          </h1>
          <div className="gl-meta">
            <span>
              <CalendarDays />
              {day}
            </span>
            <Clock />
            <button onClick={() => show("digest")}>
              <FileText size={15} />
              今日简报
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
        {(overview || page === 1) && (
          <Highlights {...common}>
            <BitcoinCard {...board} />
          </Highlights>
        )}
        {(crypto || (watch && savedCoin)) &&
          (market.error ||
            cryptoMissing ||
            (crypto &&
              (pulse.error ||
                (market.data &&
                  (!market.data.global ||
                    !market.data.mood ||
                    !market.data.trending.length))))) && (
            <div className="gl-warning">
              部分加密数据未更新，请核对时间。
              <button onClick={refreshCrypto}>重试</button>
            </div>
          )}
        {(overview || page === 1 || watch) && !loading && failed.length > 0 && (
          <div className="gl-warning">
            {failed.length} 个品种更新失败，已标注缓存或缺失。
            <button onClick={retry}>重新加载</button>
          </div>
        )}
        <div className={overview ? "gl-grid" : "gl-single"} key={page}>
          {crypto && (
            <CryptoPage
              board={board}
              history={history}
              pulse={pulse.data}
              pulseError={pulse.error}
              refreshing={pulse.refreshing || market.refreshing}
              open={show}
              retry={refreshCrypto}
            />
          )}
          {watch && savedCoin && <CoinBoard {...board} watch />}
          {(overview ||
            page === 1 ||
            (watch && (!savedCoin || savedMarket))) && (
            <MarketTable
              {...common}
              group={group}
              select={select}
              favorites={favorites}
              toggle={toggle}
              all={watch}
              items={
                watch
                  ? instruments.filter((i) => favorites.includes(i.id))
                  : instruments
              }
              more={overview ? () => go(1) : undefined}
            />
          )}
          {(overview || page === 2) && (
            <News
              news={news}
              paused={!!frozen}
              pause={() => freeze(frozen ? undefined : brief.news)}
              offline={offline}
              open={show}
              updated={updatedAt}
              more={overview ? () => go(2) : undefined}
            />
          )}
          {(overview || page === 3) && (
            <Research
              items={outlooks}
              open={show}
              more={overview ? () => go(3) : undefined}
            />
          )}
          {(overview || page === 4) && (
            <Calendar
              events={events}
              now={now}
              more={overview ? () => go(4) : undefined}
            />
          )}
          {(overview || page === 1) && <MacroPanel brief={brief} />}
          {watch && (
            <section className="gl-panel gl-saved">
              <div className="gl-bar">
                <h2>
                  <Bookmark />
                  收藏的资讯与观点
                </h2>
              </div>
              {saved.length ? (
                saved.map((i) => (
                  <button
                    className="gl-result"
                    key={i.url}
                    onClick={() => show(i)}
                  >
                    {i.title}
                    <ChevronRight />
                  </button>
                ))
              ) : (
                <div className="gl-empty">
                  打开快讯或机构观点，点击「收藏」即可在这里回看。
                </div>
              )}
            </section>
          )}
        </div>
        <footer>
          <button onClick={() => show("settings")}>
            {crypto
              ? "加密现货 · CoinGecko"
              : "日线数据 · AlgoGP" +
                (status ? " · 标普500 截至 " + quote(status).date : "")}{" "}
            · 数据说明
            <ChevronRight size={13} />
          </button>
          <span>仅供个人研究，不构成投资建议</span>
        </footer>
      </main>
      {overlay && modalBody(overlay)}
    </div>
  );
}
