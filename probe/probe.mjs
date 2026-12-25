// Finds which job board each company uses (Greenhouse, Lever, Ashby, SmartRecruiters, Workday) by trying likely board names.
// Runs in GitHub Actions. Writes probe/out.json: company -> boards found with their job counts.
import fs from "fs";
const names = JSON.parse(fs.readFileSync("probe/names.json", "utf8"));
const UA = { "User-Agent": "CrosswayBot/1.0 (+https://crosswayhq.com)" };
const T = async (url, opt = {}) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(url, { ...opt, headers: { ...UA, ...(opt.headers || {}) }, signal: c.signal }); if (!r.ok) return null; return await r.json() } catch { return null } finally { clearTimeout(t) } };
const STOP = /\b(inc|llc|corp|corporation|company|co|group|holdings|the|technologies|technology|labs|ai|health|financial|systems|networks)\b/g;
function slugs(n) {
  const b = n.toLowerCase().replace(/&/g, "and").replace(/[.'’]/g, ""), w = b.split(/[^a-z0-9]+/).filter(Boolean), core = b.replace(STOP, " ").split(/[^a-z0-9]+/).filter(Boolean);
  const s = new Set([w.join(""), w.join("-"), core.join(""), core.join("-"), w[0], w.join("") + "hq", w.join("") + "inc", w.join("") + "careers", w.join("") + "jobs", core.join("") + "ai", w.join("_")]);
  return [...s].filter(x => x && x.length >= 2);
}
const pool = async (items, n, fn) => { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]) } })); return out };
async function one(name) {
  const S = slugs(name), hits = [];
  await Promise.all(S.map(async s => {
    const [g, l, a, sr] = await Promise.all([
      T(`https://boards-api.greenhouse.io/v1/boards/${s}/jobs`), T(`https://api.lever.co/v0/postings/${s}?mode=json&limit=500`),
      T(`https://api.ashbyhq.com/posting-api/job-board/${s}`), T(`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=1`)]);
    if (g && Array.isArray(g.jobs) && g.jobs.length) { const info = await T(`https://boards-api.greenhouse.io/v1/boards/${s}`); hits.push({ ats: "gh", tok: s, n: g.jobs.length, label: info && info.name, us: g.jobs.filter(j => /united states|, [A-Z]{2}\b|remote|usa|\bus\b/i.test((j.location && j.location.name) || "")).length }) }
    if (Array.isArray(l) && l.length) hits.push({ ats: "lv", tok: s, n: l.length, label: l[0].categories && l[0].categories.team });
    if (a && Array.isArray(a.jobs) && a.jobs.length) hits.push({ ats: "as", tok: s, n: a.jobs.length });
    if (sr && sr.totalFound > 0) hits.push({ ats: "sr", tok: s, n: sr.totalFound, label: sr.content && sr.content[0] && sr.content[0].company && sr.content[0].company.name });
  }));
  // Workday: tenant from the name, common data centers and site names
  const ten = [S[0]].filter(Boolean), sites = t => { const T = t[0].toUpperCase() + t.slice(1); return [...new Set(["External", "Careers", "External_Careers", `${T}Careers`, `${T}_Careers`, `${t}`, `${T}External`])] };
  const tries = [];
  for (const t of ten) for (const wd of ["wd1", "wd5", "wd3", "wd12"]) for (const site of sites(t)) tries.push([t, wd, site]);
  const wh = await pool(tries, 12, async ([t, wd, site]) => { const j = await T(`https://${t}.${wd}.myworkdayjobs.com/wday/cxs/${t}/${site}/jobs`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ appliedFacets: {}, limit: 1, offset: 0, searchText: "" }) }); return j && j.total > 0 ? { ats: "wd", tok: `${t}|${wd}|${site}`, n: j.total } : null });
  // one Workday hit per tenant is enough
  const seenT = new Set(); for (const h of wh) if (h && !seenT.has(h.tok.split("|")[0])) { seenT.add(h.tok.split("|")[0]); hits.push(h) }
  return { name, hits };
}
const t0 = Date.now(), res = {};
const DL = Date.now() + 48 * 60e3; let done = 0;
const all = await pool(names, 8, async n => { if (Date.now() > DL) return { name: n, hits: [], skipped: 1 }; const r = await one(n); res[n] = r.hits; if (++done % 20 === 0) fs.writeFileSync("probe/out.json", JSON.stringify(res, null, 1)); console.log(n, JSON.stringify(r.hits.map(h => `${h.ats}:${h.tok}:${h.n}`))); return r });
for (const r of all) res[r.name] = r.hits;
fs.writeFileSync("probe/out.json", JSON.stringify(res, null, 1));
console.log("done", Object.values(res).filter(h => h.length).length, "of", names.length, "have a board,", Math.round((Date.now() - t0) / 1000), "s");
