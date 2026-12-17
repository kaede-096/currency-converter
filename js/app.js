const API_BASE = "https://api.frankfurter.app/latest";

const els = {
  amountInput: document.getElementById("amount-input"),
  fromSelect: document.getElementById("from-select"),
  toSelect: document.getElementById("to-select"),
  convertedOutput: document.getElementById("converted-output"),
  rateMeta: document.getElementById("rate-meta"),
  refreshBtn: document.getElementById("refresh-btn"),
  retryBtn: document.getElementById("retry-btn"),

  loadingEl: document.getElementById("state-loading"),
  errorEl: document.getElementById("state-error"),
  errorWhatFailed: document.getElementById("error-what-failed"),
  errorWhatToDo: document.getElementById("error-what-to-do"),
  emptyEl: document.getElementById("state-empty"),
  emptyDetail: document.getElementById("empty-detail"),

  simLoadingBtn: document.getElementById("sim-loading-btn"),
  simErrorBtn: document.getElementById("sim-error-btn"),
  simEmptyBtn: document.getElementById("sim-empty-btn"),
  resetDemoBtn: document.getElementById("reset-demo-btn"),
};

let state = {
  status: "idle", // "loading" | "error" | "empty" | "ready"
  rates: {},
  date: "",
  forceFailNext: false,
  artificialDelayMs: 0,
};

function setViewState(nextStatus, details = {}) {
  state.status = nextStatus;

  els.loadingEl.hidden = nextStatus !== "loading";
  els.errorEl.hidden = nextStatus !== "error";
  els.emptyEl.hidden = nextStatus !== "empty";

  if (nextStatus === "loading") {
    els.convertedOutput.textContent = "…";
    els.rateMeta.textContent = `Fetching ${els.fromSelect.value} rates…`;
  } else if (nextStatus === "error") {
    els.convertedOutput.textContent = "—";
    els.rateMeta.textContent = "Conversion paused because rates could not be loaded.";
    if (details.whatFailed) {
      els.errorWhatFailed.textContent = `What failed: ${details.whatFailed}`;
    }
    if (details.whatToDo) {
      els.errorWhatToDo.textContent = `What to do: ${details.whatToDo}`;
    }
  } else if (nextStatus === "empty") {
    const from = els.fromSelect.value;
    const to = els.toSelect.value;
    els.convertedOutput.textContent = "No rate";
    els.rateMeta.textContent = `Rate table loaded${state.date ? ` (${state.date})` : ""}, but ${from} -> ${to} is missing.`;
    els.emptyDetail.textContent =
      `The request succeeded, but no rate is available for ${from} to ${to} in the current source data. ` +
      `This is a data gap for this currency pair rather than a system fault.`;
  } else if (nextStatus === "ready") {
    recalculateConversion();
  }
}

function recalculateConversion() {
  if (state.status === "loading" || state.status === "error") return;

  const from = els.fromSelect.value;
  const to = els.toSelect.value;
  const amount = Number(els.amountInput.value);

  if (Number.isNaN(amount) || amount < 0) {
    els.convertedOutput.textContent = "—";
    els.rateMeta.textContent = "Enter a valid non-negative amount.";
    return;
  }

  // Request succeeded, check if rate exists for selected pair
  let rate = null;
  if (from === to) {
    rate = 1;
  } else if (state.rates && typeof state.rates[to] === "number") {
    rate = state.rates[to];
  }

  if (rate === null) {
    setViewState("empty");
    return;
  }

  els.emptyEl.hidden = true;
  state.status = "ready";

  const converted = amount * rate;
  const formattedConverted =
    to === "XRP_DEMO"
      ? converted.toFixed(4)
      : new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: to,
          maximumFractionDigits: 4,
        }).format(converted);

  const formattedSource = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: from,
    maximumFractionDigits: 2,
  }).format(amount);

  els.convertedOutput.textContent = formattedConverted;
  els.rateMeta.textContent =
    `${formattedSource} at rate 1 ${from} = ${rate} ${to}` +
    (state.date ? ` • Rate date: ${state.date}` : "");
}

async function loadRates() {
  const from = els.fromSelect.value;
  setViewState("loading");

  try {
    if (state.artificialDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, state.artificialDelayMs));
      state.artificialDelayMs = 0;
    }

    if (state.forceFailNext) {
      state.forceFailNext = false;
      throw new Error("Simulated request failure enabled by user.");
    }

    const url = `${API_BASE}?from=${encodeURIComponent(from)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while requesting ${from} rates.`);
    }

    const data = await response.json();
    if (!data || typeof data.rates !== "object") {
      throw new Error("Unexpected response payload from exchange rate service.");
    }

    state.rates = data.rates;
    state.date = data.date || "";
    setViewState("ready");
  } catch (err) {
    setViewState("error", {
      whatFailed: err instanceof Error ? err.message : "Could not reach the exchange rate API.",
      whatToDo: "Verify your network connection or disable simulated failure, then click Retry.",
    });
  }
}

// Event listeners
els.fromSelect.addEventListener("change", () => {
  loadRates();
});

els.toSelect.addEventListener("change", () => {
  if (state.status === "error") return;
  recalculateConversion();
});

els.amountInput.addEventListener("input", () => {
  if (state.status === "error" || state.status === "loading") return;
  recalculateConversion();
});

els.refreshBtn.addEventListener("click", () => {
  loadRates();
});

els.retryBtn.addEventListener("click", () => {
  loadRates();
});

// Reviewer state triggers (no code edits required)
els.simLoadingBtn.addEventListener("click", () => {
  state.artificialDelayMs = 2000;
  loadRates();
});

els.simErrorBtn.addEventListener("click", () => {
  state.forceFailNext = true;
  loadRates();
});

els.simEmptyBtn.addEventListener("click", () => {
  state.forceFailNext = false;
  els.toSelect.value = "XRP_DEMO";
  if (Object.keys(state.rates).length > 0) {
    recalculateConversion();
  } else {
    loadRates();
  }
});

els.resetDemoBtn.addEventListener("click", () => {
  state.forceFailNext = false;
  state.artificialDelayMs = 0;
  els.fromSelect.value = "USD";
  els.toSelect.value = "PHP";
  els.amountInput.value = "100";
  loadRates();
});

// Initial load
loadRates();
