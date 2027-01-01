# URL Filter Contract

A small offline React + TypeScript QA lab for repeated URL filter keys. Use it when a UI action such as unchecking one category or resetting pagination must leave other filters intact.

## Why this matters

- [React Router #9759](https://github.com/remix-run/react-router/issues/9759) discusses object conversions that collapse multiple same-key values.
- [React Router #14077](https://github.com/remix-run/react-router/issues/14077) describes same-event URL updates overwriting one another in filtering flows.
- [Next.js #93104](https://github.com/vercel/next.js/issues/93104) reports a multi-value-to-single-value transition where the URL and server-rendered props diverged.
- [Next.js useSearchParams documentation](https://nextjs.org/docs/app/api-reference/functions/use-search-params) documents reading URL query values, including getAll.

These reports motivate the contract, not a claim that those current framework versions still have unresolved bugs. Router APIs and query-state libraries help update URLs; this separate, framework-neutral tool compares what an application actually produced against independently declared edits.

## Run

Requires Node.js 24+.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

For browser checks, install Python Playwright and its Chromium browser (`python -m pip install playwright && python -m playwright install chromium`). With the preview server running:

```sh
python tests/browser.py
# Optional TEST_URL=http://127.0.0.1:4173 and CHROMIUM_PATH=/path/to/chromium
```

## Usage

1. Enter an initial query and a series of intended operations (append, remove exactly one occurrence, replace all values, or delete the key).
2. Paste the actual query after the same operation(s) in your application.
3. Compare. Missing, unexpected, reordered and changed values are reported per key.
4. Use the safe and intentionally lossy object controls to check the test can detect duplicate loss. Download a JSON report for your bug report.

The sample begins with three tag entries (including a duplicate), a page, a sort, an encoded plus and an empty filter. Removing one tag and resetting the page must preserve the other tag values. Object conversion loses one remaining value.

## Contract limits

The comparator uses the browser's URLSearchParams rules and compares ordered decoded values **within each key**. It intentionally ignores ordering between different keys and equivalent percent encodings. An absent key differs from a key present with an empty string. Removing one duplicate is an explicit policy, not the meaning of every framework's delete API. There is no network, storage, external data, or backend. Input and exported report may include sensitive URL contents; use synthetic or redacted data. This is not a URL validator, navigation-race detector, server-parser test, router integration or security scanner. Test those separately in the real application.

Original educational MVP. AI-assisted implementation and testing. No dependency on framework-specific internals.

## Verification

Verified with Node.js 24.24.0, React 19.3.1, TypeScript 5.9.3, Vite 8.4.1, Playwright for Python 1.62.0, Chromium 158.0.8127.0. The unit suite passed 25/25. The built app passed 15/15 browser checks including a negative control, decoded plus, empty versus missing, exported JSON contents, keyboard navigation and 375 px mobile layout. TypeScript and Vite production build passed. No fresh install or dependency vulnerability audit could be performed in the disconnected environment; the exact direct dependency versions were tested using existing local packages.
