import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpenText,
  CalendarDays,
  ChartSpline,
  ChevronRight,
  Pause,
  Play,
  Zap,
} from "lucide-react";
import {
  economies,
  type Brief,
  type Story,
  type Outlook,
  type CalendarEvent,
} from "./brief";
import { chinaDate } from "./markets";
import { Spark } from "./quotes";

type More = { more?: () => void };

export function MacroPanel({ brief }: { brief: Brief }) {
  const [cpi, setCpi] = useState(false);
  const values = cpi ? brief.inflation : brief.rates;
  return (
    <section className="gl-panel gl-macro">
      <div className="gl-bar">
        <h2>
          <ChartSpline />
          宏观观察
        </h2>
        <div className="gl-tabs">
          <button aria-pressed={!cpi} onClick={() => setCpi(false)}>
            政策利率
          </button>
          <button aria-pressed={cpi} onClick={() => setCpi(true)}>
            通胀同比
          </button>
        </div>
      </div>
      <div className="gl-regions">
        {Object.entries(economies).map(([key, [region, definition]]) => {
          const points = values?.[key as keyof typeof economies];
          const last = points?.[points.length - 1];
          return (
            <div key={key}>
              <b>{region}</b>
              <small>{cpi ? "消费者价格指数同比" : definition}</small>
              <div className="gl-between">
                <strong>
                  {last ? +last.value.toFixed(cpi ? 2 : 3) + "%" : "—"}
                </strong>
                {points && points.length > 1 && <Spark points={points} />}
              </div>
              <small>{last ? "截至 " + last.date : "暂无数据"}</small>
            </div>
          );
        })}
      </div>
      <a
        className="gl-link"
        target="_blank"
        rel="noreferrer"
        href={`https://data.bis.org/topics/${cpi ? "CPI" : "CBPOL"}`}
      >
        国际清算银行（BIS）· {cpi ? "近12个月" : "近90日"}，各经济体发布有时差
        <ArrowUpRight size={14} />
      </a>
    </section>
  );
}

export function News({
  news,
  paused,
  pause,
  offline,
  open,
  more,
  updated,
}: More & {
  news: Story[];
  paused: boolean;
  pause: () => void;
  offline: boolean;
  open: (n: Story) => void;
  updated: string | null;
}) {
  const [important, setImportant] = useState(false);
  const [tag, setTag] = useState("全部");
  const scroller = useRef<HTMLDivElement>(null);
  const list = news.filter(
    (n) => (!important || n.important) && (tag === "全部" || n.tag === tag),
  );
  const rolling = !!more;
  useEffect(() => {
    const el = scroller.current;
    if (
      !el ||
      !rolling ||
      paused ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(() => {
      if (
        document.hidden ||
        document.querySelector("dialog[open]") ||
        el.matches(":hover, :focus-within") ||
        el.getBoundingClientRect().bottom < 0 ||
        el.getBoundingClientRect().top > window.innerHeight
      )
        return;
      const next = Array.from(el.children).find(
        (node) => (node as HTMLElement).offsetTop > el.scrollTop + 3,
      ) as HTMLElement | undefined;
      const end = el.scrollTop + el.clientHeight >= el.scrollHeight - 3;
      el.scrollTo({
        top: !next || end ? 0 : next.offsetTop,
        behavior: "smooth",
      });
    }, 12000);
    return () => clearInterval(timer);
  }, [paused, rolling]);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [tag, important]);
  return (
    <section className="gl-panel gl-news">
      <div className="gl-bar">
        <h2>
          <Zap />
          财经快讯{updated && !offline && !paused && <i className="gl-dot" />}
        </h2>
        <button
          className="gl-switch"
          role="switch"
          aria-checked={important}
          onClick={() => setImportant(!important)}
        >
          只看重要
          <i />
        </button>
        <button
          className="gl-icon"
          aria-label={paused ? "继续快讯" : "暂停快讯"}
          disabled={!news.length}
          title={paused ? "继续滚动与更新" : "暂停滚动与更新"}
          onClick={pause}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        {more && (
          <button className="gl-icon" aria-label="全部快讯" onClick={more}>
            <ChevronRight />
          </button>
        )}
      </div>
      {!more && (
        <div className="gl-tabs gl-filter">
          {["全部", ...new Set(news.map((n) => n.tag))].map((t) => (
            <button key={t} onClick={() => setTag(t)} aria-pressed={t === tag}>
              {t}
            </button>
          ))}
        </div>
      )}
      {(offline || paused || !updated) && (
        <div className="gl-status">
          {paused
            ? "已暂停滚动与更新"
            : offline
            ? "快讯更新不可用 · 显示最近快照"
            : "正在获取最新快讯…"}
        </div>
      )}
      <div className="gl-stream" ref={scroller}>
        {list.map((n, i) => {
          const date = chinaDate(n.time);
          return (
            <button
              key={n.url + n.title}
              onClick={() => open(n)}
              className={"gl-story" + (n.important ? " important" : "")}
            >
              <div>
                <time dateTime={n.time}>
                  {!more ||
                  !updated ||
                  offline ||
                  paused ||
                  date.slice(0, 10) !== chinaDate(updated).slice(0, 10) ||
                  !i
                    ? date.slice(5, 10) + " "
                    : ""}
                  {date.slice(11, 16)}
                </time>
                <span>{n.tag}</span>
                {n.important && <b>重要</b>}
              </div>
              <p>{n.title}</p>
            </button>
          );
        })}
        {!!news.length && !list.length && (
          <div className="gl-empty">
            此分类下暂无重要快讯。
            <button
              className="gl-primary"
              onClick={() => {
                setTag("全部");
                setImportant(false);
              }}
            >
              显示全部快讯
            </button>
          </div>
        )}
      </div>
      {more && (
        <button className="gl-bottom" onClick={more}>
          查看全部快讯
          <ChevronRight size={15} />
        </button>
      )}
    </section>
  );
}

