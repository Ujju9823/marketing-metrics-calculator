# Changes

## 1.0.0 · 2026-12-23

- Match ad summaries with anonymised lead snapshots through the browser, CLI or JavaScript API. Duplicate sales count once. Conflicts identify both source lines.
- Compare lead cost, qualification and revenue in the offline dashboard. Download aggregate reports without lead IDs.
- Use integer paise for profit to avoid tiny negative margins at break-even. Round report metrics consistently with the dashboard.
- Summary CSV and single-campaign calculations remain available. Report objects now include totals and per-campaign inputs. Direct JavaScript amounts must have at most two decimal places. The limit is 2,000 campaigns per report.
- Added reproducible sample inputs, an expected report, regression cases and a Hindi quick start.
