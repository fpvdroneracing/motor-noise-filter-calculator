// Run after building: npm install && npm run build && node examples/run.mjs
import { erpmLine, noiseReport } from "../dist/index.js";

const r = noiseReport({ kv: 1950, cells: 6, loop: 3200 });
for (const line of [r.tableHead, ...r.table]) console.log(line.join(" | "));
console.log("");
for (const row of r.rows) console.log(`${row.label}: ${row.value}`);
console.log("");
for (const c of r.checks) console.log(`- ${c.text}`);
console.log(`\n${r.cliTitle}\n${r.cli}`);
console.log(`\n257985 eRPM with 14 poles: ${erpmLine(257985, 14).text}`);
console.log(`\n${r.estimate} ${r.disclaimer}`);
