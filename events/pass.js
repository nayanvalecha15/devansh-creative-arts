const query = new URLSearchParams(location.search);
const base = new URL(".", location.href).href;
api("pass/" + query.get("c")).then(async (p) => {
  p.qr = await QRCode.toDataURL(`${base}admin.html?checkin=${p.code}`, { width: 320, margin: 2 });
  showEvent(p);
  if (/bhajan/i.test(p.name)) brand();
  $("person").textContent = p.person;
  $("seats").textContent = p.seats > 1 ? `Admits ${p.seats} people` : "Admits 1 person";
  $("code").textContent = p.code;
  $("qr").src = p.qr;
  $("keep").href = "https://wa.me/?text=" + encodeURIComponent(
    `My entry pass for ${p.name}: ${base}pass.html?c=${p.code}`);
  $("pass").hidden = false;
  // On phones, share the QR picture itself; otherwise the WhatsApp link above is used.
  const bytes = Uint8Array.from(atob(p.qr.split(",")[1]), (c) => c.charCodeAt(0));
  const file = new File([bytes], "entry-pass.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    $("keep").textContent = "Share my QR on WhatsApp";
    $("keep").onclick = (ev) => {
      ev.preventDefault();
      navigator.share({ files: [file], text: `My entry pass for ${p.name}: ${base}pass.html?c=${p.code}` })
        .catch((err) => { if (err.name !== "AbortError") window.open($("keep").href, "_blank", "noopener"); });
    };
  }
  if (query.has("new")) {
    const sent = query.get("email") === "1";
    $("notice").textContent = sent
      ? "You are registered. A confirmation has been emailed to you."
      : "You are registered. The email could not be sent, so please save this pass.";
    $("notice").className = sent ? "notice" : "notice warn";
    $("notice").hidden = false;
  }
}).catch((err) => { $("name").textContent = err.message; });
