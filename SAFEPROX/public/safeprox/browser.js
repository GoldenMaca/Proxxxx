const addressForm = document.getElementById("address-form");
const homeForm = document.getElementById("home-form");
const address = document.getElementById("address");
const homeAddress = document.getElementById("home-address");
const frame = document.getElementById("browser-frame");
const home = document.getElementById("home");
const message = document.getElementById("browser-message");
const status = document.getElementById("browser-status");
const tabTitle = document.getElementById("tab-title");
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
let transportReady;
let currentUrl = "";
let navigationId = 0;
let loadTimer;

function resolveAddress(input) {
  const value = input.trim();
  if (!value) return null;

  if (/^[a-z][a-z\d+.-]*:\/\//i.test(value)) {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
    throw new Error("Only HTTP and HTTPS addresses are supported.");
  }

  try {
    const url = new URL(`https://${value}`);
    if (url.hostname.includes(".") || url.hostname === "localhost") {
      return url.toString();
    }
  } catch {
    // Treat unrecognized input as a search query.
  }

  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

function prepareTransport() {
  if (!transportReady) {
    transportReady = (async () => {
      await registerSW();
      const currentTransport = await connection.getTransport();
      if (currentTransport !== "/epoxy/index.mjs") {
        const protocol = location.protocol === "https:" ? "wss" : "ws";
        await connection.setTransport("/epoxy/index.mjs", [
          { wisp: `${protocol}://${location.host}/wisp/` },
        ]);
      }
    })().catch((error) => {
      transportReady = undefined;
      throw error;
    });
  }
  return transportReady;
}

async function navigate(input) {
  let url;
  try {
    url = resolveAddress(input);
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    return;
  }
  if (!url) return;

  const thisNavigation = ++navigationId;
  clearTimeout(loadTimer);
  address.value = url;
  message.hidden = true;
  status.textContent = "Connecting...";

  try {
    await prepareTransport();
    if (thisNavigation !== navigationId) return;

    currentUrl = url;
    home.hidden = true;
    frame.hidden = false;
    frame.src = `${__uv$config.prefix}${__uv$config.encodeUrl(url)}`;
    tabTitle.textContent = new URL(url).hostname;
    document.title = `${new URL(url).hostname} - SAFEPROX`;
    status.textContent = "Loading page...";

    loadTimer = setTimeout(() => {
      if (thisNavigation !== navigationId) return;
      status.textContent = "Taking longer than usual";
      message.textContent =
        "The page is still loading. You can wait, scroll inside the page, or press Reload to retry.";
      message.hidden = false;
    }, 20000);
  } catch (error) {
    if (thisNavigation !== navigationId) return;
    message.textContent = `Unable to open this page: ${error.message}`;
    message.hidden = false;
    status.textContent = "Proxy unavailable";
  }
}

addressForm.addEventListener("submit", (event) => {
  event.preventDefault();
  navigate(address.value);
});

homeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  navigate(homeAddress.value);
});

document.querySelectorAll(".quick-link").forEach((link) => {
  link.addEventListener("click", () => navigate(link.dataset.url));
});

document.getElementById("back").addEventListener("click", () => {
  frame.contentWindow?.history.back();
});
document.getElementById("forward").addEventListener("click", () => {
  frame.contentWindow?.history.forward();
});
document.getElementById("reload").addEventListener("click", () => {
  if (frame.hidden) {
    location.reload();
  } else {
    clearTimeout(loadTimer);
    message.hidden = true;
    status.textContent = "Reloading...";
    frame.contentWindow?.location.reload();
  }
});
document.getElementById("new-tab").addEventListener("click", showHome);
document.getElementById("close-tab").addEventListener("click", showHome);
document.getElementById("menu").addEventListener("click", () => {
  message.textContent =
    "SAFEPROX runs locally. Some sites may not be compatible with the current proxy transport.";
  message.hidden = false;
});

frame.addEventListener("load", () => {
  if (frame.hidden || !currentUrl) return;
  clearTimeout(loadTimer);
  message.hidden = true;
  status.textContent = "Page loaded - scroll to load more";
  try {
    const path = frame.contentWindow.location.pathname;
    const encoded = path.startsWith(__uv$config.prefix)
      ? path.slice(__uv$config.prefix.length)
      : "";
    const decoded = encoded ? __uv$config.decodeUrl(encoded) : "";
    if (decoded.startsWith("http://") || decoded.startsWith("https://")) {
      currentUrl = decoded;
      address.value = decoded;
      tabTitle.textContent = new URL(decoded).hostname;
    }
  } catch {
    // Keep the address of the last submitted URL if a page blocks frame access.
  }
});

function showHome() {
  navigationId += 1;
  clearTimeout(loadTimer);
  frame.hidden = true;
  frame.removeAttribute("src");
  home.hidden = false;
  message.hidden = true;
  address.value = "";
  homeAddress.value = "";
  currentUrl = "";
  tabTitle.textContent = "New tab";
  document.title = "SAFEPROX";
  status.textContent = "Ready to explore";
}
