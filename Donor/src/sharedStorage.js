// Shares data between Patient, Doctor and Donor apps.
// Supports localhost and same-domain production deployment.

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
    send(waiting.shift());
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

// Keeps Redux slices in sync with shared localStorage.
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
      console.warn(`Shared storage not reachable at ${BRIDGE_ORIGIN}`);
    }
  }, 3000);
}