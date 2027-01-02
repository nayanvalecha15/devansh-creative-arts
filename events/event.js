const slug = new URLSearchParams(location.search).get("e") || document.body.dataset.event;
const form = $("form");
const field = (n) => form.elements.namedItem(n);
if (slug && slug.startsWith("bhajan-")) { brand(); $("banner").hidden = false; }

if (!slug) $("name").textContent = "Please use the registration link sent to you.";
else api("events/" + slug).then((e) => {
  showEvent(e);
  $("consentWhatsapp").hidden = true;
  $(e.open ? "form" : "closed").hidden = false;
  if ($("cta")) $("cta").hidden = !e.open;
}).catch((err) => { $("name").textContent = err.message; });

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("error").textContent = "";
  $("submit").disabled = true;
  try {
    const r = await api(`events/${slug}/register`, {
      name: field("name").value, mobile: field("mobile").value, email: field("email").value,
      seats: Number(field("seats").value), website: field("website").value, consent: field("consent").checked,
      whatsappConsent: field("whatsappConsent").checked,
    });
    location.href = `${document.body.dataset.root || ""}pass.html?c=${r.code}&new=1&email=${r.emailed ? 1 : 0}`;
  } catch (err) {
    $("error").textContent = err.message;
    $("submit").disabled = false;
  }
});
