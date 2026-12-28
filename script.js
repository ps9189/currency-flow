
const API_URL =
    "https://api.exchangerate.dev/v1/latest/USD";

const amountInput = document.getElementById("amount");
const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");

const fromSearch = document.getElementById("fromSearch");
const toSearch = document.getElementById("toSearch");

const result = document.getElementById("result");
const conversionText = document.getElementById("conversionText");
const exchangeRate = document.getElementById("exchangeRate");
const lastUpdated = document.getElementById("lastUpdated");
const apiStatus = document.getElementById("apiStatus");

const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const refreshBtn = document.getElementById("refreshBtn");

const currencies = Object.fromEntries(
    CURRENCY_LIST.map(currency => [
        currency.code,
        currency.name
    ])
);

let rates = {};
let rateTimes = {};
let staleRates = {};
let updatedAt = null;
let loading = false;
let connectionFailed = false;

let lastRequestTime = 0;

const MIN_REQUEST_GAP = 10000;

// Populate currency dropdowns
function populateDropdown(select, search = "", selected = "") {

    const query = search.trim().toLowerCase();

    const filtered = CURRENCY_LIST.filter(currency =>
        currency.code.toLowerCase().includes(query) ||
        currency.name.toLowerCase().includes(query)
    );

    select.innerHTML = "";

    if (selected && !filtered.some(c => c.code === selected)) {

        const current = CURRENCY_LIST.find(
            c => c.code === selected
        );

        if (current) {
            filtered.unshift(current);
        }

    }

    filtered.forEach(currency => {

        const option = document.createElement("option");

        option.value = currency.code;

        option.textContent =
            `${currency.flag} ${currency.code} - ${currency.name}`;

        select.appendChild(option);

    });

    if (selected) {
        select.value = selected;
    }

}

populateDropdown(fromCurrency, "", "USD");
populateDropdown(toCurrency, "", "INR");

// Search currencies
fromSearch.addEventListener("input", () => {

    populateDropdown(
        fromCurrency,
        fromSearch.value,
        fromCurrency.value
    );

});

toSearch.addEventListener("input", () => {

    populateDropdown(
        toCurrency,
        toSearch.value,
        toCurrency.value
    );

});

// Currency formatting
function formatCurrency(amount, currency) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currency
    }).format(amount);

}

// Date formatting
function formatDateTime(date) {

    return new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "medium"
    }).format(new Date(date)) + " IST";

}

// API status
function setStatus(message, color) {

    apiStatus.textContent = message;
    apiStatus.style.color = color;

}

// Fetch latest exchange rates
async function fetchExchangeRates() {

    if (loading) return;

    if (Date.now() - lastRequestTime < MIN_REQUEST_GAP) {
        return;
    }

    loading = true;

    lastRequestTime = Date.now();

    refreshBtn.disabled = true;

    MarketMonitor.onStart();

    setStatus("● Updating rates...", "#f59e0b");

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        15000
    );

    try {

        const symbols = CURRENCY_LIST
            .map(currency => currency.code)
            .filter(code => code !== "USD")
            .join(",");

        const response = await fetch(
            `${API_URL}?symbols=${symbols}`,
            {
                cache: "no-store",
                signal: controller.signal
            }
        );

        if (!response.ok) {

            const details = await response.text();

            throw new Error(
                `HTTP ${response.status}: ${details}`
            );

        }

        const data = await response.json();

        if (data.result !== "success" || !data.rates) {
            throw new Error("Invalid API response");
        }

        const newRates = { USD: 1 };

        CURRENCY_LIST.forEach(currency => {

            const value = data.rates[currency.code];

            if (
                typeof value === "number" &&
                Number.isFinite(value) &&
                value > 0
            ) {
                newRates[currency.code] = value;
            }

        });

        if (Object.keys(newRates).length < 2) {
            throw new Error("No usable exchange rates");
        }

        rates = newRates;
        rateTimes = data.effective_at || {};
        staleRates = data.stale || {};
        updatedAt = data.data_updated_at || null;

        connectionFailed = false;

        setStatus("● API connected", "#34d399");

        document.querySelector(".delay-notice").textContent =
            Number.isFinite(data.delayed_minutes)
            ? `Market data delay: ${data.delayed_minutes} minutes.`
            : "Exchange rates may be delayed.";

        MarketMonitor.onSuccess(data);

        convertCurrency();
        updatePopularRates();

        console.log("Exchange rates loaded:", data);

    } catch (error) {

        console.error("API Error:", error);

        connectionFailed = true;

        const hasCachedRates =
            Object.keys(rates).length > 0;

        MarketMonitor.onError(hasCachedRates);

        if (hasCachedRates) {

            setStatus("● Using cached rates", "#f59e0b");

            convertCurrency();
            updatePopularRates();

        } else {

            setStatus("● Connection failed", "#ef4444");

            result.textContent = "--";

            exchangeRate.textContent =
                "Unable to load rates. Please try Refresh.";

        }

    } finally {

        clearTimeout(timeout);

        loading = false;

        MarketMonitor.onFinish();

        // Prevent repeated manual API requests
        const cooldown = Math.max(
            0,
            MIN_REQUEST_GAP -
            (Date.now() - lastRequestTime)
        );

        setTimeout(() => {

            if (!loading) {
                refreshBtn.disabled = false;
            }

        }, cooldown);

    }

}

