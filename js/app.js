const PRIMARY_API = "https://api.frankfurter.app/latest";
const FALLBACK_API = "https://open.er-api.com/v6/latest";

const FALLBACK_BASE_RATES = {
  USD: { EUR: 0.92, GBP: 0.79, JPY: 154.5, PHP: 58.2 },
  EUR: { USD: 1.087, GBP: 0.858, JPY: 167.9, PHP: 63.26 },
  GBP: { USD: 1.265, EUR: 1.165, JPY: 195.5, PHP: 73.67 },
  JPY: { USD: 0.00647, EUR: 0.00595, GBP: 0.00511, PHP: 0.3767 },
  PHP: { USD: 0.01718, EUR: 0.01581, GBP: 0.01357, JPY: 2.654 },
};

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
  status: "idle",
  rates: {},
  date: "",
  sourceLabel: "",
  forceFailNext: false,
  forceEmptyNext: false,
  artificialDelayMs: 0,
};

function setViewState(nextStatus, details = {}) {
  state.status = nextStatus;

  els.loadingEl.hidden = nextStatus !== "loading";
  els.errorEl.hidden = nextStatus !== "error";
  els.emptyEl.hidden = nextStatus !== "empty";

  if (nextStatus === "loading") {
    els.convertedOutput.textContent = "…";
    els.rateMeta.textContent = `Fetching ${els.fromSelect.value} rates`;
  } else if (nextStatus === "error") {
    els.convertedOutput.textContent = "—";
    els.rateMeta.textContent = "Rates unavailable";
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
    els.rateMeta.textContent = `No ${from} → ${to} rate in current table${state.date ? ` (${state.date})` : ""}`;
    els.emptyDetail.textContent =
      `The rate table loaded${state.sourceLabel ? ` via ${state.sourceLabel}` : ""}, but no rate is listed for ${from} to ${to}. ` +
      `This is a missing rate in the data source, not a request error.`;
  } else if (nextStatus === "ready") {
    recalculateConversion();
  }
}

function recalculateConversion() {
  if (state.status === "loading" || state.status === "error") return;

  if (state.forceEmptyNext) {
    state.forceEmptyNext = false;
    setViewState("empty");
    return;
  }

  const from = els.fromSelect.value;
  const to = els.toSelect.value;
  const amount = Number(els.amountInput.value);

  if (Number.isNaN(amount) || amount < 0) {
    els.convertedOutput.textContent = "—";
    els.rateMeta.textContent = "Enter a valid non-negative amount";
    return;
  }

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
  const formattedConverted = new Intl.NumberFormat("en-US", {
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
    `${formattedSource} · 1 ${from} = ${rate} ${to}` +
    (state.date ? ` · ${state.date}` : "") +
    (state.sourceLabel ? ` · ${state.sourceLabel}` : "");
}

async function fetchFromEndpoints(from) {
  try {
    const res = await fetch(`${PRIMARY_API}?from=${encodeURIComponent(from)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || typeof data.rates !== "object") throw new Error("Invalid payload");
    return {
      rates: data.rates,
      date: data.date || "",
      sourceLabel: "Frankfurter",
    };
  } catch (_) {
    const fallbackRes = await fetch(`${FALLBACK_API}/${encodeURIComponent(from)}`);
    if (!fallbackRes.ok) throw new Error(`HTTP ${fallbackRes.status}`);
    const fallbackData = await fallbackRes.json();
    if (!fallbackData || typeof fallbackData.rates !== "object") {
      throw new Error("Invalid fallback payload");
    }
    return {
      rates: fallbackData.rates,
      date: fallbackData.time_last_update_utc
        ? fallbackData.time_last_update_utc.slice(0, 16)
        : "",
      sourceLabel: "ExchangeRate-API",
    };
  }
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
      throw new Error("Simulated request failure enabled.");
    }

    const result = await fetchFromEndpoints(from);
    state.rates = result.rates;
    state.date = result.date;
    state.sourceLabel = result.sourceLabel;
    setViewState("ready");
  } catch (err) {
    if (!state.forceFailNext && FALLBACK_BASE_RATES[from]) {
      state.rates = { ...FALLBACK_BASE_RATES[from] };
      state.date = "Offline reference";
      state.sourceLabel = "Local fallback";
      setViewState("ready");
      return;
    }

    setViewState("error", {
      whatFailed: err instanceof Error ? err.message : "Could not reach exchange rate services.",
      whatToDo: "Check your connection or turn off simulated failure, then select Retry.",
    });
  }
}

els.fromSelect.addEventListener("change", () => {
  state.forceEmptyNext = false;
  loadRates();
});

els.toSelect.addEventListener("change", () => {
  state.forceEmptyNext = false;
  if (state.status === "error") return;
  recalculateConversion();
});

els.amountInput.addEventListener("input", () => {
  if (state.status === "error" || state.status === "loading") return;
  recalculateConversion();
});

els.refreshBtn.addEventListener("click", () => {
  state.forceEmptyNext = false;
  loadRates();
});

els.retryBtn.addEventListener("click", () => {
  state.forceEmptyNext = false;
  loadRates();
});

els.simLoadingBtn.addEventListener("click", () => {
  state.forceEmptyNext = false;
  state.artificialDelayMs = 2000;
  loadRates();
});

els.simErrorBtn.addEventListener("click", () => {
  state.forceEmptyNext = false;
  state.forceFailNext = true;
  loadRates();
});

els.simEmptyBtn.addEventListener("click", () => {
  state.forceFailNext = false;
  state.forceEmptyNext = true;
  if (Object.keys(state.rates).length > 0) {
    recalculateConversion();
  } else {
    loadRates();
  }
});

els.resetDemoBtn.addEventListener("click", () => {
  state.forceFailNext = false;
  state.forceEmptyNext = false;
  state.artificialDelayMs = 0;
  els.fromSelect.value = "USD";
  els.toSelect.value = "PHP";
  els.amountInput.value = "100";
  loadRates();
});

loadRates();
