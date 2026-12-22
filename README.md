# Campaign Metrics

Compare qualified lead costs and sales across INR campaigns. Match ad spend to an anonymised CRM snapshot without sharing your files with an analytics service. Use the single-file dashboard offline or run the same calculations from JavaScript or the command line.

**[Open the live dashboard](https://campaign-metrics-in.strollingjaguar128.chatgpt.site)** · **[Download ZIP](https://github.com/Ujju9823/marketing-metrics-calculator/archive/refs/heads/main.zip)** · [हिंदी में शुरुआत](QUICKSTART.hi.md) · [Example output](examples/expected-report.csv) · [Feedback and bug reports](https://github.com/Ujju9823/marketing-metrics-calculator/issues/new/choose)

Try the live dashboard with the built-in example. For an offline copy, extract the ZIP and open **index.html** locally. No installation, account or API credentials required. Start with the synthetic data, select any campaign to inspect the 12 formulas, or choose **Calculator** to type a single campaign.

## Reproduce a double-counted sale

The [example CRM](examples/leads.csv) records the same ₹1,900 sale on lines 15 and 16. Adding every row would give ₹10,450 in revenue. The dashboard matches the [ad totals](examples/ads.csv) with 27 distinct leads, removes one repeated row and reports **₹8,550 revenue**.

| Synthetic campaign | Ad spend | Leads | Qualified | Cost per lead | Cost per qualified lead |
| --- | ---: | ---: | ---: | ---: | ---: |
| Meta prospecting | ₹600 | 10 | 2 | ₹60 | ₹300 |
| Search | ₹900 | 6 | 5 | ₹150 | ₹180 |
| Retargeting | ₹350 | 5 | 3 | ₹70 | ₹116.67 |
| Local discovery | ₹480 | 6 | 2 | ₹80 | ₹240 |
| **All campaigns** | **₹2,330** | **27** | **12** | **₹86.30** | **₹194.17** |

The cheapest lead comes from Meta prospecting. Retargeting has the lowest cost per qualified lead in this example. The combined rate divides total spend by total qualified leads.

Try **Import data → Ads + CRM → Fill with sample**. Change only the second L014 revenue to 2000 and run the comparison. The import stops and identifies both rows. Resolve the conflict at the source before reporting.

## Input formats

Use the same reporting window, attribution rules and qualification criteria throughout. Convert platform exports to these headers before importing. There is no live integration with an ad platform.

### Ads + CRM

Provide two UTF-8 CSVs or paste them in the import dialog. Download the example for either file to see its exact format.

**Ads** needs one row per unique campaign ID. Cost covers non-ad expenses once. Use link clicks for Meta and ad clicks for Google Search.

```csv
campaign_id,campaign,spend,impressions,clicks,cost
A01,Meta prospecting,600,8200,160,400
```

**CRM** needs one final snapshot per distinct lead. IDs must be pseudonyms, never names, email addresses, phone numbers or access tokens. Use the same lead token across campaigns to detect a conflict. IDs are case sensitive strings of 1–80 letters, digits, underscores or hyphens.

```csv
campaign_id,lead_id,status,revenue
A01,L001,won,1500
A01,L002,unqualified,0
```

| Status | Qualified | Sale | Revenue |
| --- | --- | --- | --- |
| pending | Unknown | No | 0 |
| unqualified | No | No | 0 |
| qualified | Yes | No | 0 |
| won | Yes | Yes | Total attributable revenue for that lead |

- Identical lead records count once after normalisation. A change in campaign, status or revenue for the same lead stops the import. An unmatched campaign ID also stops the import.
- Pending leads count toward total leads. Their campaign and overall qualification metrics stay unknown. A campaign with no CRM rows has zero leads. Check that the CRM export is complete.
- Each won lead counts as **one** sale. Aggregate multiple orders per lead before importing if that definition fits your reporting. The tool cannot identify the same person under different tokens. It does not infer attribution from an event history.

### Summary CSV

Already have aggregate data? Use [example.csv](example.csv) and choose **Summary CSV**. Supply one row per unique campaign name. Deduplicate leads and sales beforehand. Leave qualified blank for unknown or enter 0 for none.

```csv
campaign,spend,impressions,clicks,leads,qualified,conversions,revenue,cost
"Meta, broad",1000,10000,200,50,5,2,3000,1200
```

### Limits and privacy

- Use comma separators, a header row and one physical line per record. Quote campaign names containing commas and double embedded quotes. Column order may vary. Extra columns are rejected.
- Amounts are nonnegative INR with at most two decimal places, without currency symbols or grouping. Each amount and combined input must be at most ₹1 trillion. Counts must be nonnegative integers. Up to 2,000 campaigns. Use UTF-8 files of 5 MB or less.
- A dash in the interface, null in JSON or a blank metric in CSV means missing data or a zero denominator. Profit only includes the costs entered. Reports include campaign names and campaign IDs but omit lead IDs. Protect downloaded CSVs.
- Calculations run locally. The dashboard code has no analytics or remote dependencies. Opening GitHub links contacts GitHub. Use the offline file for confidential work. Do not post actual exports to issues.

## Node CLI and JavaScript API

Use Node 22 or newer from the repository root. No dependency installation is needed.

```sh
node cli.mjs --join examples/ads.csv examples/leads.csv --csv > report.csv
node cli.mjs --join examples/ads.csv examples/leads.csv > report.json
node cli.mjs example.csv
node cli.mjs - < example.csv
```

Use a single dash for one input stream. CSV output sends the audit counts to stderr. Invalid inputs return exit code 1 and no partial stdout. Redirect to a new filename so your shell cannot overwrite an existing report.

```js
import {readFileSync} from 'node:fs'
import {reconcileCSV, reportCSV, compareCSV, metrics} from './metrics.mjs'

const text = file => readFileSync(file, 'utf8')
const report = reconcileCSV(text('examples/ads.csv'), text('examples/leads.csv'))
console.log(report.audit) // { uniqueLeads: 27, duplicates: 1, pending: 0 }
console.log(reportCSV(report))
console.log(compareCSV(text('example.csv')).combined)
console.log(metrics({spend:600, impressions:8200, clicks:160, leads:10,
  qualified:2, conversions:1, revenue:1500, cost:400}))
```

A report has campaigns, totals and combined metrics. Each campaign has a name, inputs and metrics. Metric tuples contain label, numeric value or null, unit and formula. Percentages use percentage points. Treat campaign labels as untrusted text.

## Development

Edit the source in web/, metrics.mjs and examples/. Regenerate the standalone page with `npm run build`. Run `npm test` to check the bundle, CLI, formulas, duplicates, missing values and the expected CSV. Commit index.html with its sources.

For browser changes, check calculator reset, import modes, an invalid row and CSV export. Use [synthetic examples in issues](https://github.com/Ujju9823/marketing-metrics-calculator/issues/new/choose) and include the expected calculation and your browser or Node version. See [changes](CHANGELOG.md) and [MIT license](LICENSE).

## Publishing a version

The release workflow runs only when the RELEASE file changes on main. Use a new numeric major.minor.patch version matching package.json, update CHANGELOG.md and review the generated app before merging. A read-only job runs the tests first. The publishing job packages the tested commit as a single HTML file plus a ZIP with example inputs and documentation. It checks the published HTML against the source. Existing release tags are never replaced.
