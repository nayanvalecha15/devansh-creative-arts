/* Devansh Creative Arts — site behaviour (navigation, video, filters, forms) */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var params = new URLSearchParams(window.location.search);

  /* ---------------------------------------------------------- header + nav */
  var header = $("#siteHeader");
  var navToggle = $("#navToggle");
  function onScroll() { header.classList.toggle("is-solid", window.scrollY > 24); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setNav(open) {
    header.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  navToggle.addEventListener("click", function () { setNav(!header.classList.contains("nav-open")); });
  $$("#siteNav a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("nav-open")) { setNav(false); navToggle.focus(); }
  });

  /* ------------------------------------------------------ motion: reveals */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = $$(".reveal");
  var GRIDS = ".show-cards, .area-cards, .work-row, .work-grid, .offerings, .highlights, .photo-wall, .steps, .other-shows, .gallery, .performances, .fact-row";
  reveals.forEach(function (el) {
    var grid = el.matches(GRIDS) ? el : el.querySelector(":scope > " + GRIDS.split(", ").join(", :scope > "));
    if (!grid) return;
    grid.classList.add("reveal-stagger");
    Array.prototype.forEach.call(grid.children, function (child, i) { child.style.setProperty("--i", Math.min(i, 8)); });
  });
  if (!reduceMotion && "IntersectionObserver" in window) {
    /* Anything already on screen is shown straight away, so nothing blinks */
    var vh = window.innerHeight || document.documentElement.clientHeight;
    reveals.forEach(function (el) { if (el.getBoundingClientRect().top < vh) el.classList.add("is-in"); });
    document.documentElement.classList.add("motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px 8% 0px" });
    reveals.forEach(function (el) { if (!el.classList.contains("is-in")) io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* --------------------------------------------- motion: numbers count up */
  var counters = $$("[data-count]");
  if (counters.length && !reduceMotion && "IntersectionObserver" in window) {
    var countUp = function (el) {
      var finalText = el.textContent;
      var match = finalText.match(/[\d,]+/);
      if (!match) return;
      var target = parseInt(match[0].replace(/,/g, ""), 10);
      var useCommas = match[0].indexOf(",") > -1;
      var duration = target > 50 ? 1600 : 900;
      var start = null;
      el.setAttribute("aria-label", finalText);
      var frame = function (now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        var value = Math.round(target * eased);
        el.textContent = finalText.replace(match[0], useCommas ? value.toLocaleString("en-IN") : String(value));
        if (t < 1) window.requestAnimationFrame(frame);
        else { el.textContent = finalText; el.classList.add("is-counted"); }
      };
      window.requestAnimationFrame(frame);
    };
    var countIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { countUp(entry.target); countIo.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countIo.observe(el); });
  }

  /* ------------------------- motion: reading-progress line (older browsers) */
  var progress = $(".scroll-progress");
  if (progress && !(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"))) {
    var ticking = false;
    var setProgress = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty("--progress", max > 0 ? Math.min(window.scrollY / max, 1) : 0);
      ticking = false;
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; window.requestAnimationFrame(setProgress); } }, { passive: true });
    setProgress();
  }

  /* ------------------------------- image fallback: never show a broken image */
  $$(".media img").forEach(function (img) {
    function broken() { var m = img.closest(".media"); if (m) m.classList.add("is-broken"); }
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) broken();
    img.addEventListener("error", broken);
  });

  /* ------------------------------------------------- video (loads on click) */
  function ratioNumber(ratio) {
    var parts = String(ratio || "16/9").split("/");
    return (parseFloat(parts[0]) || 16) / (parseFloat(parts[1]) || 9);
  }
  function buildPlayer(el) {
    var type = el.getAttribute("data-video-type");
    var title = el.getAttribute("data-video-title") || "Video";
    var ratio = el.getAttribute("data-video-ratio") || "16/9";
    var frame = document.createElement("div");
    frame.className = "video-frame";
    frame.style.setProperty("--ratio", ratio);
    var player;
    if (type === "file") {
      player = document.createElement("video");
      player.src = el.getAttribute("data-video-src");
      player.controls = true; player.autoplay = true; player.playsInline = true;
      player.setAttribute("aria-label", title);
    } else {
      var id = encodeURIComponent(el.getAttribute("data-video-id"));
      player = document.createElement("iframe");
      player.src = type === "youtube"
        ? "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0"
        : "https://drive.google.com/file/d/" + id + "/preview";
      player.title = title;
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.allowFullscreen = true;
    }
    frame.appendChild(player);
    return { frame: frame, ratio: ratioNumber(ratio) };
  }

  /* --------------------------------------------------------------- lightbox */
  var lightbox = $("#lightbox");
  var stage = $("#lightboxStage");
  function openLightbox(node, ratio) {
    stage.innerHTML = "";
    stage.style.setProperty("--ratio-num", ratio || 1.7778);
    stage.appendChild(node);
    if (lightbox.showModal) lightbox.showModal(); else lightbox.setAttribute("open", "");
  }
  function closeLightbox() { if (lightbox.close) lightbox.close(); else lightbox.removeAttribute("open"); stage.innerHTML = ""; }
  lightbox.addEventListener("close", function () { stage.innerHTML = ""; });
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox || e.target === stage || e.target.closest("[data-lightbox-close]")) closeLightbox();
  });

  document.addEventListener("click", function (e) {
    var video = e.target.closest(".video[data-video-type]");
    if (video) {
      e.preventDefault();
      var built = buildPlayer(video);
      if (video.hasAttribute("data-video-lightbox")) openLightbox(built.frame, built.ratio);
      else video.replaceWith(built.frame);
      return;
    }
    var image = e.target.closest("[data-lightbox-image]");
    if (image) {
      e.preventDefault();
      var img = document.createElement("img");
      img.src = image.getAttribute("href");
      img.alt = image.getAttribute("data-alt") || "";
      openLightbox(img);
    }
  });

  /* ----------------------------------------------------------- work filters */
  var filterButtons = $$(".filter");
  if (filterButtons.length) {
    var cards = $$("#workGrid .work-card");
    var status = $("#filterStatus");
    var applyFilter = function (id, updateUrl) {
      var known = filterButtons.some(function (b) { return b.getAttribute("data-filter") === id; });
      if (!known) id = "all";
      var shown = 0;
      cards.forEach(function (card) {
        var show = id === "all" || card.getAttribute("data-cat") === id;
        card.hidden = !show;
        if (show) shown++;
      });
      filterButtons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filter") === id ? "true" : "false"); });
      if (status) status.textContent = shown + (shown === 1 ? " project shown" : " projects shown");
      if (updateUrl && window.history.replaceState) {
        window.history.replaceState(null, "", id === "all" ? window.location.pathname : "?filter=" + id);
      }
    };
    filterButtons.forEach(function (b) {
      b.addEventListener("click", function () { applyFilter(b.getAttribute("data-filter"), true); });
    });
    applyFilter(params.get("filter") || "all", false);
  }

  /* --------------------------------------------- contact page: two enquiries */
  function selectByKey(select, key) {
    if (!select || !key) return;
    $$("option", select).forEach(function (o) { if (o.getAttribute("data-key") === key) select.value = o.value; });
  }
  var tabs = $$(".enquiry-tab");
  if (tabs.length) {
    var activate = function (panelId, focus) {
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("aria-controls") === panelId;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) document.getElementById(panelId).focus({ preventScroll: true });
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        activate(tab.getAttribute("aria-controls"));
        if (window.history.replaceState) window.history.replaceState(null, "", "#" + tab.getAttribute("aria-controls"));
      });
      tab.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); next.click();
      });
    });
    var fromHash = function () {
      var wanted = window.location.hash.replace("#", "");
      if (!wanted && params.get("service")) wanted = "start-a-project";
      activate(wanted === "start-a-project" ? "start-a-project" : "book-a-show");
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
    if (window.location.hash) window.scrollTo(0, 0);
    selectByKey($("#show-show"), params.get("show"));
    selectByKey($("#project-service"), params.get("service"));
  }
  /* "Enquire about …" links on each service page pre-select the service */
  $$("[data-preselect-service]").forEach(function (link) {
    link.addEventListener("click", function () { selectByKey($("#page-service"), link.getAttribute("data-preselect-service")); });
  });

  /* ------------------------------------------------------------------ forms */
  var today = new Date();
  var isoToday = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  $$('input[type="date"]').forEach(function (d) { d.min = isoToday; });

  var isLocalPreview = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname) || window.location.protocol === "file:";
  var provider = document.body.getAttribute("data-form-provider");
  var endpoint = document.body.getAttribute("data-form-endpoint");
  var contactEmail = document.body.getAttribute("data-contact-email");

  function labelFor(input) {
    var label = $('label[for="' + input.id + '"]');
    return label ? label.firstChild.textContent.trim().replace(/\?$/, "").toLowerCase() : "this field";
  }
  function messageFor(input) {
    var v = input.validity;
    if (v.valueMissing) {
      if (input.tagName === "SELECT") return "Please choose an option.";
      var label = labelFor(input);
      if (label === "phone") return "Please enter your phone number.";
      if (label === "email") return "Please enter your email address.";
      return "Please enter " + (/^your /.test(label) ? "" : "the ") + label + ".";
    }
    if (v.typeMismatch && input.type === "email") return "Please enter a valid email address, like name@example.com.";
    if (v.customError && input.type === "tel") return "Please enter a valid phone number, including the area or country code.";
    if (v.rangeUnderflow) return "Please choose a date from today onwards.";
    return input.validationMessage;
  }
  function validate(input) {
    var error = document.getElementById(input.id + "-error");
    if (!error) return true;
    if (input.type === "tel") {
      var digits = input.value.replace(/[^0-9]/g, "").length;
      input.setCustomValidity(input.value && (digits < 7 || digits > 15) ? "invalid" : "");
    }
    var ok = input.checkValidity();
    input.setAttribute("aria-invalid", ok ? "false" : "true");
    if (ok) { error.hidden = true; error.textContent = ""; input.removeAttribute("aria-describedby"); }
    else { error.textContent = messageFor(input); error.hidden = false; input.setAttribute("aria-describedby", error.id); }
    return ok;
  }

  function showSuccess(form, data) {
    var rows = [["show", "Show"], ["service", "Service"], ["event-date", "Event date"], ["city", "City"], ["venue", "Venue"], ["timeline", "Timeline"]]
      .filter(function (r) { return data.get(r[0]); });
    var box = document.createElement("div");
    box.className = "form-success";
    box.setAttribute("role", "status");
    box.tabIndex = -1;
    var icon = document.createElement("div");
    icon.className = "form-success-icon";
    icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var h = document.createElement("h3");
    var first = String(data.get("name") || "").trim().split(/\s+/)[0];
    h.textContent = first ? "Thank you, " + first + "." : "Thank you.";
    var p = document.createElement("p");
    p.textContent = form.getAttribute("data-success").replace(/^Thank you\.\s*/, "");
    var dl = document.createElement("dl");
    rows.forEach(function (r) {
      var row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      var value = data.get(r[0]);
      if (r[0] === "event-date") {
        var d = new Date(value + "T00:00:00");
        if (!isNaN(d)) value = d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
      }
      dt.textContent = r[1]; dd.textContent = value;
      row.appendChild(dt); row.appendChild(dd); dl.appendChild(row);
    });
    box.appendChild(icon); box.appendChild(h); box.appendChild(p);
    if (rows.length) box.appendChild(dl);
    var reply = document.createElement("p");
    reply.textContent = "We will reply to " + data.get("email") + ".";
    box.appendChild(reply);
    if (isLocalPreview) {
      var note = document.createElement("p");
      note.className = "preview-note";
      note.textContent = "Preview mode: this is how the confirmation will look. Nothing was sent — enquiries start arriving once the site is published and the form is connected.";
      box.appendChild(note);
    }
    form.replaceWith(box);
    box.focus();
    box.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function showFailure(form) {
    var statusBox = $(".form-status", form);
    statusBox.innerHTML = "";
    statusBox.appendChild(document.createTextNode("Sorry — your enquiry could not be sent just now. Please try again, or email us at "));
    var a = document.createElement("a");
    a.href = "mailto:" + contactEmail; a.textContent = contactEmail;
    statusBox.appendChild(a);
    statusBox.appendChild(document.createTextNode("."));
    statusBox.hidden = false;
  }

  $$(".enquiry-form").forEach(function (form) {
    var inputs = $$("input, select, textarea", form).filter(function (el) { return el.id; });
    inputs.forEach(function (input) {
      input.addEventListener("blur", function () { if (input.value || input.getAttribute("aria-invalid") === "true") validate(input); });
      input.addEventListener("input", function () { if (input.getAttribute("aria-invalid") === "true") validate(input); });
      input.addEventListener("change", function () { validate(input); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var invalid = inputs.filter(function (input) { return !validate(input); });
      if (invalid.length) { invalid[0].focus(); return; }
      var data = new FormData(form);
      if (data.get("bot-field")) return; // spam trap
      $(".form-status", form).hidden = true;

      // No form server (GitHub Pages): hand the enquiry to WhatsApp, where the visitor presses send.
      if (provider === "whatsapp") {
        var lines = ["Website enquiry"];
        data.forEach(function (value, key) { if (value && key !== "form-name" && key !== "bot-field") lines.push(key.replace(/-/g, " ") + ": " + value); });
        var link = "https://wa.me/" + document.body.getAttribute("data-whatsapp") + "?text=" + encodeURIComponent(lines.join("\n"));
        var box = $(".form-status", form);
        box.innerHTML = "";
        box.appendChild(document.createTextNode("To send your enquiry, "));
        var wa = document.createElement("a");
        wa.href = link; wa.target = "_blank"; wa.rel = "noopener"; wa.textContent = "open WhatsApp and press send";
        box.appendChild(wa);
        box.appendChild(document.createTextNode(", or email us at " + contactEmail + "."));
        box.hidden = false;
        window.open(link, "_blank", "noopener");
        return;
      }
      form.setAttribute("aria-busy", "true");

      var done = function () { form.removeAttribute("aria-busy"); };
      if (isLocalPreview) { window.setTimeout(function () { done(); showSuccess(form, data); }, 350); return; }

      var request = provider === "endpoint" && endpoint
        ? fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: data })
        : fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(data).toString() });
      request
        .then(function (res) { done(); if (res.ok) showSuccess(form, data); else showFailure(form); })
        .catch(function () { done(); showFailure(form); });
    });
  });
})();
