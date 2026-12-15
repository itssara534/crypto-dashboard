# Crypto Live Dashboard

A single-page dashboard that shows live cryptocurrency prices from the CoinGecko API (uses a free Demo key kept on the server).

## Features
- Live data: top coins by market cap, refreshed automatically every 5 minutes (with a countdown and "last updated" time).
- Filters: search by name or symbol, top 10 / 25 / 50, gainers only or losers only.
- Sorting: market cap rank, price, or 24h change.
- Summary cards: coins shown, total market cap, average 24h change, top gainer, top loser.
- Chart: 24h % change for the coins currently shown (Chart.js).
- Error handling: shows a message when the API fails or the rate limit is reached, and keeps the last good data.

## Plan limits
- Uses the CoinGecko Demo plan: 10,000 calls per month, 100 calls per minute. A 5 minute refresh keeps usage within the limit.
- Attribution to CoinGecko is shown in the page footer, as the Demo plan requires.

## Files
- `index.html`: page structure. Loads the other files.
- `style.css`: all styles.
- `app.js`: all JavaScript (data fetching, filters, table, chart).

## Setup (API key)
1. Get a free Demo key at https://www.coingecko.com/en/developers/dashboard
2. Copy `.env.example` to `.env` and paste the key after `COINGECKO_API_KEY=`. The `.env` file is gitignored, so it is never uploaded.
3. Run locally with the Vercel CLI, which runs the `api/` function: `npx vercel dev`, then open the address it prints.
4. Deploy to Vercel: import the GitHub repo, then add `COINGECKO_API_KEY` in Project Settings → Environment Variables.

The browser never sees the key. `api/markets.js` is a server function that adds the key to the request. Opening `index.html` directly from a file will not load data, because the page needs the `/api/markets` function.


## API
- Endpoint: `https://api.coingecko.com/api/v3/coins/markets` (called on the server with the Demo key)
- Docs: https://docs.coingecko.com/docs/keyless-public-api
- Keyless limit is about 5 calls per minute per IP, so the refresh interval is 60 seconds.
