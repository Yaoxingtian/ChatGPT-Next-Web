import { XMLParser } from "fast-xml-parser";
import { initialBrief, Story } from "../../markets/brief";

export const day = 86_400_000;

export function beijing(ms: number) {
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 19) + "+08:00";
}

export async function download(
  url: string,
  revalidate = 180,
  signal = AbortSignal.timeout(3500),
) {
  const response = await fetch(url, {
    next: { revalidate },
    signal,
  });
  if (!response.ok) throw new Error(`Brief source returned ${response.status}`);
  const body = await response.text();
  if (body.length > 500_000) throw new Error("Unexpected brief source size");
  return body;
}

const feeds = [
  "https://www.chinanews.com.cn/rss/finance.xml",
  "https://www.chinanews.com.cn/rss/china.xml",
  "https://www.chinanews.com.cn/rss/world.xml",
  "https://news.un.org/feed/subscribe/zh/news/all/rss.xml",
];

const topics = [
  {
    tag: "地缘",
    pattern:
      /停火|制裁|冲突|战争|封锁|袭击|空袭|军事行动|安理会|地缘|油轮|红海|霍尔木兹|核电站/,
  },
  {
    tag: "政策",
    pattern:
      /政策|经济工作会议|经济年会|三农|央行|人民银行|美联储|加息|降息|降准|财政部|发改委|商务部|证监会|金融监管|关税|退税|自贸区|出口管制|新规/,
  },
  {
    tag: "宏观",
    pattern:
      /中国经济|全球经济|世界经济|民营经济|GDP|CPI|PPI|PMI|通胀|物价|就业|社融|国债|外汇|汇率|人民币|利率|投资|消费|内需|外贸|进出口|出口|进口|贸易|楼市|房地产|原油|油价|天然气|黄金|股市|金融市场/i,
  },
];

const parser = new XMLParser({ parseTagValue: false, processEntities: false });

type FeedItem = { title: string; pubDate: string; link: string; guid?: string };

function feedItems(xml: string): FeedItem[] {
  const items = parser.parse(xml).rss?.channel?.item;
  return [items]
    .flat()
    .filter(
      (item) =>
        typeof item?.title === "string" &&
        typeof item.pubDate === "string" &&
        typeof item.link === "string",
    );
}

// Personal RSS reader: retain only attributed headline links, not article
// bodies, descriptions, images or media embedded in the publisher feeds.
async function readFeed(url: string, now: number): Promise<Story[]> {
  const host = new URL(url).hostname;
  const un = host === "news.un.org";
  const stories: Story[] = [];
  for (const item of feedItems(await download(url))) {
    const link = un ? item.guid : item.link;
    if (typeof link !== "string" || !link.startsWith(`https://${host}/`))
      continue;
    const title = item.title.replace(/\s+/g, " ").replace(/&amp;/g, "&").trim();
    const topic = topics.find(({ pattern }) => pattern.test(title));
    const ms = Date.parse(item.pubDate);
    if (!topic || !Number.isFinite(ms) || ms > now || ms < now - 7 * day)
      continue;
    stories.push({
      title,
      time: beijing(ms),
      source: un ? "联合国新闻" : "中国新闻网",
      tag: topic.tag,
      important:
        /央行|美联储|加息|降息|降准|关税|经济工作会议|经济年会|GDP|CPI|PMI|停火|制裁|封锁|红海|霍尔木兹/i.test(
          title,
        ),
      url: link,
    });
  }
  return stories;
}

export async function readNews(now: number) {
  const batches = await Promise.all(
    feeds.map((url) => readFeed(url, now).catch(() => [])),
  );
  const seen = new Set<string>();
  return batches
    .flat()
    .sort((a, b) => b.time.localeCompare(a.time))
    .filter(({ title, url }) => {
      const key = title.replace(/[\s，。！？：、“”《》]/g, "");
      if (seen.has(key) || seen.has(url)) return false;
      seen.add(key).add(url);
      return true;
    })
    .slice(0, 20);
}

// Only promote a newer Fed edition when Table 1 explicitly identifies both
// median series and their forecast year. Never carry numbers across editions.
export async function readOutlooks() {
  const { outlooks } = initialBrief;
  const signal = AbortSignal.timeout(3500);
  const xml = await download(
    "https://www.federalreserve.gov/feeds/press_monetary.xml",
    21600,
    signal,
  );
  const release = feedItems(xml).find(({ title }) =>
    title.includes("release economic projections"),
  );
  const stamp = release?.link.match(/monetary(\d{4})(\d\d)(\d\d)[a-z]\.htm$/);
  const fed = outlooks.find(({ institution }) => institution === "美联储");
  if (!stamp || !fed) return outlooks;

  const date = stamp.slice(1).join("-");
  if (date <= fed.date || !(Date.parse(date) <= Date.now())) return outlooks;
  const url = `https://www.federalreserve.gov/monetarypolicy/fomcprojtabl${stamp
    .slice(1)
    .join("")}.htm`;
  const table = await download(url, 21600, signal);
  if (!table.includes('id="xt1a2">Median<')) return outlooks;
  const year = table.match(/headers="xt1a2" id="xt1b2">(\d{4})<\/th>/)?.[1];
  const gdp = table.match(
    /id="xt1r1">Change in real GDP<\/th>[^]*?headers="xt1a2 xt1b2 xt1r1">(-?\d+\.\d+)<\/td>/,
  )?.[1];
  const inflation = table.match(
    /id="xt1r5">PCE inflation<\/th>[^]*?headers="xt1a2 xt1b2 xt1r5">(-?\d+\.\d+)<\/td>/,
  )?.[1];
  if (!year || !gdp || !inflation) return outlooks;
  const updated = {
    ...fed,
    date,
    url,
    title: `美联储发布${year}年美国增长和通胀预测`,
    summary: `议息会议参与者预计，${year}年四季度实际GDP同比增速中位数为${gdp}%，同期PCE通胀预测中位数为${inflation}%。`,
  };
  return outlooks
    .map((item) => (item === fed ? updated : item))
    .sort((a, b) => b.date.localeCompare(a.date));
}
