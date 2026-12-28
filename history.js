
(() => {

    const HISTORY_API =
        "https://api.exchangerate.dev/v1";

    const HISTORY_DAYS = 7;

    const historyCache = new Map();

    let historyChart = null;
    let historyLoading = false;
    let lastHistoryRequest = 0;

    const fromSelect =
        document.getElementById("fromCurrency");

    const toSelect =
        document.getElementById("toCurrency");

    // Create historical chart panel
    const panel = document.createElement("section");

    panel.className = "history-panel";

    panel.innerHTML = `
        <div class="history-header">
            <h2>Exchange Rate History</h2>
        </div>

        <p id="historyPair" class="history-pair">
            USD / INR - Last 7 days
        </p>

        <div class="history-stats">

            <div class="history-stat">
                <p>Highest Rate</p>
                <h3 id="historyHigh">--</h3>
            </div>

            <div class="history-stat">
                <p>Lowest Rate</p>
                <h3 id="historyLow">--</h3>
            </div>

            <div class="history-stat">
                <p>Change</p>
                <h3 id="historyChange">--</h3>
            </div>

        </div>

        <div class="history-chart">
            <canvas id="exchangeHistoryChart"></canvas>
        </div>

        <button id="loadHistoryBtn"
                class="history-btn">
            Load Historical Rates
        </button>

        <p id="historyMessage"
           class="history-message">
            Select currencies and load their
            historical exchange rates.
        </p>

        <p class="history-source">
            Rates by
            <a href="https://exchangerate.dev/"
               target="_blank"
               rel="noopener noreferrer">
                Exchangerate.dev
            </a>
        </p>
    `;

    const marketPanel =
        document.querySelector(".market-panel");

    const converterPanel =
        document.querySelector(".converter-card");

    (marketPanel || converterPanel)
        .insertAdjacentElement("afterend", panel);

    const historyButton =
        document.getElementById("loadHistoryBtn");

    const historyMessage =
        document.getElementById("historyMessage");

    // Generate previous seven completed UTC dates
    function getHistoryDates() {

        const dates = [];

        for (let i = HISTORY_DAYS; i >= 1; i--) {

            const date = new Date();

            date.setUTCDate(date.getUTCDate() - i);

            dates.push(
                date.toISOString().split("T")[0]
            );

        }

        return dates;

    }

    // Format date labels
    function formatHistoryDate(date) {

        return new Intl.DateTimeFormat("en-IN", {
            day: "numeric",
            month: "short",
            timeZone: "UTC"
        }).format(new Date(date));

    }

    // Format exchange rate
    function formatRate(value) {

        return value.toLocaleString("en-IN", {
            maximumSignificantDigits: 8
        });

    }

    // Small delay between historical API calls
    function wait(ms) {

        return new Promise(resolve =>
            setTimeout(resolve, ms)
        );

    }

    // Retrieve one historical rate
    async function fetchHistoricalRate(
        date, from, to
    ) {

        if (from === to) {
            return 1;
        }

        const key = `${date}-${from}-${to}`;

        if (historyCache.has(key)) {
            return historyCache.get(key);
        }

        const url =
            `${HISTORY_API}/${date}/${from}` +
            `?symbols=${to}`;

        const response = await fetch(url, {
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {

            const details = await response.text();

            throw new Error(
                `HTTP ${response.status}: ${details}`
            );

        }

        const data = await response.json();

        const rate = data.rates?.[to];

        if (
            data.result !== "success" ||
            typeof rate !== "number" ||
            !Number.isFinite(rate) ||
            rate <= 0
        ) {

            throw new Error(
                "Historical rate unavailable"
            );

        }

        historyCache.set(key, rate);

        return rate;

    }

    // Draw historical chart
    function drawHistoryChart(dates, values, from, to) {

        if (historyChart) {
            historyChart.destroy();
        }

        const canvas =
            document.getElementById(
                "exchangeHistoryChart"
            );

        const context = canvas.getContext("2d");

        const gradient =
            context.createLinearGradient(0, 0, 0, 280);

        gradient.addColorStop(
            0, "rgba(16, 185, 129, 0.30)"
        );

        gradient.addColorStop(
            1, "rgba(16, 185, 129, 0.01)"
        );

        historyChart = new Chart(context, {

            type: "line",

            data: {

                labels: dates.map(formatHistoryDate),

                datasets: [{

                    label: `${from} / ${to}`,

                    data: values,

                    borderColor: "#34d399",

                    backgroundColor: gradient,

                    borderWidth: 3,

                    pointRadius: 4,

                    pointHoverRadius: 7,

                    pointBackgroundColor: "#34d399",

                    tension: 0,

                    fill: true

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                interaction: {
                    mode: "index",
                    intersect: false
                },

                plugins: {

                    legend: {
                        display: false
                    },

                    tooltip: {

                        callbacks: {

                            label: item =>
                                `1 ${from} = ` +
                                `${formatRate(item.parsed.y)} ${to}`

                        }

                    }

                },

                scales: {

                    x: {

                        ticks: {
                            color: "#94a3b8"
                        },

                        grid: {
                            display: false
                        }

                    },

                    y: {

                        ticks: {
                            color: "#94a3b8"
                        },

                        grid: {
                            color: "rgba(148,163,184,0.12)"
                        }

                    }

                }

            }

        });

    }

    // Calculate historical statistics
    function updateHistoryStats(values, to) {

        const high = Math.max(...values);
        const low = Math.min(...values);

        const first = values[0];

        const last = values[values.length - 1];

        const change =
            ((last - first) / first) * 100;

        document.getElementById(
            "historyHigh"
        ).textContent = `${formatRate(high)} ${to}`;

        document.getElementById(
            "historyLow"
        ).textContent = `${formatRate(low)} ${to}`;

        const changeElement =
            document.getElementById("historyChange");

        changeElement.textContent =
            `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;

        changeElement.style.color =
            change >= 0 ? "#34d399" : "#ef4444";

    }

    // Clear chart and statistics
    function clearHistory() {

        if (historyChart) {

            historyChart.destroy();
            historyChart = null;

        }

        ["historyHigh", "historyLow", "historyChange"]
            .forEach(id => {

                const element =
                    document.getElementById(id);

                element.textContent = "--";
                element.style.color = "";

            });

    }

    // Load historical data
    async function loadHistory() {

        if (historyLoading) return;

        if (typeof Chart === "undefined") {

            historyMessage.textContent =
                "Chart.js could not load. Check your internet.";

            return;

        }

        if (Date.now() - lastHistoryRequest < 60000) {

            historyMessage.textContent =
                "Please wait one minute before loading again.";

            return;

        }

        historyLoading = true;

        lastHistoryRequest = Date.now();

        historyButton.disabled = true;

        historyButton.textContent =
            "Loading historical rates...";

        const from = fromSelect.value;
        const to = toSelect.value;

        const dates = getHistoryDates();

        const values = [];

        clearHistory();

        document.getElementById(
            "historyPair"
        ).textContent =
            `${from} / ${to} - Last 7 completed days`;

        try {

            for (let i = 0; i < dates.length; i++) {

                historyMessage.textContent =
                    `Loading day ${i + 1} of ${dates.length}...`;

                const rate = await fetchHistoricalRate(
                    dates[i], from, to
                );

                values.push(rate);

                if (i < dates.length - 1 && from !== to) {

                    await wait(2000);

                }

            }

            // Do not display outdated currency selections
            if (
                fromSelect.value !== from ||
                toSelect.value !== to
            ) {

                historyMessage.textContent =
                    "Currency changed. Load the new pair again.";

                return;

            }

            drawHistoryChart(dates, values, from, to);

            updateHistoryStats(values, to);

            historyMessage.textContent =
                "Historical rates loaded successfully. " +
                "Weekend and holiday values may repeat " +
                "the previous available rate.";

        } catch (error) {

            console.error("History API Error:", error);

            historyMessage.textContent =
                "Unable to load historical rates. " +
                "Check the API response or try again later.";

            if (error.message.includes("HTTP 429")) {

                historyMessage.textContent =
                    "API request limit reached. Try again later.";

            }

        } finally {

            historyLoading = false;

            historyButton.disabled = false;

            historyButton.textContent =
                "Load Historical Rates";

        }

    }

    // Update chart heading when currencies change
    function updateHistoryPair() {

        document.getElementById(
            "historyPair"
        ).textContent =
            `${fromSelect.value} / ${toSelect.value}` +
            " - Last 7 days";

        clearHistory();

        historyMessage.textContent =
            "Currency pair changed. Load historical rates.";

    }

    historyButton.addEventListener(
        "click", loadHistory
    );

    fromSelect.addEventListener(
        "change", updateHistoryPair
    );

    toSelect.addEventListener(
        "change", updateHistoryPair
    );

    document.getElementById("swapBtn")
        .addEventListener("click", updateHistoryPair);

    updateHistoryPair();

})();
