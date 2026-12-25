// Builds h1b.json: H1B filing history for the companies on Crossway, from h1bdata.info (public Department of Labor filings).
// Runs in GitHub Actions. Resumable: keeps a cache and refreshes the companies that are missing or oldest, within a time budget.
// Usage: JOBS=jobs/index.json OUT=out node h1b/scrape.mjs
import fs from "fs";
import path from "path";
import { ROLES } from "../job-pages.mjs";

const OUT = process.env.OUT || "out", JOBS = process.env.JOBS || "jobs/index.json";
const BUDGET = +(process.env.MINUTES || 80) * 60e3, GAP = 1200, STALE = 90 * 864e5, t0 = Date.now();
const UA = "CrosswayBot/1.0 (+https://crosswayhq.com; job board, reads public H1B filings politely)";
const Y = new Date().getUTCFullYear(), YEARS = [Y - 1, Y];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- names ----
const SUFFIX = new Set("PBC OPCO INCORPORATED LLC L L C CORP CORPORATION CO COMPANY LTD LIMITED LP LLP PLC PC PLLC USA US U S AMERICA AMERICAS NA N A THE HOLDINGS HOLDING GROUP".split(" "));
const EXTRA = new Set("TECHNOLOGIES TECHNOLOGY TECH SOFTWARE LABS LAB PLATFORMS PLATFORM INTERACTIVE SERVICES SERVICE SOLUTIONS SYSTEMS FINANCIAL DIGITAL AI NETWORKS INTERNATIONAL GLOBAL COM WEB DEVELOPMENT CENTER OPERATIONS HQ APP APPS DATA ANALYTICS CLOUD MEDIA HEALTH INSURANCE BANK BANKING CAPITAL MARKETS SECURITIES PAYMENTS COMMERCE ENTERPRISES ENTERPRISE CONSULTING NATIONAL ASSOCIATION ADVERTISING RETAIL PUBLIC SECTOR CLIENT WEALTH PAYMENTS SERVICES".split(" "));
export const norm = s => String(s || "").toUpperCase().replace(/&AMP;/g, "&").replace(/&/g, " AND ").replace(/\.COM\b/g, " COM").replace(/[^A-Z0-9 ]+/g, " ").split(/\s+/).filter(w => w && !SUFFIX.has(w)).join(" ").replace(/( AND)+$/, "");
export const clean = s => String(s || "").replace(/\(.*?\)/g, " ").replace(/,?\s*(inc|llc|ltd|corp|corporation|co|plc|l\.?l\.?c)\.?$/i, "").replace(/\s+/g, " ").trim();
const ALIAS = fs.existsSync("h1b/aliases.json") ? JSON.parse(fs.readFileSync("h1b/aliases.json", "utf8")) : {};
// a filing belongs to the company when its employer name is the company name, maybe plus generic words ("Peloton Interactive")
export function owns(key, emp, extraKeys = []) {
  const e = norm(emp);
  for (const k of [key, ...extraKeys]) {
    if (!k) continue;
    if (e === k) return true;
    if (e.startsWith(k + " ") && e.slice(k.length + 1).split(" ").every(w => EXTRA.has(w))) return true;
  }
  return false;
}

// ---- roles ----
const roleOf = t => { for (const [s, , re, ex] of ROLES) if (re.test(t) && !(ex && ex.test(t))) return s; return "" };

// ---- page ----
const txt = h => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ").trim();
async function page(em, year) {
  const url = `https://h1bdata.info/index.php?em=${encodeURIComponent(em)}&job=&city=&year=${year}`;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (r.status === 429 || r.status >= 500) { await sleep(15000 * (k + 1)); continue }
      if (!r.ok) return { err: r.status, rows: [] };
      const h = await r.text(), rows = [];
      for (const tr of h.split(/<tr[\s>]/i).slice(1)) {
        const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => txt(m[1]));
        if (td.length >= 5 && /^[\d,]+$/.test(td[2])) rows.push({ emp: td[0], t: td[1], pay: +td[2].replace(/,/g, ""), loc: td[3], at: td[4] });
      }
      return { rows };
    } catch (e) { await sleep(5000) }
  }
  return { err: "net", rows: [] };
}

// ---- run ----
const idx = JSON.parse(fs.readFileSync(JOBS, "utf8"));
const n = new Array(idx.cos.length).fill(0);
for (const r of idx.rows) n[r[0]]++;
const order = idx.cos.map((c, i) => [c, n[i]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
const cacheFile = path.join(OUT, "cache.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
// also redo companies whose skipped filings would now count, after a name rule changed
const nowOwns = c => { const al = ALIAS[c] || {}, key = norm(clean(c)); return (cache[c].other || []).some(([n, k]) => k >= 3 && owns(key, n, (al.names || []).map(norm))) };
const todo = order.filter(([c]) => !cache[c] || Date.now() - cache[c].at > STALE || cache[c].v !== 2 || nowOwns(c));
console.log(`companies: ${order.length}, cached: ${Object.keys(cache).length}, to fetch: ${todo.length}`);
let done = 0, errs = 0, statuses = {};
for (const [co] of todo) {
  if (Date.now() - t0 > BUDGET) break;
  const al = ALIAS[co] || {}, key = norm(clean(co)), search = al.q || clean(co);
  if (key.length < 2) { cache[co] = { v: 2, at: Date.now(), none: 1 }; continue }
  const fy = {}, r = {}, pays = {}, names = {}, other = {};
  let bad = false;
  for (const y of YEARS) {
    const p = await page(search, y); await sleep(GAP);
    if (p.err) { statuses[p.err] = (statuses[p.err] || 0) + 1; bad = true; break }
    for (const x of p.rows) {
      if (!owns(key, x.emp, (al.names || []).map(norm))) { other[x.emp] = (other[x.emp] || 0) + 1; continue }
      names[x.emp] = (names[x.emp] || 0) + 1; fy[y] = (fy[y] || 0) + 1;
      const s = roleOf(x.t); if (s) { r[s] = (r[s] || 0) + 1; (pays[s] = pays[s] || []).push(x.pay) }
    }
  }
  if (bad) { errs++; if (errs > 25 && done < 5) { console.log("site is refusing us, stopping", statuses); break } continue }
  const w = {}; for (const [s, a] of Object.entries(pays)) if (a.length >= 3) { a.sort((x, y) => x - y); w[s] = Math.round(a[a.length >> 1] / 1000) }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6);
  cache[co] = { v: 2, at: Date.now(), q: search, fy, r, w, names: top(names), other: top(other) };
  if (++done % 50 === 0) { console.log(`${done} done, ${Math.round((Date.now() - t0) / 60e3)} min`); fs.writeFileSync(cacheFile, JSON.stringify(cache)) }
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(cacheFile, JSON.stringify(cache));
// the small file the jobs pull reads: company -> [filings by year, filings by role, median filed pay by role ($k)]
const slim = {};
for (const [co, c] of Object.entries(cache)) if (c.fy) slim[co] = [c.fy, c.r, c.w];
const roleTot = {}; for (const c of Object.values(slim)) for (const [s, k] of Object.entries(c[1])) roleTot[s] = (roleTot[s] || 0) + k;
fs.writeFileSync(path.join(OUT, "h1b.json"), JSON.stringify({ built: new Date().toISOString(), years: YEARS, roles: roleTot, co: slim }));
console.log(`fetched ${done} this run, errors ${errs}`, statuses, `cache ${Object.keys(cache).length}, with filings ${Object.values(cache).filter(c => c.fy && Object.keys(c.fy).length).length}`);
