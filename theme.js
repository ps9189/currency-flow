
(() => {

    const THEME_KEY = "currencyflow-theme";

    const themeToggle =
        document.getElementById("themeToggle");

    function getSavedTheme() {

        try {

            return localStorage.getItem(THEME_KEY)
                || "dark";

        } catch {

            return "dark";

        }

    }

    function applyTheme(theme) {

        const isLight = theme === "light";

        document.body.classList.toggle(
            "light-mode",
            isLight
        );

        themeToggle.textContent =
            isLight ? "🌙" : "☀️";

        themeToggle.title =
            isLight
                ? "Switch to dark mode"
                : "Switch to light mode";

        themeToggle.setAttribute(
            "aria-label",
            themeToggle.title
        );

        document.documentElement.style.colorScheme =
            isLight ? "light" : "dark";

        try {

            localStorage.setItem(
                THEME_KEY,
                isLight ? "light" : "dark"
            );

        } catch (error) {

            console.warn(
                "Unable to save theme preference:",
                error
            );

        }

    }

    themeToggle.addEventListener("click", () => {

        const isLight =
            document.body.classList.contains(
                "light-mode"
            );

        applyTheme(
            isLight ? "dark" : "light"
        );

    });

    // Restore saved theme when website opens
    applyTheme(getSavedTheme());

})();
    