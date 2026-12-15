// Calls our own serverless function (api/markets.js), which adds the CoinGecko key on the server.
const API = "/api/markets";
const BASE_INTERVAL = 300; // seconds between refreshes (5 min keeps us within the Demo plan's 10k calls/month)
const RATE_LIMIT_WAIT = 180; // seconds to wait after a 429 response

let coins = [];
let lastUpdated = null;
let nextAt = 0;
let timer = null;
let interval = BASE_INTERVAL;
let chart = null;

const $ = (id) => document.getElementById(id);
const usd = (n, digits = 2) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const priceFmt = (n) => (n == null ? "–" : usd(n, n < 1 ? 6 : 2));
const compact = (n) => (n == null ? "–" : "$" + Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n));
const pct = (n) => (n == null ? "–" : (n >= 0 ? "+" : "") + n.toFixed(2) + "%");
const cls = (n) => (n == null ? "" : n >= 0 ? "up" : "down");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function showError(msg) {
  const box = $("error");
  box.textContent = msg;
  box.style.display = msg ? "block" : "none";
}

async function load() {
  clearTimeout(timer);
  try {
    const res = await fetch(API, { cache: "no-store" });
    if (res.status === 429) throw new Error("rate-limit");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("empty response");
    coins = data;
    lastUpdated = new Date();
    interval = BASE_INTERVAL;
    showError("");
  } catch (err) {
    interval = err.message === "rate-limit" ? RATE_LIMIT_WAIT : BASE_INTERVAL;
    showError(
      err.message === "rate-limit"
        ? "CoinGecko rate limit reached. Showing last good data and retrying in a few minutes."
        : "Could not load live data (" + err.message + "). Showing last good data and retrying soon."
    );
  }
  render();
  scheduleNext();
}

function scheduleNext() {
  clearTimeout(timer);
  nextAt = Date.now() + interval * 1000;
  timer = setTimeout(load, interval * 1000);
}

function updateStatus() {
  const left = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
  const updated = lastUpdated ? "Last updated " + lastUpdated.toLocaleTimeString() + " · " : "";
  $("status").textContent = updated + "next refresh in " + left + "s";
}

// Filters applied to the data we already have (no extra API calls needed).
function visibleCoins() {
  const q = $("search").value.trim().toLowerCase();
  const top = Number($("top").value);
  const dir = $("direction").value;
  const sort = $("sort").value;

  let list = coins.slice(0, top).filter((c) => !q || c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q));
  if (dir === "up") list = list.filter((c) => (c.price_change_percentage_24h ?? 0) >= 0);
  if (dir === "down") list = list.filter((c) => (c.price_change_percentage_24h ?? 0) < 0);
  if (sort === "price") list = [...list].sort((a, b) => b.current_price - a.current_price);
  if (sort === "change") list = [...list].sort((a, b) => (b.price_change_percentage_24h ?? -Infinity) - (a.price_change_percentage_24h ?? -Infinity));
  return list;
}

function renderSummary(list) {
  const cap = list.reduce((s, c) => s + (c.market_cap || 0), 0);
  const withChange = list.filter((c) => c.price_change_percentage_24h != null);
  const avg = withChange.length ? withChange.reduce((s, c) => s + c.price_change_percentage_24h, 0) / withChange.length : null;
  const sorted = [...withChange].sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
  const gainer = sorted[0];
  const loser = sorted[sorted.length - 1];

  $("cCount").textContent = list.length;
  $("cCap").textContent = compact(cap);
  $("cAvg").textContent = pct(avg);
  $("cAvg").className = "value " + cls(avg);
  $("cGain").textContent = gainer ? `${gainer.symbol.toUpperCase()} ${pct(gainer.price_change_percentage_24h)}` : "–";
  $("cGain").className = "value up";
  $("cLose").textContent = loser ? `${loser.symbol.toUpperCase()} ${pct(loser.price_change_percentage_24h)}` : "–";
  $("cLose").className = "value down";
}

function renderTable(list) {
  $("rows").innerHTML = list
    .map((c) => `<tr>
      <td class="left">${c.market_cap_rank ?? ""}</td>
      <td class="left"><div class="coin"><img src="${esc(c.image)}" alt="" loading="lazy"><span>${esc(c.name)}</span><span class="sym">${esc(c.symbol.toUpperCase())}</span></div></td>
      <td>${priceFmt(c.current_price)}</td>
      <td class="${cls(c.price_change_percentage_24h)}">${pct(c.price_change_percentage_24h)}</td>
      <td>${compact(c.market_cap)}</td>
    </tr>`)
    .join("");
  $("empty").style.display = list.length ? "none" : "block";
}

function renderChart(list) {
  if (typeof Chart === "undefined") return; // chart library not loaded (offline); the table still works
  const labels = list.map((c) => c.symbol.toUpperCase());
  const values = list.map((c) => c.price_change_percentage_24h ?? 0);
  const colors = values.map((v) => (v >= 0 ? "rgba(46,204,113,.85)" : "rgba(231,76,60,.85)"));
  if (!chart) {
    chart = new Chart($("chart"), {
      type: "bar",
      data: { labels, datasets: [{ label: "24h %", data: values, backgroundColor: colors }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: "#8a91ad", callback: (v) => v + "%" }, grid: { color: "#262b42" } },
          x: { ticks: { color: "#e9ecf5" }, grid: { display: false } },
        },
      },
    });
  } else {
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.data.datasets[0].backgroundColor = colors;
    chart.update();
  }
}

function render() {
  const list = visibleCoins();
  renderSummary(list);
  renderTable(list);
  renderChart(list);
  updateStatus();
}

["search", "top", "direction", "sort"].forEach((id) => {
  $(id).addEventListener("input", render);
  $(id).addEventListener("change", render);
});
$("refresh").addEventListener("click", load);

load();
setInterval(updateStatus, 1000);
