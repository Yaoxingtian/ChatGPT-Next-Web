import test from "node:test";
import assert from "node:assert/strict";
import {
  chinaDate,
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
