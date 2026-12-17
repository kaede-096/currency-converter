# Currency Converter

Minimalist static currency converter built with vanilla HTML, CSS, and JavaScript using the Frankfurter exchange rate API (`https://api.frankfurter.app/latest`).

## Structure
- `index.html` — Layout, state notices, and reviewer controls
- `css/styles.css` — Minimalist styling and distinct state treatments
- `js/app.js` — Data fetching, conversion logic, and state transitions

## States
- **Loading:** Keeps the converter controls and readout visible while showing a loading notice and spinner.
- **Error:** Displays an alert notice stating **what failed** and **what to do**, with a **Retry** button.
- **Empty:** When a request succeeds without a rate for the selected pair (`XRP_DEMO`), displays a notice treating it as a missing rate in the data rather than a request error.

## Testing States Without Code Changes
Use **Reviewer State Controls** on the page:
- **Loading (2s):** Runs a request with a 2-second delay to show the loading state.
- **Error State:** Forces the next request to fail and shows the error notice with **Retry**.
- **Empty State:** Selects `XRP_DEMO` to show the missing-rate empty state.
- **Reset:** Restores `USD` to `PHP` (`100`) and reloads live rates.
