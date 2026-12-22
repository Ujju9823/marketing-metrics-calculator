# marketing-metrics-calculator
A simple browser-based calculator for common performance marketing metrics.

## Use locally

Open index.html directly in a modern browser. No account, API, build step or tracking is required. Replace the example with INR amounts and counts from one campaign and reporting period. For Meta use link clicks, for Google Search use ad clicks. Keep the same attribution window across revenue and sales. These are manually entered figures, with no automatic platform sync.

## Check your results

With ₹10,000 spend and 100 leads, CPL is ₹100. If 40 qualify, each qualified lead costs ₹250. Leave qualification blank if you have not reviewed the leads. Enter zero if you reviewed them and none qualify. Blank ratios export as empty cells. A zero denominator displays a dash.

ROAS divides revenue by spend. The example returns 4× but estimated profit is ₹8,000 after subtracting spend and ₹22,000 in other costs from ₹40,000 revenue. Include fulfilment and other applicable costs once. Each card shows its formula.

Download CSV exports the twelve metrics, values and units. Reloading resets the example. Keep downloaded data private.

## Development

Run `node --test test.mjs` with Node 20 or newer from the project directory. The tests exercise the formulas embedded in the page. Before proposing changes, check the example, cleared optional input, invalid counts and CSV in a browser. Report bugs with synthetic numbers, expected output and browser version. Never post client data.

MIT license. See LICENSE.
