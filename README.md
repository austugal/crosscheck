![Crosscheck: compare two system exports and see what is missing, duplicated or different. For hotels, retail and travel. Runs in your browser and uploads nothing.](assets/crosscheck-banner.svg)

# Crosscheck

[![Reconciliation tests](https://github.com/austugal/crosscheck/actions/workflows/tests.yml/badge.svg?branch=main&event=push)](https://github.com/austugal/crosscheck/actions/workflows/tests.yml)
[![GitHub Pages deployment](https://github.com/austugal/crosscheck/actions/workflows/pages/pages-build-deployment/badge.svg)](https://github.com/austugal/crosscheck/actions)

Compare two exports from different systems and get a list of what is missing, duplicated or different.

Every operation that runs on more than one system ends the day with the same question: do the two systems agree? Crosscheck answers it without a spreadsheet full of lookups.

| Industry | Typical check |
| --- | --- |
| Hotels | PMS reservations against the channel manager, CRS or payment gateway |
| Retail | POS receipts against the ERP or finance ledger. Stock count against system stock |
| Travel | Bookings against a supplier or airline statement |

![Crosscheck showing a hotel comparison: seven bookings matched, three different and one that exists only in the channel manager](assets/screenshot.png)

## Use it

[Open the live demo](https://austugal.github.io/crosscheck/), or open `index.html` in a modern browser. There is nothing to install.

1. Click a sample, or load two CSV files.
2. Check the suggested mapping: the key column in each file and the column pairs to compare.
3. Click **Compare**, then download the exceptions as CSV.

Save a mapping as JSON and load it the next day to repeat the same check in two clicks.

## Hotel finance sample: refunds and adjustments

Choose **Hotel: refunds and adjustments** and click **Compare**. The synthetic PMS and finance-ledger files use different date and amount formats. Match on the **transaction ID** so separate refunds for the same booking would not be treated as duplicates.

| Expected exception | Transaction | What to check |
| --- | --- | --- |
| Partial refund differs | `RF-1002` | PMS shows −€35.00; finance shows −€30.00. Check the original refund. |
| Only in PMS | `RF-1003` | Confirm the posting reached the ledger or is still pending. |
| Duplicate in PMS | `RF-1004` | Confirm whether the export repeats a row or the posting itself is duplicated. |
| Only in finance ledger | `RV-1006` | Trace the reversal to its source. |

The full refund `RF-1001` and adjustment `AD-1005` match. The tool flags exceptions; it does not decide which entry is right or post a correction. For real data, compare exports for the same business dates and currency and use a shared transaction reference.

## From exception to owner

The exceptions CSV imports into [Austugal Control](https://github.com/austugal/austugal-control). Each difference, missing record or duplicate becomes a handover item with an owner, and stays in every shift handover until someone resolves it. Importing the same file twice creates nothing.

## What it handles

- Comma, semicolon, tab and pipe separators, quoted cells and a byte order mark.
- Amounts written as `1,520.00` or `1.520,00`, with currency symbols or brackets for negatives.
- Dates written as `2027-03-02`, `02/03/2027` or `2 Mar 2027`.
- Non-numeric placeholders such as `N/A` do not match zero. When neither numeric cell can be parsed, only identical trimmed text matches.
- A tolerance on number columns, so a one cent rounding difference does not raise an exception.
- Duplicate keys, reported with their row number.
- Column totals for each number pair on both sides.

## Limits

- Dates with slashes or dots are read day first. A US-style export needs converting first.
- One key column per file. Build a combined key in the export if you need two.
- It compares. It does not connect to any system and it does not decide which side is right.
- Files load into browser memory. Exports above about 100,000 rows will be slow.

## Data handling

Files stay in the browser tab. Nothing is uploaded and nothing is stored after you close the tab. Cell content is rendered as text, never as HTML. The sample files are synthetic and contain no real guests, customers or bookings.

## Test

Requires Node.js 20 or newer.

```sh
npm test
```

GitHub Actions runs the suite on pull requests and pushes to `main`. The tests cover CSV parsing, number and date reading, tolerance, the sample scenarios and the exceptions export.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The interface |
| `crosscheck.js` | Parsing, mapping suggestion and comparison. No dependencies. Also runs in Node |
| `samples.js` and `samples/` | Synthetic sample exports |
| `test/` | Automated tests |

## Licence

MIT. Independent personal project by Tiago Fitas. Not affiliated with any PMS, POS, ERP or booking system vendor.

### Exports with three decimal places

In **Check the mapping**, choose the decimal format separately for A and B. For example, a semicolon-delimited export with `12,345` can match an export with `12.345` when you select **Decimal comma** and **Decimal dot**, respectively. Set **Total decimals** to 3 for the amount pair. Changing this setting resets that pair's tolerance to zero; then enter a non-zero tolerance only if your reconciliation calls for it. Tolerance is expressed in the same units as the source amount, and the row comparison and exception CSV retain the numeric difference. Existing saved mappings default to Auto and two decimal places unless configured otherwise.
