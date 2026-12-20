import test from "node:test";
import assert from "node:assert/strict";
import { coinPrice, coins, rankedCoins } from "../app/markets/crypto.ts";
import {
  chinaDate,
  compareReturns,
  movement,
  price,
  quote,
  readSeries,
} from "../app/markets/markets.ts";

function read(candles, symbol = "AAPL") {
  return readSeries({ symbol, source: "fixture", candles }, "AAPL");
}

test("use sorted, unique session dates and ignore invalid or future bars", () => {
  const data = read([
    { time: 172800, close: 3 },
    { time: 86400, close: 1 },
    { time: 86401, close: 2 },
    { time: 259200, close: null },
    { time: Date.now() / 1000 + 86400, close: 5 },
  ]);
  assert.deepEqual(data.points, [
    { date: "1970-01-02", value: 2 },
    { date: "1970-01-03", value: 3 },
  ]);
  assert.equal(quote(data).percent, 50);
});

test("reject mismatched symbols or insufficient history", () => {
  assert.throws(() => read([], "MSFT"), /Unexpected/);
  assert.throws(() => read([{ time: 1, close: 5 }]), /No comparable/);
});

test("quote changes respect periods, zero denominators and yield units", () => {
  const series = read([
    { time: 86400, close: 0 },
    { time: 172800, close: 4 },
    { time: 259200, close: 4.01 },
  ]);
  assert.equal(movement(series, "美债"), "+1.0 bp");
  assert.equal(movement(series, "美股焦点"), "+0.25%");
  assert.equal(movement(series, "美股焦点", 2), "—");
  assert.equal(price(4.01, "美债"), "4.010%");
  assert.equal(price(7.01, "外汇"), "7.0100");
});

test("Beijing display dates advance independently of browser time zone", () => {
  assert.equal(
    chinaDate("2025-12-31T16:00:00Z").slice(0, 16),
    "2026-01-01T00:00",
  );
});

test("crypto rankings omit unknown values and keep gainers and losers separate", () => {
  assert.equal(new Set(coins.map((c) => c.id)).size, 18);
  const quotes = {
    bitcoin: { change: -3, volume: 7 },
    ethereum: { change: 5, volume: null },
    solana: { change: -8, volume: 10 },
    sui: { change: null, volume: 6 },
  };
  const codes = (mode) => rankedCoins(quotes, mode).map((c) => c.code);
  assert.deepEqual(codes("涨幅榜"), ["ETH"]);
  assert.deepEqual(codes("跌幅榜"), ["SOL", "BTC"]);
  assert.deepEqual(codes("成交额"), ["SOL", "BTC", "SUI"]);
  assert.equal(coinPrice(0.00000324), "$0.00000324");
  assert.equal(coinPrice(0.999871), "$0.999871");
});

test("compare on common dates only, excluding weekends absent from equities and today's incomplete bar", () => {
  const series = (rows) => ({
    points: rows.map(([day, value]) => ({ date: `2026-01-${day}`, value })),
  });
  const prices = {
    btc: series([
      ["02", 50],
      ["03", 45],
      ["05", 60],
      ["09", 75],
      ["10", 80],
    ]),
    stocks: series([
      ["02", 100],
      ["05", 85],
      ["09", 75],
      ["10", 110],
    ]),
  };
  const now = Date.parse("2026-01-10T12:00Z");
  const chart = compareReturns(prices, ["btc", "stocks"], 7, now);
  assert.deepEqual(chart.dates, ["2026-01-02", "2026-01-05", "2026-01-09"]);
  assert.deepEqual(
    chart.lines.map((line) => line.at(-1)),
    [50, -25],
  );
  assert.equal(compareReturns(prices, ["btc", "stocks"], 365, now), undefined);
  assert.equal(compareReturns(prices, ["btc", "missing"], 7, now), undefined);
  assert.equal(
    compareReturns(
      {
        btc: series([
          ["02", 0],
          ["09", 7],
        ]),
      },
      ["btc"],
      7,
      now,
    ),
    undefined,
  );
});