// Calculate cross-currency exchange rate
function getExchangeRate(from, to) {

    if (!from || !to) return null;

    if (from === to) return 1;

    if (!rates[from] || !rates[to]) {
        return null;
    }

    return rates[to] / rates[from];

}

// Display actual market data timestamp
function updateRateTimestamp(from, to) {

    if (from === to) {

        lastUpdated.textContent =
            "Same currency — no exchange rate required.";

        return;

    }

    const codes = [...new Set([from, to])]
        .filter(code => code !== "USD");

    const timestamps = codes.map(code =>
        Date.parse(rateTimes[code] || updatedAt || "")
    );

    if (
        timestamps.length &&
        timestamps.every(Number.isFinite)
    ) {

        lastUpdated.textContent =
            "Rate updated: " +
            formatDateTime(Math.min(...timestamps));

    } else {

        lastUpdated.textContent =
            "Rate update time unavailable";

    }

    if (codes.some(code => staleRates[code] === true)) {

        lastUpdated.textContent += " (stale data)";

    }

    if (connectionFailed) {

        lastUpdated.textContent += " (cached)";

    }

}

// Convert currency
function convertCurrency() {

    const amount = Number(amountInput.value);
    const from = fromCurrency.value;
    const to = toCurrency.value;

    if (
        amountInput.value.trim() === "" ||
        !Number.isFinite(amount) ||
        amount < 0
    ) {

        result.textContent = "--";

        conversionText.textContent = "Converted Amount";

        exchangeRate.textContent =
            "Enter a valid amount.";

        return;

    }

    const rate = getExchangeRate(from, to);

    if (rate === null) {

        result.textContent = "--";

        conversionText.textContent = "Converted Amount";

        exchangeRate.textContent =
            "Exchange rate unavailable.";

        lastUpdated.textContent = "Rate updated: --";

        return;

    }

    const convertedAmount = amount * rate;

    if (!Number.isFinite(convertedAmount)) {

        result.textContent = "--";

        exchangeRate.textContent =
            "Amount is too large.";

        return;

    }

    conversionText.textContent =
        `${amount.toLocaleString("en-IN")} ${currencies[from]} =`;

    result.textContent =
        formatCurrency(convertedAmount, to);

    exchangeRate.textContent =
        `1 ${from} = ${rate.toLocaleString("en-IN", {
            maximumSignificantDigits: 10
        })} ${to}`;

    updateRateTimestamp(from, to);

}

// Popular exchange rate cards
function updatePopularRates() {

    const popular = [
        ["USD", "usdRate"],
        ["EUR", "eurRate"],
        ["GBP", "gbpRate"],
        ["AED", "aedRate"]
    ];

    popular.forEach(([code, id]) => {

        const element = document.getElementById(id);

        const rate = getExchangeRate(code, "INR");

        element.textContent = rate === null
            ? "Unavailable"
            : formatCurrency(rate, "INR");

        const stale =
            staleRates[code] || staleRates.INR;

        if (rate !== null && (stale || connectionFailed)) {

            element.textContent += " *";

            element.title =
                "Rate includes stale or cached data";

        } else {

            element.title = "";

        }

    });

}

// Swap currencies
function swapCurrencies() {

    const oldFrom = fromCurrency.value;
    const oldTo = toCurrency.value;

    fromSearch.value = "";
    toSearch.value = "";

    populateDropdown(fromCurrency, "", oldTo);
    populateDropdown(toCurrency, "", oldFrom);

    convertCurrency();

}

// Event listeners
convertBtn.addEventListener("click", convertCurrency);

swapBtn.addEventListener("click", swapCurrencies);

refreshBtn.addEventListener("click", fetchExchangeRates);

amountInput.addEventListener("input", convertCurrency);

fromCurrency.addEventListener("change", () => {

    fromSearch.value = "";

    populateDropdown(
        fromCurrency, "", fromCurrency.value
    );

    convertCurrency();

});

toCurrency.addEventListener("change", () => {

    toSearch.value = "";

    populateDropdown(
        toCurrency, "", toCurrency.value
    );

    convertCurrency();

});

// Initialize market monitoring
MarketMonitor.initialize(fetchExchangeRates);

// Load exchange rates
fetchExchangeRates();
