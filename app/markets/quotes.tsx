import { useId, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Boxes,
  ChevronRight,
  Droplet,
  Globe2,
  Landmark,
  Star,
} from "lucide-react";
import {
  featured,
  groups,
  type Group,
  type Instrument,
  type Prices,
  type Series,
  type Point,
  movement,
  price,
  quote,
} from "./markets";

export function Badge({
  item,
  brand = false,
}: {
  item: Instrument;
  brand?: boolean;
}) {
  const icon = brand ? item.code : item.icon;
  if (icon === "SPX") return <span className="gl-badge sp">S&amp;P</span>;
  if (icon === "IXIC")
    return (
      <span className="gl-badge nas">
        <svg width="18" height="15" viewBox="0 0 18 15" fill="white">
          <path d="M0 14 5 1h3L3 14Zm5-9 1.6-4H8l5 9-1.6 4H10zm5 9 5-13h3l-5 13Z" />
        </svg>
      </span>
    );
  if (icon === "GC" || icon === "gold" || icon === "metal")
    return (
      <span className={"gl-badge " + (icon === "metal" ? "metal" : "gold")}>
        <Boxes size={16} />
      </span>
    );
  if (icon === "CL" || icon === "oil")
    return (
      <span className="gl-badge oil">
        <Droplet size={14} fill="currentColor" />
      </span>
    );
  if (icon === "US10Y")
    return (
      <span className="gl-badge bond">
        <Landmark size={15} />
      </span>
    );
  if (icon === "USD/CNY") return <span className="gl-badge fx">＄</span>;
  return <span aria-hidden className={"gl-flag f" + icon.toLowerCase()} />;
}

