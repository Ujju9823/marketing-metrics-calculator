# Marketing Metrics Calculator

Compare acquisition costs, lead quality and profit across campaigns. Run the calculator offline, import the JavaScript module or pipe a CSV into Node. No account, network calls or third-party packages are required.

**[Download the offline calculator](https://raw.githubusercontent.com/Ujju9823/marketing-metrics-calculator/main/index.html)** · [Example data](example.csv) · [Report a calculation problem](https://github.com/Ujju9823/marketing-metrics-calculator/issues)

Save the linked HTML file as index.html and open it locally. Alternatively, download the repository ZIP, extract it and open index.html. The example figures are synthetic. Reloading clears edits. Download CSV exports the single campaign results. To compare multiple campaigns, paste the input format below and select **Compare campaigns**.

## Why compare qualified leads?

| Example | Spend | Leads | Qualified | Cost per lead | Cost per qualified lead |
| --- | ---: | ---: | ---: | ---: | ---: |
| Meta, broad | ₹1,000 | 50 | 5 | ₹20 | ₹200 |
| Search | ₹2,000 | 25 | 15 | ₹80 | ₹133.33 |
| Combined | ₹3,000 | 75 | 20 | ₹40 | ₹150 |

Search has the higher raw lead cost and the lower qualified lead cost. Combined cost uses total spend divided by total qualified leads. It does not average the two campaign rates.

## Input contract

```csv
campaign,spend,impressions,clicks,leads,qualified,conversions,revenue,cost
"Meta, broad",1000,10000,200,50,5,2,3000,1200
Search,2000,2000,100,25,15,5,8000,3500
```

- Use one unique campaign name per row, the same reporting dates, attribution rules and qualification criteria. Deduplicate sales and leads across platforms first. The tool cannot detect overlapping attribution.
- Map your export to the sample headers. No direct ad account sync. Use link clicks for Meta and ad clicks for Google Search. Conversions here means sales.
- Amounts are INR without grouping, currency symbols or taxes added automatically. Enter up to two decimals. Cost covers all non-ad costs once. Estimated profit equals revenue minus spend and cost.
- All counts are nonnegative integers. Leave qualified empty for unknown and enter 0 for reviewed with none qualifying. A missing count makes combined qualification metrics unknown. A zero denominator yields a dash in the UI and null in JSON.
- Use UTF-8 with comma separators and one record per line. Quote names containing commas and double embedded quotes. Multiline fields are unsupported. Keep personal and client data out of shared reports.

## Node and JavaScript

Use Node 22 from the repository root. Invalid input exits with code 1 and no partial JSON.

```sh
node cli.mjs example.csv > report.json
node cli.mjs - < example.csv
```

```js
import { readFileSync } from 'node:fs'
import { compareCSV, metrics } from './metrics.mjs'

const { campaigns, combined } = compareCSV(readFileSync('example.csv', 'utf8'))
console.log(combined.find(([label]) => label === 'ROAS')[1])
console.log(metrics({spend:1000, impressions:10000, clicks:200, leads:50,
  qualified:5, conversions:2, revenue:3000, cost:1200}))
```

Each campaign has a name and metrics. Each metric is a tuple of label, numeric value or null, unit and formula. Percentage values use percentage points. Treat campaign names as untrusted text when displaying results. The module processes input in memory and is intended for campaign summaries.

## Contributing

Edit formulas in metrics.mjs and the example in example.csv. Run the following before opening a pull request.

```sh
node build.mjs
node build.mjs --check
node --test test.mjs comparison.test.mjs
```

Commit the regenerated index.html alongside source changes. Check mobile layout, reset, CSV download and an invalid row in the browser. For bugs include synthetic input, expected output, actual output and browser or Node version. Keep API keys and real campaign exports private.

MIT license. See [LICENSE](LICENSE).
