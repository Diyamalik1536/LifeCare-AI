const BRIDGE_ORIGIN = import.meta.env.PROD
  ? window.location.origin
  : "http://localhost:5173";

const BRIDGE_URL = `${BRIDGE_ORIGIN}/bridge.html`;

const frame = document.createElement("iframe");
frame.src = BRIDGE_URL;
frame.style.display = "none";

const handlers = {};
let frameLoaded = false;
const waiting = [];

frame.onload = () => {
  frameLoaded = true;

  while (waiting.length > 0) {
    sendNow(waiting.shift());
  }

  console.log("Shared bridge loaded:", BRIDGE_URL);
};

function sendNow(message) {
  frame.contentWindow.postMessage(message, BRIDGE_ORIGIN);
}

function send(message) {
  if (frameLoaded) {
    sendNow(message);
  } else {
    waiting.push(message);
  }
}

window.addEventListener("message", (event) => {
  if (
    event.origin !== BRIDGE_ORIGIN ||
    event.source !== frame.contentWindow
  ) return;

  const { key, value } = event.data || {};

  if (!key || !handlers[key]) return;

  let parsedValue = value;

  if (typeof value === "string") {
    try {
      parsedValue = JSON.parse(value);
    } catch {
      parsedValue = value;
    }
  }

  handlers[key](parsedValue);
});

document.body.appendChild(frame);

export function getSharedData(key, callback) {
  handlers[key] = callback;

  send({ type: "get", key });
}

export function setSharedData(key, data) {
  send({
    type: "set",
    key,
    value: JSON.stringify(data),
  });
}

export function syncWithStore(store, key, getData, setData) {
  let ready = false;
  let last = null;

  getSharedData(key, (value) => {
    last = JSON.stringify(value);

    if (value) {
      store.dispatch(setData(value));
    }

    ready = true;
  });

  store.subscribe(() => {
    if (!ready) return;

    const json = JSON.stringify(getData(store.getState()));

    if (json === last) return;

    last = json;

    setSharedData(key, JSON.parse(json));
  });
}