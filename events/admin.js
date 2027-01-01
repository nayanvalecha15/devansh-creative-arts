const editor = $("editor");
const field = (form, n) => form.elements.namedItem(n);
let editing = null;
let shown = null;
let registrations = [];

// Builds elements with textContent, so registrant input is never treated as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function signedOut() {
  $("app").hidden = true;
  $("login").hidden = false;
}

const guard = (fn) => async (...args) => {
  try { await fn(...args); }
  catch (err) {
    if (err.status === 401) return signedOut();
    notice(err.message, true);
  }
};

function notice(text, warn) {
  const box = $("checkinResult");
  box.textContent = text;
  box.className = warn ? "notice warn" : "notice";
  box.hidden = false;
}

const load = guard(async () => {
  const { events } = await api("admin/events");
  $("login").hidden = true;
  $("app").hidden = false;
  $("events").replaceChildren(...(events.length ? events.map(card) : [el("p", { className: "muted", textContent: "No events yet. Choose New event to create one." })]));
});

function card(e) {
  const link = `${new URL(".", location.href).href}?e=${e.slug}`;
  const copy = el("button", { textContent: "Copy link" });
  copy.onclick = async () => {
    await navigator.clipboard.writeText(link);
    copy.textContent = "Copied";
  };
  const share = el("a", {
    className: "button plain", target: "_blank", rel: "noopener", textContent: "Share on WhatsApp",
    href: "https://wa.me/?text=" + encodeURIComponent(`Register for ${e.name}: ${link}`),
  });
  return el("section", { className: "card" },
    el("span", { className: e.open ? "badge" : "badge off", textContent: e.open ? "Open" : "Closed" }),
    el("h3", { textContent: e.name }),
    el("p", { className: "muted", textContent: [e.starts, e.venue].filter(Boolean).join(" · ") }),
    el("p", { className: "number", textContent: e.registered }),
    el("p", { className: "muted", textContent: `seats booked${e.capacity ? " of " + e.capacity : ""} · ${e.attended} attended` }),
    el("p", { className: "link" }, el("a", { href: link, target: "_blank", textContent: link })),
    el("div", { className: "row" }, copy, share,
      el("button", { className: "plain", textContent: "Guests", onclick: () => showPeople(e) }),
      el("button", { className: "plain", textContent: "Edit", onclick: () => openEditor(e) }),
      el("button", { className: "danger", textContent: "Delete", onclick: () => removeEvent(e) })),
  );
}

function openEditor(e) {
  editing = e?.id ?? null;
  editor.reset();
  if (e) {
    for (const k of ["name", "starts", "venue", "organiser", "description", "capacity"]) field(editor, k).value = e[k] ?? "";
    field(editor, "open").checked = e.open;
  }
  $("editorTitle").textContent = e ? "Edit event" : "New event";
  $("editorError").textContent = "";
  editor.hidden = false;
  editor.scrollIntoView();
}

const showPeople = guard(async (e) => {
  shown = e;
  ({ registrations } = await api(`admin/events/${e.id}/registrations`));
  $("peopleTitle").textContent = "Guests: " + e.name;
  $("people").hidden = false;
  drawPeople();
  $("people").scrollIntoView();
});

