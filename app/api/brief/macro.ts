import { economies, type Macro } from "../../markets/brief";
import { download } from "./sources";

// BIS dataonly CSV contains only codes, ISO dates and numbers. Never use
// the verbose CSV here: its source notes contain commas and line breaks.
export async function readMacro(metric: "rates" | "inflation"): Promise<Macro> {
  const regions = Object.keys(economies).join("+");
  const daily = metric === "rates";
  const path = daily ? `WS_CBPOL/D.${regions}` : `WS_LONG_CPI/M.${regions}.771`;
  const text = await download(
    `https://stats.bis.org/api/v1/data/${path}?lastNObservations=${
      daily ? 90 : 12
    }&format=csv&detail=dataonly`,
    21600,
  );
  const data: Macro = {};
  for (const line of text.trim().split(/\r?\n/)) {
    const cells = line.split(",");
    const key = cells[1] as keyof typeof economies;
    if (!Object.hasOwn(economies, key)) continue;
    if (daily ? cells[0] !== "D" : cells[0] !== "M" || cells[2] !== "771")
      continue;
    const [date, raw] = cells.slice(-2);
    if (
      !raw.trim() ||
      !Number.isFinite(Number(raw)) ||
      !/^\d{4}-\d\d(-\d\d)?$/.test(date)
    )
      continue;
    (data[key] ??= []).push({ date, value: Number(raw) });
  }
  for (const points of Object.values(data))
    points.sort((a, b) => a.date.localeCompare(b.date));
  return data;
}
