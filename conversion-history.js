
(() => {

    const STORAGE_KEY =
        "currencyflow-conversion-history";

    const MAX_RECORDS = 10;

    let records = loadRecords();

    // Load saved records
    function loadRecords() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
                || "[]"
            );

            if (!Array.isArray(saved)) {
                return [];
            }

            return saved.filter(record =>
                record &&
                typeof record.id === "string" &&
                Number.isFinite(record.amount) &&
                record.amount >= 0 &&
                Number.isFinite(record.converted) &&
                Number.isFinite(record.rate) &&
                record.rate > 0 &&
                CURRENCY_LIST.some(
                    c => c.code === record.from
                ) &&
                CURRENCY_LIST.some(
                    c => c.code === record.to
                ) &&
                Number.isFinite(
                    Date.parse(record.timestamp)
                )
            ).slice(0, MAX_RECORDS);

        } catch {

            return [];

        }

    }

    // Save records to browser storage
    function storeRecords() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(records)
            );

            return true;

        } catch (error) {

            console.warn(
                "Unable to save history:",
                error
            );

            return false;

        }

    }

    // Create conversion history panel
    const panel =
        document.createElement("section");

    panel.className =
        "conversion-history-panel";

    panel.innerHTML = `
        <div class="conversion-history-header">

            <h2>Conversion History</h2>

            <button id="clearConversionHistory"
                    class="clear-history-btn">
                Clear All
            </button>

        </div>

        <div id="conversionHistoryList"></div>

        <p id="historySaveMessage"
           class="history-save-message"
           aria-live="polite">
        </p>

        <p class="history-info">
            Your last 10 saved conversions are stored
            locally in this browser. Saved results
            represent rates at the time of conversion.
        </p>
    `;

    const target =
        document.querySelector(".history-panel") ||
        document.querySelector(".market-panel") ||
        document.querySelector(".converter-card");

    target.insertAdjacentElement(
        "afterend",
        panel
    );

    const historyList =
        document.getElementById(
            "conversionHistoryList"
        );

    const message =
        document.getElementById(
            "historySaveMessage"
        );

    const clearButton =
        document.getElementById(
            "clearConversionHistory"
        );

    // Format saved amounts
    function formatSavedCurrency(value, code) {

        return new Intl.NumberFormat("en-IN", {

            style: "currency",
            currency: code

        }).format(value);

    }

    // Format saved date and time
    function formatSavedTime(timestamp) {

        return new Intl.DateTimeFormat("en-IN", {

            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short"

        }).format(new Date(timestamp)) + " IST";

    }

    // Create a text element safely
    function createElement(tag, className, text) {

        const element =
            document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;

    }

    // Render all saved conversions
    function renderHistory() {

        historyList.replaceChildren();

        clearButton.disabled =
            records.length === 0;

        if (records.length === 0) {

            const empty = createElement(
                "div",
                "empty-history"
            );

            empty.append(

                createElement("span", "", "🕒"),

                createElement(
                    "h3",
                    "",
                    "No conversion history"
                ),

                createElement(
                    "p",
                    "",
                    "Click Convert Currency to save a conversion."
                )

            );

            historyList.appendChild(empty);

            return;

        }

        records.forEach(record => {

            const row = createElement(
                "div",
                "conversion-record"
            );

            const icon = createElement(
                "div",
                "record-icon",
                "⇄"
            );

            const details = createElement(
                "div",
                "record-details"
            );

            details.append(

                createElement(
                    "h3",
                    "",
                    `${record.amount.toLocaleString("en-IN")} ${record.from}`
                ),

                createElement(
                    "p",
                    "",
                    `${record.from} → ${record.to}`
                ),

                createElement(
                    "p",
                    "",
                    formatSavedTime(record.timestamp)
                ),

                createElement(
                    "p",
                    "",
                    record.cached
                        ? "Saved using cached rates"
                        : record.stale
                            ? "Saved using stale rates"
                            : "Saved conversion"
                )

            );

            const output = createElement(
                "div",
                "record-result"
            );

            output.appendChild(

                createElement(
                    "h3",
                    "",
                    formatSavedCurrency(
                        record.converted,
                        record.to
                    )
                )

            );

            const actions = createElement(
                "div",
                "record-actions"
            );

            const reuseButton = createElement(
                "button",
                "reuse-btn",
                "Reuse"
            );

            reuseButton.addEventListener(
                "click",
                () => reuseConversion(record)
            );

            const deleteButton = createElement(
                "button",
                "delete-record-btn",
                "Delete"
            );

            deleteButton.addEventListener(
                "click",
                () => deleteRecord(record.id)
            );

            actions.append(
                reuseButton,
                deleteButton
            );

            row.append(
                icon,
                details,
                output,
                actions
            );

            historyList.appendChild(row);

        });

    }

    // Save a valid conversion
    function saveConversion() {

        const amount = Number(amountInput.value);

        const from = fromCurrency.value;
        const to = toCurrency.value;

        const rate = getExchangeRate(from, to);

        if (
            amountInput.value.trim() === "" ||
            !Number.isFinite(amount) ||
            amount < 0 ||
            rate === null ||
            !Number.isFinite(rate) ||
            rate <= 0
        ) {

            message.textContent =
                "Only valid conversions can be saved.";

            return;

        }

        const converted = amount * rate;

        if (!Number.isFinite(converted)) {
            return;
        }

        const record = {

            id: globalThis.crypto?.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`,

            amount: amount,

            from: from,

            to: to,

            converted: converted,

            rate: rate,

            cached: from !== to &&
                connectionFailed,

            stale: from !== to &&
                Boolean(
                    staleRates[from] ||
                    staleRates[to]
                ),

            timestamp: new Date().toISOString()

        };

        // Avoid identical consecutive records
        const previous = records[0];

        if (
            previous &&
            previous.amount === record.amount &&
            previous.from === record.from &&
            previous.to === record.to &&
            previous.rate === record.rate &&
            previous.cached === record.cached &&
            previous.stale === record.stale
        ) {

            message.textContent =
                "This conversion is already saved.";

            return;

        }

        records.unshift(record);

        records = records.slice(
            0,
            MAX_RECORDS
        );

        const saved = storeRecords();

        renderHistory();

        message.textContent = saved
            ? "✓ Conversion saved successfully."
            : "Saved for this session only. Browser storage unavailable.";

    }

    // Reuse a previous conversion
    function reuseConversion(record) {

        amountInput.value = record.amount;

        fromSearch.value = "";
        toSearch.value = "";

        populateDropdown(
            fromCurrency,
            "",
            record.from
        );

        populateDropdown(
            toCurrency,
            "",
            record.to
        );

        convertCurrency();

        // Update historical chart currency pair
        fromCurrency.dispatchEvent(
            new Event("change")
        );

        toCurrency.dispatchEvent(
            new Event("change")
        );

        document.querySelector(
            ".converter-card"
        ).scrollIntoView({

            behavior: "smooth",
            block: "center"

        });

        message.textContent =
            "Previous selection restored using the latest available rates.";

    }

    // Delete an individual record
    function deleteRecord(id) {

        records = records.filter(
            record => record.id !== id
        );

        const saved = storeRecords();

        renderHistory();

        message.textContent = saved
            ? "Conversion deleted."
            : "Removed for this session only.";

    }

    // Clear all conversion records
    clearButton.addEventListener("click", () => {

        if (records.length === 0) {
            return;
        }

        const confirmed = window.confirm(
            "Delete all saved conversion history?"
        );

        if (!confirmed) {
            return;
        }

        records = [];

        const saved = storeRecords();

        renderHistory();

        message.textContent = saved
            ? "All conversion history cleared."
            : "Cleared for this session only.";

    });

    // Save when Convert Currency is clicked
    document.getElementById("convertBtn")
        .addEventListener(
            "click",
            saveConversion
        );

    // Display previously saved conversions
    renderHistory();

})();
