import { NextResponse } from "next/server";
import { Brief, initialBrief } from "../../markets/brief";
import { readCalendar } from "./calendar";
import { readNews, readOutlooks } from "./sources";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = Date.now();
  const [news, events, outlooks] = await Promise.all([
    readNews(now),
    readCalendar(now),
    readOutlooks().catch(() => initialBrief.outlooks),
  ]);
  const brief: Brief = {
    news: news.length ? news : initialBrief.news,
    outlooks,
    events: events.length ? events : initialBrief.events,
    updatedAt: news.length ? new Date().toISOString() : null,
  };
  return NextResponse.json(brief, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
