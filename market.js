
const MarketMonitor = (() => {

    const INTERVAL = 60000;

    let nextRefresh = Date.now() + INTERVAL;
    let refreshFunction = null;
    let refreshing = false;
    let timer = null;

    function initialize(fetchFunction) {

        refreshFunction = fetchFunction;

        const panel = document.createElement("section");

        panel.className = "market-panel";

        panel.innerHTML = `
            <div class="market-header">
                <h2>Market Information</h2>
                <span id="marketStatus"
                      class="market-status">
                    Waiting for data
                </span>
            </div>

            <div class="market-grid">

                <div class="market-item">
                    <p>Market Data Delay</p>
                    <h3 id="marketDelay">--</h3>
                </div>

                <div class="market-item">
                    <p>Refresh Interval</p>
                    <h3>60 seconds</h3>
                </div>

            </div>

            <div class="countdown-header">
                <p>Next automatic refresh</p>
                <h3 id="countdown">01:00</h3>
            </div>

            <div class="progress-track">
                <div id="progressFill"
                     class="progress-fill">
                </div>
            </div>

            <div class="market-footer">

                <p id="lastRefreshTime">
                    Last successful refresh: --
                </p>

                <p id="marketWarning"
                   class="market-warning">
                </p>

                <p>
                    Rates are indicative and may be delayed.
                </p>

            </div>
        `;

        document.querySelector(".converter-card")
            .insertAdjacentElement("afterend", panel);

        timer = setInterval(updateCountdown, 1000);

        document.addEventListener(
            "visibilitychange",
            updateCountdown
        );

        updateCountdown();

    }

    function updateCountdown() {

        const countdown =
            document.getElementById("countdown");

        const progress =
            document.getElementById("progressFill");

        if (document.hidden) {
            countdown.textContent = "Paused";
            return;
        }

        if (refreshing) {
            countdown.textContent = "Updating...";
            progress.style.width = "0%";
            return;
        }

        const remaining = Math.max(
            0,
            nextRefresh - Date.now()
        );

        const seconds = Math.ceil(remaining / 1000);

        const minutes = Math.floor(seconds / 60);

        const secs = seconds % 60;

        countdown.textContent =
            `${String(minutes).padStart(2, "0")}:` +
            `${String(secs).padStart(2, "0")}`;

        progress.style.width =
            `${Math.min(100, remaining / INTERVAL * 100)}%`;

        if (remaining === 0 && refreshFunction) {
            refreshFunction();
        }

    }

    function onStart() {

        refreshing = true;
        updateCountdown();

    }

    function onFinish() {

        refreshing = false;

        nextRefresh = Date.now() + INTERVAL;

        updateCountdown();

    }

    function onSuccess(data) {

        const status =
            document.getElementById("marketStatus");

        const delay =
            document.getElementById("marketDelay");

        const lastRefresh =
            document.getElementById("lastRefreshTime");

        const warning =
            document.getElementById("marketWarning");

        if (data.market_session === "open") {

            status.textContent = "● Market open";
            status.style.color = "#34d399";

        } else if (data.market_session === "closed") {

            status.textContent = "● Market closed";
            status.style.color = "#f59e0b";

        } else {

            status.textContent = "● Status unavailable";
            status.style.color = "var(--muted)";

        }

        delay.textContent =
            Number.isFinite(data.delayed_minutes)
            ? `${data.delayed_minutes} minutes`
            : "Unknown";

        const time = new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "medium"
        }).format(new Date());

        lastRefresh.textContent =
            `Last successful refresh: ${time} IST`;

        const stale = Object.values(
            data.stale || {}
        ).some(value => value === true);

        if (stale) {

            warning.textContent =
                "Some currency rates contain stale data.";

        } else if (data.market_session === "closed") {

            warning.textContent =
                "Market closed. Latest available rates shown.";

        } else {

            warning.textContent = "";

        }

    }

    function onError(hasCachedRates) {

        const status =
            document.getElementById("marketStatus");

        const warning =
            document.getElementById("marketWarning");

        status.textContent = "● Connection interrupted";
        status.style.color = "#f59e0b";

        warning.textContent = hasCachedRates
            ? "Using previously downloaded exchange rates."
            : "Unable to retrieve exchange rates. Retrying soon.";

    }

    return {
        initialize,
        onStart,
        onFinish,
        onSuccess,
        onError
    };

})();