export function Research({
  items,
  more,
  open,
}: More & { items: Outlook[]; open: (o: Outlook) => void }) {
  const [filter, choose] = useState("全部");
  const shown = more
    ? items.slice(0, 3)
    : items.filter((o) => filter === "全部" || o.tag === filter);
  return (
    <section className="gl-panel gl-reading">
      <div className="gl-bar">
        <h2>
          <BookOpenText />
          机构观点
        </h2>
        {more && (
          <button className="gl-link" onClick={more}>
            更多观点
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      {!more && (
        <div className="gl-tabs gl-filter">
          {["全部", ...new Set(items.map((o) => o.tag))].map((t) => (
            <button
              key={t}
              aria-pressed={t === filter}
              onClick={() => choose(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      {shown.map((o) => (
        <button
          key={o.url + o.title}
          className="gl-report"
          onClick={() => open(o)}
        >
          <div>
            <b>{o.institution}</b>
            <span>{o.tag}</span>
            <time>{o.date}</time>
          </div>
          <h3>{o.title}</h3>
          <p>{o.summary}</p>
        </button>
      ))}
    </section>
  );
}

export function Calendar({
  events,
  more,
  now,
}: More & { events: CalendarEvent[]; now: number }) {
  const [filter, choose] = useState("全部");
  const upcoming = events.filter((e) => new Date(e.time).getTime() >= now);
  const items = more
    ? (upcoming.length ? upcoming : events.slice(-5)).slice(0, 5)
    : events.filter(
        (e) =>
          filter === "全部" ||
          (filter === "高关注" ? e.importance === 3 : e.region === filter),
      );
  return (
    <section className="gl-panel gl-calendar">
      <div className="gl-bar">
        <h2>
          <CalendarDays />
          财经日历
        </h2>
        {more ? (
          <button className="gl-link" onClick={more}>
            全部日程
            <ChevronRight size={16} />
          </button>
        ) : (
          <small>北京时间 · 点击查看发布机构日程</small>
        )}
      </div>
      {!more && (
        <div className="gl-tabs gl-filter">
          {["全部", "高关注", ...new Set(events.map((e) => e.region))].map(
            (t) => (
              <button
                key={t}
                aria-pressed={t === filter}
                onClick={() => choose(t)}
              >
                {t}
              </button>
            ),
          )}
        </div>
      )}
      {items.map((e) => {
        const date = chinaDate(e.time);
        return (
          <a
            key={e.title + e.time}
            target="_blank"
            rel="noreferrer"
            href={e.url}
            className="gl-event"
          >
            <time>
              {more ? date.slice(5, 10) : date.slice(0, 10)}
              <small>{date.slice(11, 16)}</small>
            </time>
            <div>
              {e.title}
              <small>
                {e.region} · {e.source}
                {Date.parse(e.time) < now ? " · 已过期" : ""}
              </small>
            </div>
            <span
              className="gl-importance"
              aria-label={`关注度 ${e.importance} 级`}
            >
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= e.importance ? "on" : ""} />
              ))}
            </span>
            <ArrowUpRight size={15} />
          </a>
        );
      })}
    </section>
  );
}
