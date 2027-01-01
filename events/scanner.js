// Reads entry passes with this device's camera. Pictures stay on the device.
const video = $("camera");
const canvas = document.createElement("canvas");
const picture = canvas.getContext("2d", { willReadFrequently: true });
let stream = null;
let lastCode = "";
let lastSeen = 0;
let busy = false;

// A pass holds a check-in link; only its ID is used, and the link is never opened.
const passCode = (text) => (/(?:checkin=|^)([A-F0-9]{16})$/i.exec(text.trim()) || [])[1]?.toUpperCase();

function scanMessage(text, warn) {
  const box = $("scanResult");
  box.textContent = text;
  box.className = warn ? "notice warn" : "notice";
  box.hidden = false;
}

async function scanned(text) {
  const code = passCode(text);
  const now = Date.now();
  // Holding one pass in front of the camera should count once.
  const repeat = (code || text) === lastCode && now - lastSeen < 4000;
  lastCode = code || text;
  lastSeen = now;
  if (repeat) return;
  if (!code) return scanMessage("This QR code is not an entry pass.", true);
  busy = true;
  try {
    const r = await api("admin/checkin", { code });
    scanMessage(r.already
      ? `ALREADY CHECKED IN: ${r.name}, at ${new Date(r.checked_in_at).toLocaleString()}`
      : `WELCOME, ${r.name}. Checked in for ${r.event}.`, r.already);
    if (!r.already) navigator.vibrate?.(150);
    await load();
  } catch (err) {
    lastCode = "";
    if (err.status === 401) { stopScan(); signedOut(); }
    else scanMessage(err.message, true);
  }
  busy = false;
}

function frame() {
  if (!stream) return;
  if (!busy && video.readyState >= 2 && video.videoWidth) {
    const scale = Math.min(1, 720 / video.videoWidth);
    canvas.width = video.videoWidth * scale;
    canvas.height = video.videoHeight * scale;
    picture.drawImage(video, 0, 0, canvas.width, canvas.height);
    const found = jsQR(picture.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    if (found?.data) scanned(found.data);
  }
  setTimeout(frame, 150);
}

function stopScan() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.hidden = true;
  $("scan").textContent = "Scan QR pass";
}

$("scan").onclick = async () => {
  if (stream) return stopScan();
  $("scanResult").hidden = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
  } catch {
    return scanMessage("The camera could not start. Allow camera access for this site in your browser, then try again.", true);
  }
  video.srcObject = stream;
  video.hidden = false;
  $("scan").textContent = "Stop scanning";
  lastCode = "";
  await video.play();
  frame();
};
$("logout").addEventListener("click", stopScan);
