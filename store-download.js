(function () {
  const btn = document.getElementById("download-btn");
  const meta = document.getElementById("release-meta");
  const sha = document.getElementById("release-sha");
  const check = document.getElementById("release-check");
  const hint = document.getElementById("device-hint");
  const icon = document.getElementById("store-icon");

  function formatSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function showDeviceHint() {
    hint.hidden = /android/i.test(navigator.userAgent || "");
  }

  async function loadStoreRelease() {
    const res = await fetch("/catalog.json", { cache: "no-store", credentials: "omit" });
    if (!res.ok) throw new Error(`http_${res.status}`);
    const data = await res.json();
    const apps = Array.isArray(data && data.apps) ? data.apps : [];
    const store = apps.find((a) => a && a.appId === "store");
    const rel = store && store.platforms && store.platforms.android;
    if (!store || !rel) throw new Error("missing_store_release");
    return { store, rel };
  }

  function render({ store, rel }) {
    if (typeof store.icon === "string" && store.icon.startsWith("/assets/icons/")) {
      icon.src = store.icon;
    }
    if (typeof rel.downloadPath === "string" && rel.downloadPath.startsWith("https://")) {
      btn.href = rel.downloadPath;
    }
    const ver = rel.version ? `Version ${rel.version}` : "";
    meta.textContent = [ver, formatSize(rel.sizeBytes), "Android 8+"].filter(Boolean).join(" · ");
    if (typeof rel.sha256 === "string" && /^[0-9a-f]{64}$/i.test(rel.sha256)) {
      sha.textContent = rel.sha256.toLowerCase();
      check.hidden = false;
    }
  }

  async function init() {
    showDeviceHint();
    try {
      render(await loadStoreRelease());
    } catch (_) {
      meta.textContent = "Android 8+";
    }
  }

  init();
})();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
