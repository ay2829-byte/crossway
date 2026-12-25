// Checks guessed Workday career sites for big companies and records which answer, with job counts.
import fs from "fs";
const G = `Bank of America:ghr|wd1|Lateral-US,ghr|wd1|campus
Citi:citi|wd5|2,citi|wd5|External
BlackRock:blackrock|wd1|BlackRock_Professional,blackrock|wd1|BlackRock_Campus
State Street:statestreet|wd1|Global
Fidelity:fmr|wd1|FidelityCareers,fmr|wd1|targeted
Vanguard:vanguard|wd5|vanguard_external
Northern Trust:ntrs|wd1|northerntrust
PNC:pnc|wd5|External
Truist:truist|wd1|Careers
US Bancorp:usbank|wd1|US_Bank_Careers
TD:td|wd3|TD_Bank_Careers
S&P Global:spgi|wd5|SPGI_Careers
Nasdaq:nasdaq|wd1|Global_External_Site
CME Group:cmegroup|wd1|cme_careers
Synchrony:synchronyfinancial|wd5|careers
Ally Financial:ally|wd5|Ally_Careers
Discover:discover|wd5|Discover
Barclays:barclays|wd3|External_Career_Site_Barclays
Deutsche Bank:db|wd3|DBWebsite
KKR:kkr|wd1|KKR
Blackstone:blackstone|wd1|Blackstone_Careers
Carlyle:carlyle|wd5|External
Moody's:moodys|wd5|Careers,moodys|wd5|External
MSCI:msci|wd1|MSCI
Intercontinental Exchange:ice|wd1|ICE_External,intercontinentalexchange|wd1|External
Accenture:accenture|wd103|AccentureCareers
PwC:pwc|wd3|Global_Experienced_Careers,pwc|wd3|US_Entry_Level_Careers
Booz Allen:bah|wd1|BAH_Jobs
Guidehouse:guidehouse|wd1|External
Broadcom:broadcom|wd1|External_Career
Micron Technology:micron|wd1|External
Applied Materials:amat|wd1|External
Lam Research:lamresearch|wd1|LAM
KLA:kla|wd1|Search
Analog Devices:analogdevices|wd1|External
Marvell:marvell|wd1|MarvellCareers
Autodesk:autodesk|wd1|Ext
Electronic Arts:ea|wd1|EA_Careers
eBay:ebay|wd5|apply
PayPal:paypal|wd1|jobs
Dell Technologies:dell|wd1|External
HP:hp|wd5|ExternalCareerSite
Hewlett Packard Enterprise:hpe|wd5|Jobsathpe
Zoom:zoom|wd5|Zoom
Snap:snapchat|wd1|snap
Expedia:expedia|wd5|search
Yahoo:ouryahoo|wd5|careers
Target:target|wd5|targetcareers
Comcast:comcast|wd5|Comcast_Careers
Verizon:verizon|wd12|verizon-careers
T-Mobile:tmobile|wd1|External
AT&T:att|wd1|ATTGeneral
Disney:disney|wd5|disneycareer
Warner Bros. Discovery:warnerbros|wd5|global
NBCUniversal:nbcuniversal|wd5|NBCUniversal
Nike:nike|wd1|nke
General Motors:generalmotors|wd5|Careers_GM
RTX:globalhr|wd5|REC_RTX_Ext_Gateway
Chevron:chevron|wd5|jobs
Merck:msd|wd5|SearchJobs
Amgen:amgen|wd1|Careers
Gilead Sciences:gilead|wd1|gileadcareers
Moderna:modernatx|wd1|M_tx
Regeneron:regeneron|wd1|Careers
CVS Health:cvshealth|wd1|CVS_Health_Careers
Humana:humana|wd5|Humana_External_Career_Site
Cigna:cigna|wd5|cignacareers
Elevance Health:elevancehealth|wd1|ANT
Workday:workday|wd5|Workday
Intel:intel|wd1|External
Adobe:adobe|wd5|external_experienced,adobe|wd5|external_university
Salesforce:salesforce|wd12|External_Career_Site
NVIDIA:nvidia|wd5|NVIDIAExternalCareerSite
Cisco:cisco|wd5|Cisco_Careers
Mastercard:mastercard|wd1|CorporateCareers
Capital One:capitalone|wd12|Capital_One
Visa:visa|wd5|Visa,visa|wd1|Visa_Careers
Morgan Stanley:ms|wd5|External
Wells Fargo:wf|wd1|WellsFargoJobs,wellsfargo|wd1|WellsFargoJobs
State Farm:statefarm|wd1|StateFarm
Allstate:allstate|wd5|allstate_careers
Progressive:progressive|wd5|Progressive
Travelers:travelers|wd5|External
MetLife:metlife|wd5|External
Liberty Mutual:libertymutual|wd5|LMI
Nationwide:nationwide|wd1|Nationwide_Career
USAA:usaa|wd1|USAAJOBSWD
Delta Air Lines:delta|wd1|DeltaCareers
United Airlines:united|wd5|UAL
American Airlines:aa|wd1|AAJobs
FedEx:fedex|wd1|FXE-LAC_External_Career_Site
UPS:hcmportal|wd5|Search
PepsiCo:pepsico|wd1|PepsiCoJobs
Kroger:kroger|wd5|External
General Mills:generalmills|wd5|General_Mills_Careers
3M:3m|wd1|Search
Caterpillar:cat|wd5|CaterpillarCareers
Deere:johndeere|wd5|DeereJobs
Johnson Controls:jci|wd5|JCI
Lockheed Martin:lmco|wd1|LMCareers
L3Harris:l3harris|wd5|External
Leidos:leidos|wd5|External
SAIC:saic|wd1|SAIC
GE Aerospace:geaerospace|wd5|GE_ExternalSite
Honeywell:honeywell|wd5|Honeywell
Siemens:siemens|wd3|External
Garmin:garmin|wd1|Garmin
Synopsys:synopsys|wd1|careers
Cadence:cadence|wd1|External_Careers
Medtronic:medtronic|wd1|MedtronicCareers
Stryker:stryker|wd1|StrykerCareers
Boston Scientific:bostonscientific|wd1|BSCI
Abbott:abbott|wd5|abbottcareers
Thermo Fisher Scientific:thermofisher|wd5|ThermoFisherCareers
Danaher:danaher|wd1|DanaherJobs
Illumina:illumina|wd1|illumina-careers
Bristol Myers Squibb:bristolmyerssquibb|wd5|BMS
Johnson & Johnson:jj|wd5|JJ
Eli Lilly:lilly|wd5|LLY
Procter & Gamble:pg|wd5|1000
Unilever:unilever|wd3|Unilever_Experienced_Professionals
Coca-Cola:coke|wd1|coca-cola-careers
Marriott International:marriott|wd5|marriott_careers
Starbucks:starbucks|wd1|StarbucksExternal
Best Buy:bestbuy|wd5|BestBuy
Lowe's:lowes|wd5|LWS_External_CS
Home Depot:homedepot|wd5|CareerDepot
Costco:costco|wd5|costco
Duke Energy:dukeenergy|wd1|Search
NextEra Energy:nee|wd5|NEE
ExxonMobil:exxonmobil|wd5|ExxonMobil
Intuit:intuit|wd5|Intuit
AMD:amd|wd1|External,amd|wd5|External
IBM:ibm|wd5|IBM
Qualcomm:qualcomm|wd5|External
Texas Instruments:ti|wd1|TI
Seagate:seagatecareers|wd1|Seagate
Western Digital:wdc|wd1|WD_Careers
Juniper Networks:juniper|wd1|External
Arista Networks:arista|wd1|External
NetApp:netapp|wd1|NetAppCareers
Akamai:akamai|wd1|akamaicareers
Nutanix:nutanix|wd1|External`;
const UA = { "User-Agent": "CrosswayBot/1.0 (+https://crosswayhq.com)", "Content-Type": "application/json", Accept: "application/json" };
const res = {};
for (const line of G.split("\n")) {
  const [name, list] = [line.slice(0, line.lastIndexOf(":")), line.slice(line.lastIndexOf(":") + 1)];
  res[name] = [];
  for (const key of list.split(",")) {
    const [t, wd, site] = key.split("|");
    let n = null, st = null;
    for (const w of [wd, ...["wd1", "wd5", "wd3", "wd12", "wd103"].filter(x => x !== wd)]) {
      try { const r = await fetch(`https://${t}.${w}.myworkdayjobs.com/wday/cxs/${t}/${site}/jobs`, { method: "POST", headers: UA, body: JSON.stringify({ appliedFacets: {}, limit: 1, offset: 0, searchText: "" }) }); st = r.status; if (r.ok) { const j = await r.json(); if (j.total > 0) { n = j.total; res[name].push({ tok: `${t}|${w}|${site}`, n }); break } } } catch (e) { st = "err" }
      if (st === 404 && w === wd) continue;
    }
    console.log(name, key, n ?? st);
  }
}
// Meta: does the jobs page carry the job list?
try { const h = await (await fetch("https://www.metacareers.com/jobs", { headers: { "User-Agent": "Mozilla/5.0" } })).text(); const ids = [...new Set([...h.matchAll(/\/jobs\/(\d{6,})/g)].map(m => m[1]))]; const tt = [...h.matchAll(/"title":"([^"]{5,90})"/g)].slice(0, 5).map(m => m[1]); console.log("meta ids", ids.length, tt); res._meta = { ids: ids.length, sample: tt } } catch (e) { console.log("meta", e.message) }
// Microsoft: bigger pages?
try { const j = await (await fetch("https://apply.careers.microsoft.com/api/pcsx/search?domain=microsoft.com&query=&location=United%20States&num=100&start=0", { headers: { "User-Agent": "Mozilla/5.0 (compatible; CrosswayBot/1.0)" } })).json(); console.log("ms count", j.data && j.data.count, "page", j.data && j.data.positions && j.data.positions.length); res._ms = { count: j.data && j.data.count, page: j.data && j.data.positions && j.data.positions.length } } catch (e) { console.log("ms", e.message) }
fs.writeFileSync("probe/wd.json", JSON.stringify(res, null, 1));
