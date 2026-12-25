
export function initDevtoolsGuard() {
    let detected = false;
    let wasOpen = false;
    let overlay = null;

    const threshold = 160;

    function showBlackScreen() {
        if (overlay) return;

        overlay = document.createElement("div");

        Object.assign(overlay.style, {
            position: "fixed",
            inset: "0",
            zIndex: "2147483647",
            background: "#000",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            font: "24px monospace",
            userSelect: "none"
        });

        overlay.textContent = "Why are you doing this?";

        document.documentElement.appendChild(overlay);
    }

    function detectDevtools() {
        const widthDiff =
            window.outerWidth - window.innerWidth > threshold;

        const heightDiff =
            window.outerHeight - window.innerHeight > threshold;

        return widthDiff || heightDiff;
    }

    function check() {
        const open = detectDevtools();

        if (open && !wasOpen) {
            wasOpen = true;
            detected = true;
            showBlackScreen();
        }

        if (!open && wasOpen && detected) {
            location.reload();
        }
    }

    const interval = setInterval(check, 500);

    window.addEventListener("resize", check);

    return function cleanup() {
        clearInterval(interval);
        window.removeEventListener("resize", check);
        overlay?.remove();
    };
}