export function Spark({
  points,
  large = false,
}: {
  points: Point[];
  large?: boolean;
}) {
  const id = useId();
  const values = points.map((p) => p.value);
  const min = Math.min(...values),
    spread = Math.max(...values) - min;
  const coords = values
    .map(
      (v, i) =>
        `${(i * 200) / (values.length - 1)},${
          spread ? 42 - ((v - min) / spread) * 38 : 22
        }`,
    )
    .join(" ");
  return (
    <svg
      className="gl-spark"
      viewBox="0 0 200 50"
      preserveAspectRatio="none"
      aria-hidden
    >
      {large && (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".21" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,50 ${coords} 200,50`} fill={`url(#${id})`} />
        </>
      )}
      <polyline
        points={coords}
        fill="none"
        stroke="currentColor"
        strokeWidth={large ? 1.8 : 1.45}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function tone(n: number) {
  return n > 0 ? "positive" : n < 0 ? "negative" : "";
}
type QuoteProps = {
  prices: Prices;
  failed: string[];
  open: (item: Instrument) => void;
};
type FavoriteProps = {
  favorites: string[];
  toggle: (item: Instrument) => void;
};

export function Highlights({
  prices,
  open,
  failed,
  children,
}: QuoteProps & { children: ReactNode }) {
  return (
    <section className="gl-highlights" aria-label="重点市场行情">
      {children}
      {featured.map((item) => {
        const data = prices[item.id],
          missed = failed.includes(item.id);
        return (
          <button
            key={item.id}
            className="gl-highlight gl-panel"
            title={data ? `日线 · ${quote(data).date} · 近60日走势` : item.name}
            onClick={() => open(item)}
          >
            <span className="gl-asset">
              <Badge item={item} brand />
              {item.code === "US10Y"
                ? "10年期美债"
                : item.code === "USD/CNY"
                ? "美元/人民币"
                : item.name}
              {missed && data && <small>缓存</small>}
            </span>
            {data ? (
              <>
                <strong>{price(quote(data).value, item.group)}</strong>
                <span className={"gl-change " + tone(quote(data).change)}>
                  {movement(data, item.group)}
                  {item.group !== "美债" && (
                    <span>{price(quote(data).change, item.group, true)}</span>
                  )}
                </span>
                <div className={"gl-mini " + tone(quote(data).change)}>
                  <Spark points={data.points.slice(-60)} large />
                </div>
              </>
            ) : (
              <span className={missed ? "gl-missing" : "gl-placeholder"}>
                {missed ? "暂无数据 · 查看详情" : ""}
              </span>
            )}
          </button>
        );
      })}
    </section>
  );
}

export function Favorite<T extends { name: string }>({
  item,
  on,
  toggle,
}: {
  item: T;
  on: boolean;
  toggle: (item: T) => void;
}) {
  const label = (on ? "移出自选" : "加入自选") + " · " + item.name;
  return (
    <button
      className={"gl-icon gl-star" + (on ? " on" : "")}
      aria-pressed={on}
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        toggle(item);
      }}
    >
      <Star size={17} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

type Order = "value" | "change" | "percent";
export function MarketTable({
  items,
  prices,
  open,
  failed,
  toggle,
  favorites,
  select,
  group,
  all,
  more,
}: QuoteProps &
  FavoriteProps & {
    items: Instrument[];
    group: Group;
    select: (group: Group) => void;
    all?: boolean;
    more?: () => void;
  }) {
  const [order, sort] = useState<{ by: Order; dir: number }>();
  const [expanded, expand] = useState(false);
  const rows = items.filter((i) => all || group === i.group);
  const basisPoints = group === "美债" && !all;
  if (order)
    rows.sort((a, b) => {
      const x = prices[a.id],
        y = prices[b.id];
      if (!x || !y) return Number(!!y) - Number(!!x);
      const by = basisPoints && order.by === "percent" ? "change" : order.by;
      return ((quote(x)[by] ?? 0) - (quote(y)[by] ?? 0)) * order.dir;
    });
  function heading(by: Order, label: string) {
    const active = order?.by === by;
    const Icon = !active ? ArrowUpDown : order.dir === 1 ? ArrowUp : ArrowDown;
    return (
      <th
        className={by}
        aria-sort={
          active ? (order.dir === 1 ? "ascending" : "descending") : "none"
        }
      >
        <button
          onClick={() =>
            sort(
              active && order.dir === 1
                ? undefined
                : { by, dir: active ? 1 : -1 },
            )
          }
        >
          {label}
          <Icon size={12} />
        </button>
      </th>
    );
  }
  const max = more && !expanded ? 7 : rows.length;
  return (
    <section className="gl-panel gl-market">
      <div className="gl-bar">
        <h2>
          {all ? <Star /> : <Globe2 />}
          {all ? "我的自选" : "全球市场"}
        </h2>
        {!all && (
          <div className="gl-tabs">
            {groups.map((g) => (
              <button
                key={g}
                aria-pressed={group === g}
                onClick={() => {
                  select(g);
                  sort(undefined);
                  expand(false);
                }}
              >
                {g}
              </button>
            ))}
          </div>
        )}
        {more && (
          <button
            className="gl-icon gl-more"
            title="查看全部行情"
            aria-label="查看全部行情"
            onClick={more}
          >
            <ChevronRight />
          </button>
        )}
      </div>
      {rows.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>名称</th>
              {heading("value", "日线最新价")}
              {heading("change", "涨跌额")}
              {heading("percent", basisPoints ? "变动" : "涨跌幅")}
              <th className="trend">近30日走势</th>
              <th>自选</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, max).map((item) => {
              const data = prices[item.id],
                value = data && quote(data),
                changeColor = value ? tone(value.change) : "";
              return (
                <tr key={item.id} onClick={() => open(item)}>
                  <td>
                    <button
                      className="gl-asset"
                      title={item.name + " · 查看行情"}
                    >
                      <Badge item={item} />
                      <span>
                        {item.name}
                        <small>{item.code}</small>
                      </span>
                    </button>
                  </td>
                  {value && data ? (
                    <>
                      <td title={"数据日期 " + value.date}>
                        {price(value.value, item.group)}
                        {failed.includes(item.id) && <small>缓存</small>}
                      </td>
                      <td className={"change " + changeColor}>
                        {item.group === "美债"
                          ? (value.change > 0 ? "+" : "") +
                            value.change.toFixed(3)
                          : price(value.change, item.group, true)}
                      </td>
                      <td className={changeColor}>
                        {movement(data, item.group, 1, basisPoints)}
                      </td>
                      <td className={"trend " + changeColor}>
                        <Spark points={data.points.slice(-30)} />
                      </td>
                    </>
                  ) : (
                    <td colSpan={4} className="gl-missing">
                      {failed.includes(item.id) ? "暂不可用" : "读取中…"}
                    </td>
                  )}
                  <td>
                    <Favorite
                      item={item}
                      on={favorites.includes(item.id)}
                      toggle={toggle}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <div className="gl-empty">点击行情旁的星标，将关注的资产放在这里。</div>
      )}
      {more && rows.length > 7 && (
        <button className="gl-bottom" onClick={() => expand(!expanded)}>
          {expanded
            ? "收起"
            : "展开全部" + (group === "全球股指" ? "股指" : "美股")}
          <ChevronRight size={15} />
        </button>
      )}
    </section>
  );
}

export function PriceDetail({
  item,
  data,
  failed,
  retry,
}: {
  item: Instrument;
  data?: Series;
  failed: boolean;
  retry: () => void;
}) {
  const [period, setPeriod] = useState(30);
  const [idx, hover] = useState<number>();
  if (!data)
    return (
      <div className="gl-empty">
        {failed ? "数据源暂不可用，未显示估算价格。" : "正在读取日线…"}
        {failed && (
          <button className="gl-primary" onClick={retry}>
            重试
          </button>
        )}
      </div>
    );
  const points = data.points.slice(-period);
  const latest = quote(data),
    focus = points[idx ?? -1] ?? latest;
  const values = points.map((p) => p.value);
  const unit =
    item.group === "美债"
      ? "收益率"
      : item.group === "大宗商品"
      ? item.icon === "oil"
        ? "美元/桶"
        : item.code === "HG"
        ? "美元/磅"
        : "美元/盎司"
      : item.group === "美股焦点"
      ? "美元 · 复权"
      : item.group === "外汇"
      ? item.code
      : "点";
  return (
    <div className="gl-detail">
      <small>
        {item.code} · {unit} · {failed ? "缓存数据" : "日线参考"} · {focus.date}
      </small>
      <div className="gl-price">
        {price(focus.value, item.group)}{" "}
        {focus === latest && (
          <span className={tone(latest.change)}>
            {movement(data, item.group)}
          </span>
        )}
      </div>
      <div className="gl-tabs">
        {[7, 30, 60, 90].map((n) => (
          <button
            key={n}
            aria-pressed={period === n}
            onClick={() => {
              setPeriod(n);
              hover(undefined);
            }}
          >
            近{n}日
          </button>
        ))}
      </div>
      <div
        className={"gl-plot " + tone(latest.value - points[0].value)}
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          hover(
            Math.round(
              ((e.clientX - bounds.left) / bounds.width) * (points.length - 1),
            ),
          );
        }}
        onPointerLeave={() => hover(undefined)}
      >
        <Spark points={points} large />
        {idx !== undefined && (
          <i style={{ left: `${(idx / (points.length - 1)) * 100}%` }} />
        )}
      </div>
      <div className="gl-between">
        <small>{points[0].date}</small>
        <small>{latest.date}</small>
      </div>
      <div className="gl-facts">
        {[
          ["区间最低", price(Math.min(...values), item.group)],
          ["区间最高", price(Math.max(...values), item.group)],
          ["区间变动", movement(data, item.group, points.length - 1)],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            {v}
          </div>
        ))}
      </div>
      <p>
        按最近 {points.length}{" "}
        个日线观测值计算，交易日按数据源日期显示，最新一根可能尚未收盘。
        {item.group === "大宗商品" ? "连续近月合约，换月可能产生跳空。" : ""}
        {item.group === "美债" ? "基点（bp）等于 0.01 个百分点。" : ""}
      </p>
      <a
        href="https://www.algogp.com/docs/data/prices"
        target="_blank"
        rel="noreferrer"
      >
        来源：AlgoGP · {data.source} ↗
      </a>
      {failed && (
        <button className="gl-primary" onClick={retry}>
          重试更新
        </button>
      )}
    </div>
  );
}
