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
let currentUrl = "";

function resolveAddress(input) {
  const value = input.trim();
  if (!value) return null;

  try {
    return new URL(value).toString();
  } catch {
    // Continue by treating the input as a hostname or a search query.
  }

  try {
    const url = new URL(`https://${value}`);
    if (url.hostname.includes(".")) return url.toString();
  } catch {
    // Search terms are expected to fail URL parsing.
  }

  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

async function navigate(input) {
  const url = resolveAddress(input);
  if (!url) return;

  address.value = url;
  message.hidden = true;
  status.textContent = "Starting proxy...";
  try {
    await registerSW();
    const transportUrl = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/wisp/`;
    if ((await connection.getTransport()) !== "/epoxy/index.mjs") {
      await connection.setTransport("/epoxy/index.mjs", [{ wisp: transportUrl }]);
    }

    currentUrl = url;
    address.value = url;
    home.hidden = true;
    frame.hidden = false;
    frame.src = `${__uv$config.prefix}${__uv$config.encodeUrl(url)}`;
    tabTitle.textContent = new URL(url).hostname;
    document.title = `${new URL(url).hostname} — Nimbus`;
    status.textContent = "Loading page...";
  } catch (error) {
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
    frame.contentWindow?.location.reload();
  }
});
document.getElementById("new-tab").addEventListener("click", showHome);
document.getElementById("close-tab").addEventListener("click", showHome);
document.getElementById("menu").addEventListener("click", () => {
  message.textContent = "Nimbus Browser runs locally in this Node.js Codespace.";
  message.hidden = false;
});

frame.addEventListener("load", () => {
  if (frame.hidden || !currentUrl) return;
  status.textContent = "Page loaded";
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
  frame.hidden = true;
  frame.removeAttribute("src");
  home.hidden = false;
  message.hidden = true;
  address.value = "";
  homeAddress.value = "";
  currentUrl = "";
  tabTitle.textContent = "New tab";
  document.title = "Nimbus Browser";
  status.textContent = "Ready to explore";
}
