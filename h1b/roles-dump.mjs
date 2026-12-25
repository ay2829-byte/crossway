// Writes Crossway's role patterns as JSON so the H1B builder (Python) can label filings with the same roles
import { ROLES } from "../job-pages.mjs";
import fs from "fs";
fs.writeFileSync(process.argv[2] || "roles.json", JSON.stringify(ROLES.map(([s, n, re, ex]) => [s, re.source, ex ? ex.source : null])));
