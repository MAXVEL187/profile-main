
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

    // Block common inspection and saving shortcuts
    function blockShortcuts(e) {
        const key = e.key.toLowerCase();

        const blocked =
            // F12
            e.key === "F12" ||

            // Ctrl / Cmd shortcuts
            ((e.ctrlKey || e.metaKey) && [
                "s", // Save
                "u", // View source
                "p"  // Print
            ].includes(key)) ||

            // DevTools shortcuts
            (e.ctrlKey && e.shiftKey && [
                "i", // Inspect
                "j", // Console
                "c"  // Element picker
            ].includes(key));

        if (blocked) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
        }
    }

    // Disable context menu
    function blockContextMenu(e) {
        e.preventDefault();
    }

    // Disable copying and cutting
    function blockCopy(e) {
        e.preventDefault();
    }

    // Prevent dragging content
    function blockDrag(e) {
        e.preventDefault();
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

    // Register protections
    document.addEventListener("keydown", blockShortcuts, true);
    document.addEventListener("contextmenu", blockContextMenu);
    document.addEventListener("copy", blockCopy);
    document.addEventListener("cut", blockCopy);
    document.addEventListener("dragstart", blockDrag);

    const interval = setInterval(check, 500);

    window.addEventListener("resize", check);

    return function cleanup() {
        clearInterval(interval);

        document.removeEventListener("keydown", blockShortcuts, true);
        document.removeEventListener("contextmenu", blockContextMenu);
        document.removeEventListener("copy", blockCopy);
        document.removeEventListener("cut", blockCopy);
        document.removeEventListener("dragstart", blockDrag);

        window.removeEventListener("resize", check);

        overlay?.remove();
    };
}
