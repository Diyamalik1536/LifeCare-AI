// Shares data between Patient, Doctor and Donor apps.
// Supports both localhost and same-domain production deployment.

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
    const message = waiting.shift();
    send(message);
  }

  console.log("Shared bridge loaded:", BRIDGE_URL);
};

function send(message) {
  if (frameLoaded) {
    frame.contentWindow.postMessage(message, BRIDGE_ORIGIN);
  } else {
    waiting.push(message);
  }
}

window.addEventListener("message", (e) => {
  if (
    e.origin !== BRIDGE_ORIGIN ||
    e.source !== frame.contentWindow
  ) return;

  const handler = handlers[e.data?.key];

  if (handler) handler(e.data.value);
});

document.body.appendChild(frame);

// Keeps Redux data synchronized with shared localStorage.
export function syncWithStore(store, key, getData, setData) {
  let ready = false;
  let last = null;

  handlers[key] = (value) => {
    last = value;

    if (value) {
      store.dispatch(setData(JSON.parse(value)));
    }

    ready = true;
  };

  send({ type: "get", key });

  store.subscribe(() => {
    if (!ready) return;

    const json = JSON.stringify(getData(store.getState()));

    if (json === last) return;

    last = json;

    send({
      type: "set",
      key,
      value: json
    });
  });

  setTimeout(() => {
    if (!ready) {
      console.warn(
        "Shared storage not reachable:",
        BRIDGE_URL
      );
    }
  }, 3000);
}

export function setSharedData(key, data) {
  const value = JSON.stringify(data);

  send({
    type: "set",
    key,
    value
  });
}

export function getSharedData(key, callback) {
  handlers[key] = callback;

  send({
    type: "get",
    key
  });
}