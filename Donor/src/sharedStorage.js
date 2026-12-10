// Shares data between the Patient, Doctor and Donor apps (no backend).
// Uses the Role app bridge to access common localStorage.

const BRIDGE_ORIGIN = import.meta.env.VITE_BRIDGE_ORIGIN || "http://localhost:5173";
const BRIDGE_URL = `${BRIDGE_ORIGIN}/bridge.html`;

const frame = document.createElement("iframe");
frame.src = BRIDGE_URL;
frame.style.display = "none";
document.body.appendChild(frame);

const handlers = {};
let frameLoaded = false;
const waiting = [];

frame.onload = () => {
  frameLoaded = true;
  waiting.forEach(send);
};

function send(message) {
  if (frameLoaded) frame.contentWindow.postMessage(message, BRIDGE_ORIGIN);
  else waiting.push(message);
}

window.addEventListener("message", (e) => {
  if (e.origin !== BRIDGE_ORIGIN) return;
  const handler = handlers[e.data.key];
  if (handler) handler(e.data.value);
});

// Keeps Redux slices in sync with shared localStorage.
export function syncWithStore(store, key, getData, setData) {
  let ready = false;
  let last = null;

  handlers[key] = (value) => {
    last = value;
    if (value) store.dispatch(setData(JSON.parse(value)));
    ready = true;
  };

  send({ type: "get", key });

  store.subscribe(() => {
    if (!ready) return;
    const json = JSON.stringify(getData(store.getState()));
    if (json === last) return;
    last = json;
    send({ type: "set", key, value: json });
  });

  setTimeout(() => {
    if (!ready) console.warn(`Shared storage not reachable at ${BRIDGE_ORIGIN}`);
  }, 3000);
}