async function registerSW() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("This browser does not support service workers.");
  }

  if (
    location.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(location.hostname)
  ) {
    throw new Error("A secure HTTPS connection is required to start the proxy.");
  }

  const registration = await navigator.serviceWorker.register("/uv/sw.js", {
    updateViaCache: "none",
  });
  if (registration.active) return;

  const worker = registration.installing ?? registration.waiting;
  if (!worker) {
    throw new Error("The proxy service worker did not start.");
  }

  await new Promise((resolve, reject) => {
    const onStateChange = () => {
      if (worker.state === "activated") {
        worker.removeEventListener("statechange", onStateChange);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", onStateChange);
        reject(new Error("The proxy service worker failed to activate."));
      }
    };

    worker.addEventListener("statechange", onStateChange);
    onStateChange();
  });
}
