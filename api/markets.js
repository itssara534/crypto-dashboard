// Vercel serverless function. Runs on the server, so the API key never reaches the browser.
// Set COINGECKO_API_KEY in the Vercel project's Environment Variables (or in .env for `vercel dev`).
module.exports = async function handler(req, res) {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) {
    res.status(500).json({ error: "COINGECKO_API_KEY is not set on the server" });
    return;
  }

  const url =
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h";

  try {
    const upstream = await fetch(url, {
      headers: { accept: "application/json", "x-cg-demo-api-key": key },
    });
    if (upstream.status === 429) {
      res.status(429).json({ error: "rate-limit" });
      return;
    }
    if (!upstream.ok) {
      res.status(upstream.status).json({ error: "upstream " + upstream.status });
      return;
    }
    const data = await upstream.json();
    // Cache at the edge for 5 minutes so many visitors do not use up the key's limit.
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    res.status(200).json(data);
  } catch (err) {
    res.status(502).json({ error: "could not reach CoinGecko" });
  }
};
