# Currency Converter (Live Rates)

A static currency converter built with vanilla HTML, CSS, and JavaScript using the public Frankfurter exchange rate API (`https://api.frankfurter.app/latest`).

## Project Structure
- `index.html` — Converter layout, state banners, and reviewer controls
- `css/styles.css` — Styling and distinct visual tokens for loading, error, and empty states
- `js/app.js` — API fetching, conversion logic, and state transitions

## States & Behavior
- **Loading state:** Keeps the converter inputs and readout visible while displaying a loading banner and spinner during API requests.
- **Error state:** Displays a distinct alert banner explaining **what failed** and **what to do**, with a **Retry** button.
- **Empty state:** When a request succeeds but no rate exists for the selected currency pair (such as `XRP_DEMO`), displays a distinct notice framing the missing rate as a data gap rather than a system error.

## Testing All Three States Without Code Changes
Use the **Reviewer State Controls** section on the page:
1. **Trigger Loading (2s):** Runs a live request with a 2-second delay so the loading state is clearly observable.
2. **Trigger Error State:** Forces the next fetch to fail, showing the error message and **Retry** action.
3. **Trigger Empty State (Unlisted Pair):** Selects `XRP_DEMO` (an unlisted pair) against a loaded rate table to demonstrate the empty-state data gap message.
4. **Reset to Live Rate:** Restores default `USD` to `PHP` (`100`) and fetches fresh rates.
