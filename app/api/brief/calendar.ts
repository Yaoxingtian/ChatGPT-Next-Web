import { bea, CalendarEvent, initialBrief, nbs } from "../../markets/brief";
import { beijing, day, download } from "./sources";

async function chinaCalendar(now: number): Promise<CalendarEvent[]> {
  const date = (ms: number) => beijing(ms).slice(0, 10).replace(/-/g, "/");
  const query = new URLSearchParams({
    endDate: `${date(now + 90 * day)} 23:59:59`,
    startDate: `${date(now)} 00:00:00`,
  });
  const url = `https://data.stats.gov.cn/dg/website/publicrelease/web/external/queryAgendas?${query}`;
  type Agenda = { fb_time: string; content: string };
  const data: Record<string, Agenda[]> = JSON.parse(
    await download(url, 3600),
  ).data;
  const events: CalendarEvent[] = [];
  for (const entry of Object.values(data).flat()) {
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(entry?.fb_time)) continue;
    if (typeof entry.content !== "string") continue;
    const title = entry.content
      .replace(/\(\d\d:\d\d\)$/, "")
      .replace("采购经理指数月度报告", "采购经理指数（PMI）月度报告");
    events.push({
      ...nbs,
      title,
      time: entry.fb_time.replace(" ", "T") + "+08:00",
      importance: /国民经济|消费价格|生产者价格|采购经理/.test(title) ? 3 : 2,
    });
  }
  return events;
}

const months =
  "January February March April May June July August September October November December".split(
    " ",
  );

function releaseTitle(summary: string) {
  const gdp = summary.match(
    /^GDP \((Advance|Second|Third) Estimate\).*([1-4])(?:st|nd|rd|th) Quarter/,
  );
  if (gdp) {
    const estimate =
      gdp[1] === "Advance"
        ? "初值"
        : gdp[1] === "Second"
        ? "第二次估算"
        : "第三次估算";
    return `${"一二三四"[Number(gdp[2]) - 1]}季度 GDP ${estimate}`;
  }
  const period = summary.match(/, (\w+) (?:and Annual )?\d{4}$/);
  if (!period) return;
  const month = months.indexOf(period[1]) + 1;
  if (!month) return;
  if (summary.startsWith("Personal Income and Outlays"))
    return `${month}月个人收入与支出（含 PCE 物价指数）`;
  if (summary.startsWith("U.S. International Trade in Goods and Services"))
    return `${month}月货物与服务贸易`;
}

async function usCalendar(): Promise<CalendarEvent[]> {
  const ics = await download(
    `${bea.url}/ics/online-calendar-subscription.ics`,
    3600,
  );
  const events: CalendarEvent[] = [];
  // Unfold iCalendar lines; BEA publishes UTC starts, already adjusted for DST.
  for (const block of ics.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT")) {
    if (block.includes("STATUS:CANCELLED")) continue;
    const title = releaseTitle(block.match(/^SUMMARY:(.+)$/m)?.[1] ?? "");
    const start = block.match(
      /^DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/m,
    );
    if (!title || !start) continue;
    const [, y, m, d, h, min, s] = start;
    const ms = Date.parse(`${y}-${m}-${d}T${h}:${min}:${s}Z`);
    if (!Number.isFinite(ms)) continue;
    events.push({
      ...bea,
      title,
      time: beijing(ms),
      importance: title.includes("贸易") ? 2 : 3,
    });
  }
  return events;
}

export async function readCalendar(now: number) {
  const [cn, us] = await Promise.all([
    chinaCalendar(now).catch(() => []),
    usCalendar().catch(() => []),
  ]);
  // Replace each agency's snapshot independently so a rescheduled release
  // doesn't appear twice, and a single outage doesn't erase the other agency.
  const remaining = initialBrief.events.filter(
    ({ source }) =>
      !(cn.length && source === nbs.source) &&
      !(us.length && source === bea.source),
  );
  const seen = new Set<string>();
  return [...remaining, ...cn, ...us]
    .filter(({ time, source, title }) => {
      const key = `${time}:${source}:${title}`;
      if (seen.has(key) || !(Date.parse(time) >= now)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.time.localeCompare(b.time) || b.importance - a.importance)
    .slice(0, 20);
}
