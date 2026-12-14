/**
 * A smoke test of a running copy of the app: every page answers, shows what the deck promises, and the read-only
 * endpoints behave. Writes nothing and sends nothing.
 *   npm run build && npx next start -p 3111      (in one terminal)
 *   BASE_URL=http://localhost:3111 npm run smoke   (in another)
 * Exit code 1 on the first failed expectation, with what was missing.
 */
const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const pages = [
  ["/", ["Plant overview", "Serendah plant", "scheduler view", "Synthetic demo data", "Available capacity", "Capacity shortfall", "RM435,616", "Needs attention", "Recent decisions"]],
  ["/about", ["Plant Load Radar", "Synthetic demo data", "+83%", "RM435,616", "The rule, on one example", "Group finance"]],
  ["/requests", ["Capacity requests", "Velquin Residences", "Decision needed"]],
  ["/scenarios", ["Dataset & what-if scenarios", "Not connected", "Run scenario"]],
  ["/settings", ["Settings", "Governance (proposed, illustrative)"]],
  ["/board", ["Week 43: 2,000 m³ capacity shortfall", "RM145,205 a day × 3 days of slip", "RM18,073", "covered by build-ahead", "What if Velquin Residences had 20 days of float?", "Decisions waiting", "Show 6 more weeks"]],
  ["/board?weeks=all", ["Show the first weeks only", "Reserved slots", "Seeded for the demo"]],
  ["/inbox", ["Order inbox", "22 messages"]],
  ["/inbox/try?sample=msg-01", ["Input required", "1,800 m³ available, 3,800 m³ already requested", "PO or call-off number", "Add to the board"]],
  ["/inbox/try?chat=sample", ["Read 4 messages from a WhatsApp chat export", "Hakim (Zelvina)", "quantity written in words"]],
  ["/inbox/try?csv=sample", ["Bravento", "Capacity validated"]],
  ["/decisions", ["Approve and send", "Refer to planning review", /21 Dec|Dec(?:ember)? 21/, "Recommended: prioritise Velquin Residences", "Reschedule to next available week", "Outgoing communications"]],
  ["/huddle", ["Weekly planning review", "Start the review", "Build-ahead plan to confirm", "Reserved slots"]],
  ["/ask?q=Can+we+take+800+m3+for+Johor+next+week%3F", ["Yes in Week 44 (4,100 m³ free). Week 43 would carry a 2,800 m³ shortfall.", "Draft reply for the customer"]],
  ["/calloffs", ["Confirm a call-off", "Reserved slots", "Seeded for the demo"]],
  ["/outbox", ["Outbox", "Nothing approved yet"]],
  ["/ledger", ["Decision log", "Seeded demo history"]],
  ["/finance", ["Finance: the decision ledger", "Credit to the plant", "Download as CSV"]],
  ["/value", ["What today's arrangement costs", "RM145,205 per day"]],
  ["/pilot", ["Pilot scorecard", "Measured in month 1", "The ringgit-at-stake rule", "access, not budget"]],
  ["/sources", ["Sources and assumptions", "Every data file the app can load", "References cited in the pitch"]],
  ["/addons", ["Demand early warning", "Customer reliability profile", "not a forecasting model"]],
  ["/levers", ["Saleable spare capacity", "Rescheduling incentive", "Margin after payment terms"]],
  ["/fill", ["Idle capacity cost: new line", "Supply Assurance", "Target customers for idle capacity", "Kota Tinggi", "of deposits in the bank"]],
  ["/group", ["Group capacity view", "Group projects", "Sister plant available capacity", "In programmes, not ordered"]],
  ["/tour", ["Guided demo", "Start the guided demo", "Order capture"]],
  ["/inbox/try", ["Or play a WhatsApp voice note", "Velquin site supervisor (invented)"]],
];

let failed = 0;
const fail = (msg) => {
  failed += 1;
  console.error(`FAIL ${msg}`);
};

for (const [path, needles] of pages) {
  const res = await fetch(base + path, { redirect: "manual" });
  if (res.status !== 200) {
    fail(`${path} answered ${res.status}`);
    continue;
  }
  const html = (await res.text()).replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  // A needle is text or a pattern: the model may write one date as "21 Dec" or "December 21".
  const missing = needles.filter((n) => (n instanceof RegExp ? !n.test(html) : !html.includes(n))).map(String);
  if (!html.includes("Synthetic demo data")) missing.push("the synthetic-data notice");
  if (missing.length) fail(`${path} is missing: ${missing.join(" | ")}`);
  else console.log(`ok   ${path}`);
}

const csv = await fetch(`${base}/finance/export`);
const csvText = await csv.text();
if (csv.status !== 200 || !csv.headers.get("content-type")?.startsWith("text/csv") || !csvText.startsWith("decided_on,week,served")) fail("/finance/export is not a CSV of decisions");
else console.log("ok   /finance/export");

const img = await fetch(`${base}/do-image/do-01`);
if (img.status !== 200 || img.headers.get("content-type") !== "image/png") fail("/do-image/do-01 is not a PNG");
else console.log("ok   /do-image/do-01");
if ((await fetch(`${base}/do-image/..%2F..%2Fsecret`)).status < 400) fail("/do-image accepted an id it should refuse");
else console.log("ok   /do-image refuses an unknown id");
const clip = await fetch(`${base}/voice-note/vn-01`);
if (clip.status !== 200 || clip.headers.get("content-type") !== "audio/mp4") fail("/voice-note/vn-01 is not audio");
else console.log("ok   /voice-note/vn-01");
if ((await fetch(`${base}/voice-note/..%2Fsecret`)).status < 400) fail("/voice-note accepted an id it should refuse");
else console.log("ok   /voice-note refuses an unknown id");
if ((await fetch(`${base}/receipt/no-such-decision`)).status !== 404) fail("/receipt served a decision that does not exist");
else console.log("ok   /receipt refuses an unknown decision");

const secrets = ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "sk-ant-", "sk-proj-"];
for (const [path] of pages) {
  const body = await (await fetch(base + path)).text();
  const leaked = secrets.filter((s) => body.includes(s));
  if (leaked.length) fail(`${path} contains ${leaked.join(", ")}`);
}
console.log("ok   no key-shaped text in any page");

if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("smoke: all checks passed");
