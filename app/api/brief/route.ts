import { NextResponse } from "next/server";
import { Brief, initialBrief } from "../../markets/brief";
import { readCalendar } from "./calendar";
import { readMacro } from "./macro";
import { readNews, readOutlooks } from "./sources";

export const revalidate = 180;

export async function GET() {
  if (process.env.BUILD_APP) return NextResponse.json(initialBrief);
  const now = Date.now();
  const [news, events, outlooks, rates, inflation] = await Promise.all([
    readNews(now),
    readCalendar(now),
    readOutlooks().catch(() => initialBrief.outlooks),
    readMacro("rates").catch(() => undefined),
    readMacro("inflation").catch(() => undefined),
  ]);
  const brief: Brief = {
    news: news.length ? news : initialBrief.news,
    outlooks,
    rates,
    inflation,
    events: events.length ? events : initialBrief.events,
    updatedAt: news.length ? new Date().toISOString() : null,
  };
  return NextResponse.json(brief, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
