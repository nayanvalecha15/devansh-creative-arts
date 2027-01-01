// Reads entry passes with this device's camera. Pictures stay on the device.
const video = $("camera");
const canvas = document.createElement("canvas");
const picture = canvas.getContext("2d", { willReadFrequently: true });
let stream = null;
let lastCode = "";
let lastSeen = 0;
let busy = false;
let sound = null;
// Phones with a built-in QR reader use it; it is faster and copes with glare better.
const reader = "BarcodeDetector" in window ? new BarcodeDetector({ formats: ["qr_code"] }) : null;

// A pass holds a check-in link; only its ID is used, and the link is never opened.
const passCode = (text) => (/(?:checkin=|[?&]c=|^)([A-F0-9]{16})$/i.exec(text.trim()) || [])[1]?.toUpperCase();

function show(kind, title, detail = "") {
  const box = $("scanResult");
  const strong = document.createElement("strong");
  const span = document.createElement("span");
  strong.textContent = title;
  span.textContent = detail;
  box.replaceChildren(strong, span);
  box.className = "result " + kind;
  box.hidden = false;
}

// One high beep for welcome, a low one for anything that needs a second look.
function beep(good) {
  navigator.vibrate?.(good ? 150 : [120, 80, 120]);
  if (!sound) return;
  const tone = sound.createOscillator();
  tone.frequency.value = good ? 880 : 220;
  tone.connect(sound.destination);
  tone.start();
  tone.stop(sound.currentTime + (good ? 0.15 : 0.45));
}

async function scanned(text) {
  const code = passCode(text);
  const now = Date.now();
  // Holding one pass in front of the camera should count once.
  const repeat = (code || text) === lastCode && now - lastSeen < 4000;
  lastCode = code || text;
  lastSeen = now;
  if (repeat) return;
  if (!code) { beep(false); return show("bad", "Not an entry pass"); }
  busy = true;
  show("warn", "Checking\u2026");
  try {
    const r = await api("admin/checkin", { code });
    beep(!r.already);
    if (r.already) show("warn", "Already checked in", `${r.name} (seats: ${r.seats}), at ${new Date(r.checked_in_at).toLocaleTimeString()}`);
    else show("", `Welcome \u00b7 Admit ${r.seats}`, `${r.name} \u00b7 ${r.event}`);
    load(); // refresh the counts without holding up the next guest
  } catch (err) {
    lastCode = "";
    if (err.status === 401) { stopScan(); signedOut(); }
    else { beep(false); show("bad", "Not checked in", err.message); }
  }
  busy = false;
}

async function read(source, width, height) {
  if (reader) {
    try {
      const [hit] = await reader.detect(source);
      if (hit) return hit.rawValue;
    } catch { /* fall back to the reader below */ }
  }
  const scale = Math.min(1, 1000 / Math.max(width, height));
  canvas.width = width * scale;
  canvas.height = height * scale;
  picture.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(picture.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
}

async function frame() {
  if (!stream) return;
  if (!busy && video.readyState >= 2 && video.videoWidth) {
    const text = await read(video, video.videoWidth, video.videoHeight);
    if (text && stream) scanned(text);
  }
  setTimeout(frame, 120);
}

function stopScan() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("viewfinder").hidden = true;
  $("scan").textContent = "Scan QR pass";
}

const wake = () => { sound ||= window.AudioContext ? new AudioContext() : null; };

$("scan").onclick = async () => {
  if (stream) return stopScan();
  wake();
  $("scanResult").hidden = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false,
    });
  } catch {
    return show("bad", "Camera blocked", "Open this page in Chrome or Safari and allow the camera, or use Scan from a photo.");
  }
  video.srcObject = stream;
  $("viewfinder").hidden = false;
  $("scan").textContent = "Stop scanning";
  lastCode = "";
  await video.play();
  frame();
};

$("photo").onchange = async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = "";
  if (!file) return;
  wake();
  try {
    const image = await createImageBitmap(file);
    const text = await read(image, image.width, image.height);
    lastCode = "";
    if (text) await scanned(text);
    else show("bad", "No QR found", "Take the photo closer, with the whole code in view.");
  } catch { show("bad", "Photo not readable", "Try another picture."); }
};
$("logout").addEventListener("click", stopScan);
