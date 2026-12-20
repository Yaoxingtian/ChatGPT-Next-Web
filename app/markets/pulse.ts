import type { Story } from "./brief";

export type Asset = "BTC" | "ETH";
export type Source = { source: string; url: string };

export type EtfFlow = Source & {
  asset: Asset;
  date: string | null; // US trading date (YYYY-MM-DD)
  netUsd: number | null;
};

export type Perpetual = Source & {
  asset: Asset;
  instrument: string;
  fundingRate: number | null; // decimal: 0.0001 = 0.01%
  fundingTime: string | null; // upcoming settlement, not the fetch time
  openInterestUsd: number | null;
  openInterestTime: string | null;
};

export type CryptoPulse = {
  etfs: EtfFlow[];
  perpetuals: Perpetual[];
  liquidations: Source & {
    scope: string;
    usd: number | null;
    sampleSources?: Source[];
  };
  news: Story[];
  newsSources: Source[];
  updatedAt: string;
};
