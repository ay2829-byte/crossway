// Tries the career site APIs of big companies that use no common job board, and logs what each answers.
import fs from "fs";
const UA = { "User-Agent": "Mozilla/5.0 (compatible; CrosswayBot/1.0; +https://crosswayhq.com)", Accept: "application/json,text/html;q=0.9,*/*;q=0.8" };
const go = async (name, url, opt = {}) => { try { const r = await fetch(url, { ...opt, headers: { ...UA, ...(opt.headers || {}) } }); const t = await r.text(); return { name, url, status: r.status, len: t.length, head: t.slice(0, 400).replace(/\s+/g, " ") } } catch (e) { return { name, url, err: String(e) } } };
const out = await Promise.all([
  go("tesla state", "https://www.tesla.com/cua-api/apps/careers/state"),
  go("tesla search", "https://www.tesla.com/cua-api/careers/search?query=&location=&department=&type=&site=US&limit=10"),
  go("meta graphql page", "https://www.metacareers.com/jobs"),
  go("meta jobsearch", "https://www.metacareers.com/graphql", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "fb_api_req_friendly_name=CareersJobSearchResultsQuery&variables=%7B%22search_input%22%3A%7B%22q%22%3A%22%22%7D%7D" }),
  go("microsoft pcsx", "https://apply.careers.microsoft.com/api/pcsx/search?domain=microsoft.com&query=&location=United%20States&start=0&num=10"),
  go("microsoft apply v2", "https://apply.careers.microsoft.com/api/apply/v2/jobs?domain=microsoft.com&start=0&num=10&location=United%20States"),
  go("microsoft gcs", "https://gcsservices.careers.microsoft.com/search/api/v1/search?lc=United%20States&l=en_us&pg=1&pgSz=20&o=Recent"),
  go("servicenow sr", "https://api.smartrecruiters.com/v1/companies/ServiceNow/postings?limit=1"),
  go("spotify lever", "https://api.lever.co/v0/postings/spotify?mode=json&limit=1"),
  go("shopify", "https://www.shopify.com/careers/search.json"),
  go("visa sr", "https://api.smartrecruiters.com/v1/companies/Visa/postings?limit=1"),
  go("jpmc oracle", "https://jpmc.fa.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=CX_1001,limit=5,offset=0"),
  go("ibm", "https://www-api.ibm.com/search/api/v2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appId: "careers", scopes: ["careers2"], query: { bool: { must: [] } }, size: 5, from: 0 }) }),
  go("uber", "https://www.uber.com/api/loadSearchJobsResults?localeCode=en", { method: "POST", headers: { "Content-Type": "application/json", "x-csrf-token": "x" }, body: JSON.stringify({ limit: 5, page: 0, params: {} }) }),
  go("google", "https://www.google.com/about/careers/applications/jobs/results?page=1"),
]);
fs.writeFileSync("probe/custom.json", JSON.stringify(out, null, 1));
for (const o of out) console.log(o.name, o.status ?? o.err, o.len, (o.head || "").slice(0, 160));
