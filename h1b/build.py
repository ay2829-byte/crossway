# Builds h1b.json from the Department of Labor's H1B filing records (LCA disclosure data).
# For each employer: certified H1B filings per fiscal year, filings per Crossway role, and median filed pay per role.
# Runs in GitHub Actions (needs internet). Usage: python h1b/build.py roles.json out/h1b.json
import json, re, sys, os, urllib.request, statistics, collections
from python_calamine import CalamineWorkbook

roles = [(s, re.compile(a, re.I), re.compile(b, re.I) if b else None) for s, a, b in json.load(open(sys.argv[1]))]
OUT = sys.argv[2]
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
BASE = "https://www.dol.gov/sites/dolgov/files/ETA/oflc/pdfs/LCA_Disclosure_Data_FY{y}_Q{q}.xlsx"

def fetch(y):
    # a fiscal year's file is cumulative, so take the latest quarter that exists
    for q in (4, 3, 2, 1):
        url = BASE.format(y=y, q=q); path = f"/tmp/lca_{y}.xlsx"
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r, open(path, "wb") as f:
                while True:
                    b = r.read(1 << 20)
                    if not b: break
                    f.write(b)
            if os.path.getsize(path) > 1e6:
                print(f"FY{y}: Q{q}", os.path.getsize(path) // 1e6, "MB", flush=True); return path, q
        except Exception as e:
            print(f"FY{y} Q{q}: {e}", flush=True)
    return None, 0

def annual(v, unit):
    try: v = float(str(v).replace(",", "").replace("$", ""))
    except: return None
    u = str(unit or "Year").lower()
    m = {"hour": 2080, "week": 52, "bi-weekly": 26, "month": 12, "year": 1}
    for k, x in m.items():
        if k in u: v *= x; break
    return v if 20000 <= v <= 1000000 else None

def role_of(t):
    for s, a, b in roles:
        if a.search(t) and not (b and b.search(t)): return s
    return ""

emp = {}            # name -> {"fy": {y: n}, "r": {role: n}, "soc": {major: n}, "w": {role: [pay]}}
nat = collections.Counter(); natsoc = collections.Counter(); years = []
import datetime
fy_now = datetime.date.today().year + (1 if datetime.date.today().month >= 10 else 0)
for y in range(fy_now - 3, fy_now + 1):
    path, q = fetch(y)
    if not path: continue
    years.append([y, q])
    ws = CalamineWorkbook.from_path(path).get_sheet_by_index(0)
    it = iter(ws.iter_rows()); head = [str(h).strip().upper() for h in next(it)]
    ix = {h: i for i, h in enumerate(head)}
    def col(*names):
        for n in names:
            if n in ix: return ix[n]
        return None
    cS, cV, cE, cT, cC = col("CASE_STATUS"), col("VISA_CLASS"), col("EMPLOYER_NAME"), col("JOB_TITLE"), col("SOC_CODE")
    cW, cU = col("WAGE_RATE_OF_PAY_FROM"), col("WAGE_UNIT_OF_PAY")
    print("columns ok:", all(c is not None for c in (cS, cV, cE, cT)), flush=True)
    n = 0
    for row in it:
        st = str(row[cS] or "")
        if not st.lower().startswith("certified") or str(row[cV] or "").strip() != "H-1B": continue
        name = re.sub(r"\s+", " ", str(row[cE] or "")).strip().upper()
        if not name: continue
        t = str(row[cT] or ""); r = role_of(t); soc = str(row[cC] or "")[:2]
        e = emp.setdefault(name, {"fy": {}, "r": {}, "soc": {}, "w": {}})
        e["fy"][y] = e["fy"].get(y, 0) + 1
        if soc: e["soc"][soc] = e["soc"].get(soc, 0) + 1; natsoc[soc] += 1
        if r:
            e["r"][r] = e["r"].get(r, 0) + 1; nat[r] += 1
            if cW is not None:
                w = annual(row[cW], row[cU] if cU is not None else None)
                if w: e["w"].setdefault(r, []).append(w)
        n += 1
    print(f"FY{y}: {n} certified H1B filings", flush=True)
    os.remove(path)

out = {"built": datetime.date.today().isoformat(), "years": years, "nat": nat, "natsoc": natsoc, "emp": {}}
for name, e in emp.items():
    w = {r: round(statistics.median(v) / 1000) for r, v in e["w"].items() if len(v) >= 3}
    out["emp"][name] = [e["fy"], e["r"], e["soc"], w]
os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
json.dump(out, open(OUT, "w"), separators=(",", ":"))
print("employers:", len(out["emp"]), "size MB:", os.path.getsize(OUT) // 1e6)