function drawPeople() {
  const q = $("search").value.trim().toLowerCase();
  const list = registrations.filter((r) => `${r.name} ${r.mobile} ${r.email} ${r.code}`.toLowerCase().includes(q));
  $("rows").replaceChildren(...list.map((r) => {
    const attended = r.checked_in_at
      ? new Date(r.checked_in_at).toLocaleString()
      : el("button", { className: "plain", textContent: "Check in", onclick: () => checkIn(r.code) });
    // Opens your own WhatsApp with the message filled in; you press send.
    const message = `Hello ${r.name}, your registration for ${shown.name} is confirmed. ` +
      `Registration ID: ${r.code}. Your entry pass: ${new URL(".", location.href).href}pass.html?c=${r.code}`;
    const whatsapp = r.whatsapp_status === "Accepted" ? r.whatsapp_status : el("a", {
      className: "button plain", target: "_blank", rel: "noopener", textContent: "Send",
      href: `https://wa.me/${r.mobile_key}?text=${encodeURIComponent(message)}`,
    });
    const remove = el("button", { className: "danger", textContent: "Delete", onclick: () => removeGuest(r) });
    const labels = ["Name", "Mobile", "Email", "Seats", "ID", "Email sent", "WhatsApp", "Attended", ""];
    return el("tr", {}, ...[r.name, r.mobile, r.email, r.seats || 1, r.code, r.email_status, whatsapp, attended, remove]
      .map((v, i) => {
        const cell = el("td", {}, v);
        cell.dataset.label = labels[i];
        return cell;
      }));
  }));
}

const checkIn = guard(async (code) => {
  const r = await api("admin/checkin", { code });
  notice(r.already
    ? `Already checked in: ${r.name} (${r.event}) at ${new Date(r.checked_in_at).toLocaleString()}`
    : `Welcome, ${r.name}. Admit ${r.seats}. Checked in for ${r.event}.`, r.already);
  window.scrollTo(0, 0);
  await load();
  if (shown) await showPeople(shown);
});

const removeGuest = guard(async (r) => {
  if (!confirm(`Delete ${r.name}'s registration? This cannot be undone.`)) return;
  await api("admin/registrations/" + r.code, {}, "DELETE");
  await load();
  await showPeople(shown);
});

const removeEvent = guard(async (e) => {
  if (!confirm(`Delete "${e.name}" and all its registrations (${e.registered} seats)? This cannot be undone. Download the CSV first if you need it.`)) return;
  await api("admin/events/" + e.id, {}, "DELETE");
  if (shown?.id === e.id) { shown = null; $("people").hidden = true; }
  await load();
});

// A scanned pass opens this page with ?checkin=ID.
async function start() {
  await load();
  const code = new URLSearchParams(location.search).get("checkin");
  if (code && !$("app").hidden) {
    history.replaceState(null, "", location.pathname);
    await checkIn(code);
  }
}

$("login").onsubmit = async (ev) => {
  ev.preventDefault();
  $("loginError").textContent = "";
  try {
    await api("admin/login", { password: field($("login"), "password").value });
    $("login").reset();
    await start();
  } catch (err) { $("loginError").textContent = err.message; }
};
$("logout").onclick = async () => { await api("admin/logout", {}); location.reload(); };
$("new").onclick = () => openEditor(null);
$("cancel").onclick = () => { editor.hidden = true; };
$("search").oninput = drawPeople;
$("checkin").onsubmit = async (ev) => {
  ev.preventDefault();
  await checkIn(field($("checkin"), "code").value);
  $("checkin").reset();
};
editor.onsubmit = async (ev) => {
  ev.preventDefault();
  const body = { open: field(editor, "open").checked };
  for (const k of ["name", "starts", "venue", "organiser", "description", "capacity"]) body[k] = field(editor, k).value;
  try {
    await api(editing ? "admin/events/" + editing : "admin/events", body, editing ? "PUT" : "POST");
    editor.hidden = true;
    await load();
  } catch (err) {
    if (err.status === 401) return signedOut();
    $("editorError").textContent = err.message;
  }
};

start();

// The guest list is turned into a spreadsheet file here, in the browser.
$("export").onclick = (ev) => {
  ev.preventDefault();
  const columns = ["code", "name", "mobile", "email", "seats", "created_at", "checked_in_at", "email_status"];
  const cell = (v) => {
    const s = String(v ?? "");
    return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  };
  const csv = [columns, ...registrations.map((r) => columns.map((c) => (c === "seats" ? r.seats || 1 : r[c])))].map((row) => row.map(cell).join(",")).join("\r\n");
  const a = el("a", { href: URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv" })), download: "registrations.csv" });
  a.click();
  URL.revokeObjectURL(a.href);
};
