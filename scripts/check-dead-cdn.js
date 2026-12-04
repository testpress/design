#!/usr/bin/env node
// Fails the build when a page loads scripts from a CDN path that is known to be gone.
// preline.co/pro/... (ApexCharts, lodash, hs-apexcharts-helpers) started returning 404,
// which left charts blank with no error on the page. Load chart libraries from our own
// node_modules instead (see .eleventy.js passthrough), e.g. ECharts:
//   <script src="{{ '/node_modules/echarts/dist/echarts.min.js' | url }}"></script>
const fs = require("fs");
const path = require("path");

const DEAD = [/https?:\/\/preline\.co\/pro\//];

// Pages that still use the dead path. Shrink this list as they are moved to ECharts;
// never add to it.
const KNOWN = new Set([
  "src/simba/class_session/detail/includes/apex_chart_script.html",
  "src/simba/dashboard/zonal_manager/product_detail.html/index.html",
  "src/tpstreams/assets/detail.html",
  "src/tpstreams/assets/includes/dropoff_point_chart.html",
  "src/flimix/monetization/subscription_plans/index.html",
  "src/testpress/ai_usage_dashboard/list/script.html",
  "src/testpress/post/quiz/analytics.html",
  "src/testpress/post/quiz/includes/statistics_script.html",
  "src/testpress/sales_analytics/sales_report_component.html",
]);

const root = path.join(__dirname, "..");
const bad = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|njk|md|js)$/.test(e.name)) {
      const rel = path.relative(root, p).split(path.sep).join("/");
      if (KNOWN.has(rel)) continue;
      const text = fs.readFileSync(p, "utf8");
      if (DEAD.some((re) => re.test(text))) bad.push(rel);
    }
  }
})(path.join(root, "src"));

if (bad.length) {
  console.error("These files load scripts from preline.co/pro/, which returns 404:");
  bad.forEach((f) => console.error("  " + f));
  console.error("Use a local copy from node_modules instead (ECharts for charts).");
  process.exit(1);
}
