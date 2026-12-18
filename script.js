// Plynulé scrollování (Lenis) + napojení na odkazy s kotvou
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || typeof Lenis === "undefined") return;

  const lenis = new Lenis({
    duration: 1.1, // delší = plynulejší dojezd
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.6,
  });
  window.__lenis = lenis;

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // odkazy na kotvy scrollují plynule s odsazením pod hlavičku
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    // Tlačítko s vlastní animací nejdřív dokončí výplň a scroll spustí samo.
    if (link.id === "heroGallery" || link.classList.contains("btn--fill")) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -88 });
  });
})();

// Mobilní menu
const toggle = document.getElementById("navToggle");
const nav = document.getElementById("nav");
if (toggle && nav) {
  const setNavOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setNavOpen(!nav.classList.contains("is-open"));
  });
  nav.addEventListener("click", (e) => {
    if (e.target.classList.contains("nav__link")) setNavOpen(false);
  });
  // klik mimo menu i tlačítko → zavřít
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
      setNavOpen(false);
    }
  });
  // Escape → zavřít
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setNavOpen(false);
  });
}

// Přepínač jazyka
const languageSwitcher = document.querySelector(".language-switcher");
const languageToggle = document.getElementById("languageToggle");
const languageMenu = document.getElementById("languageMenu");
const languageCurrentFlag = document.getElementById("languageCurrentFlag");
const languageOptions = [...document.querySelectorAll(".language-option")];
if (languageSwitcher && languageToggle && languageMenu && languageCurrentFlag) {
  const closeLanguageMenu = () => {
    languageSwitcher.classList.remove("is-open");
    languageToggle.setAttribute("aria-expanded", "false");
    languageMenu.hidden = true;
  };

  languageToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = languageSwitcher.classList.toggle("is-open");
    languageToggle.setAttribute("aria-expanded", String(isOpen));
    languageMenu.hidden = !isOpen;
  });

  languageOptions.forEach((option) => {
    option.addEventListener("click", () => {
      const selectedLanguage = option.dataset.language || "cs";
      window.localStorage.setItem("ploty-language", selectedLanguage);
      const url = new URL(window.location.href);
      url.searchParams.set("lang", selectedLanguage);
      window.location.assign(url.href);
    });
  });

  document.addEventListener("click", (e) => {
    if (!languageSwitcher.contains(e.target)) closeLanguageMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLanguageMenu();
  });
}

// Zvýraznění aktivní položky v menu podle scrollu.
// Aktivní zůstává poslední relevantní položka i v mezilehlých sekcích,
// které vlastní položku v hlavičce nemají (např. Před / Po nebo FAQ).
const links = [...document.querySelectorAll(".nav__link")];
const navTargets = links
  .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
  .filter(({ section }) => section);

const updateActiveNav = () => {
  const marker = window.scrollY + 130;
  let active = navTargets[0];

  navTargets.forEach((target) => {
    const top = target.section.getBoundingClientRect().top + window.scrollY;
    if (top <= marker) active = target;
  });

  links.forEach((link) => link.classList.toggle("is-active", link === active?.link));
};

window.addEventListener("scroll", updateActiveNav, { passive: true });
window.addEventListener("resize", updateActiveNav);
updateActiveNav();

/* ===== SCROLL REVEAL (postupné nalétávání) ===== */
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // skupiny prvků + jejich směr; prvky uvnitř skupiny se odhalují postupně.
  // dir "alt" = střídavě zleva/zprava (hezčí objevování mřížek ze stran).
  const groups = [
    { sel: ".section__title, .eyebrow", dir: "up", step: 90 },
    { sel: ".hero__title, .hero__lead", dir: "left", step: 110 },
    { sel: ".hero__features li", dir: "up", step: 90 },
    { sel: ".hero__actions .btn", dir: "up", step: 90 },
    { sel: ".hero__badge", dir: "right", step: 0 },
    { sel: ".stat", dir: "alt", step: 110 },
    { sel: ".cards .card", dir: "alt", step: 120 },
    { sel: ".gallery__head > div", dir: "left", step: 90 },
    { sel: ".gallery__head .btn", dir: "right", step: 90 },
    { sel: ".gallery__img", dir: "alt", step: 80 },
    { sel: ".beforeafter__lead", dir: "up", step: 0 },
    { sel: ".ba", dir: "up", step: 90 },
    { sel: ".about__media", dir: "right", step: 0 },
    { sel: ".about__body > p:not(.eyebrow), .about__list, .about__body > .btn", dir: "left", step: 80 },
    { sel: ".perks__grid .perk", dir: "alt", step: 100 },
    { sel: ".map", dir: "up", step: 0 },
    { sel: ".cta__left", dir: "left", step: 0 },
    { sel: ".cta__contacts li", dir: "left", step: 80 },
    { sel: ".cta__box", dir: "right", step: 0 },
    { sel: ".footer__grid > *", dir: "up", step: 90 },
  ];

  const all = [];
  groups.forEach(({ sel, dir, step = 90 }) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      // u "alt" se směr střídá – liché prvky zleva, sudé zprava
      const d = dir === "alt" ? (i % 2 ? "right" : "left") : dir;
      el.classList.add("reveal", "reveal--" + d);
      el.style.transitionDelay = Math.min(i * step, 360) + "ms";
      all.push(el);
    });
  });

  // po dokončení přechodu uvolníme will-change (lehčí pro GPU)
  all.forEach((el) =>
    el.addEventListener("transitionend", (e) => {
      if (e.propertyName === "transform") el.classList.add("is-done");
    })
  );

  const obs = new IntersectionObserver(
    (entries, o) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          o.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px 12% 0px" }
  );
  all.forEach((el) => obs.observe(el));
})();

/* ===== ANIMOVANÁ POČÍTADLA ===== */
const stats = [...document.querySelectorAll(".stat__num")];
if (stats.length) {
  const fmt = (n, sep) =>
    sep ? n.toLocaleString("cs-CZ").replace(/,/g, " ") : String(n);

  const run = (el) => {
    const target = +el.dataset.target;
    const suffix = el.dataset.suffix || "";
    const sep = el.dataset.sep === "true";
    const duration = 1600;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = fmt(Math.round(target * eased), sep) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const statObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          run(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );
  stats.forEach((el) => statObserver.observe(el));
}

/* ===== PŘED / PO POSUVNÍK ===== */
const ba = document.getElementById("ba");
if (ba) {
  const before = document.getElementById("baBefore");
  const beforeImg = before.querySelector("img");
  const handle = document.getElementById("baHandle");
  const grip = handle.querySelector(".ba__grip");
  const range = document.getElementById("baRange");

  // šířka vnitřního obrázku = šířka celého rámečku, aby se "před" neořezával jinak
  const sizeImg = () => (beforeImg.style.width = ba.offsetWidth + "px");

  const setPos = (pct) => {
    pct = Math.max(0, Math.min(100, pct));
    before.style.width = pct + "%";
    handle.style.left = pct + "%";
    range.value = pct;
  };

  const moveTo = (clientX) => {
    const rect = ba.getBoundingClientRect();
    setPos(((clientX - rect.left) / rect.width) * 100);
  };

  // tažení myší / prstem přímo přes rámeček
  let dragging = false;
  ba.addEventListener("pointerdown", (e) => {
    dragging = true;
    grip.classList.add("is-active");
    moveTo(e.clientX);
  });
  window.addEventListener("pointermove", (e) => {
    if (dragging) moveTo(e.clientX);
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
    grip.classList.remove("is-active");
  });
  window.addEventListener("pointercancel", () => {
    dragging = false;
    grip.classList.remove("is-active");
  });

  // klávesnice / přístupnost
  range.addEventListener("input", () => setPos(+range.value));

  const init = () => {
    sizeImg();
    setPos(+range.value);
  };
  window.addEventListener("resize", init);
  if (beforeImg.complete) init();
  else beforeImg.addEventListener("load", init);
}

/* ===== LIGHTBOX GALERIE ===== */
const backgroundElements = [...document.querySelectorAll("[data-bg]")];
backgroundElements.forEach((el) => {
  if (!el.dataset.bgLoaded) {
    el.style.backgroundImage = `url("${el.dataset.bg}")`;
    el.dataset.bgLoaded = "true";
  }
});

const galleryImgs = [...document.querySelectorAll(".gallery__img")];
const standaloneImgs = [...document.querySelectorAll(".card__img, .about__img")];
const lightboxImgs = [...galleryImgs, ...standaloneImgs];
const lb = document.getElementById("lightbox");

if (lb && lightboxImgs.length) {
  const lbImg = document.getElementById("lbImg");
  const lbCounter = document.getElementById("lbCounter");
  // získání URL z inline stylu background-image
  const getSource = (el) => {
    if (el.dataset.bg) return el.dataset.bg;
    if (el.tagName === "IMG") return el.currentSrc || el.src;
    const m = el.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    return m ? m[1] : "";
  };
  let current = 0;
  let activeImgs = galleryImgs;
  let single = false; // jednotlivý obrázek bez šipek (karty Naše služby)
  let lastTrigger = null;

  const show = (i) => {
    current = (i + activeImgs.length) % activeImgs.length;
    lbImg.src = getSource(activeImgs[current]);
    lbCounter.textContent = `${current + 1} / ${activeImgs.length}`;
  };
  const open = (el, singleMode = false) => {
    lastTrigger = el;
    single = singleMode;
    activeImgs = singleMode ? [el] : galleryImgs;
    current = Math.max(0, activeImgs.indexOf(el));
    lb.classList.toggle("is-single", single); // skryje šipky + počítadlo
    show(current);
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lb.focus({ preventScroll: true });
  };
  const close = () => {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastTrigger?.focus?.({ preventScroll: true });
    lastTrigger = null;
  };

  lightboxImgs.forEach((el) => {
    // Obrázky z karet (Naše služby) otevři jako jednotlivé, bez přepínání.
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    const activate = () => open(el, el.classList.contains("card__img") || el.classList.contains("about__img"));
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (event) => {
      if (!["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      activate();
    });
  });
  document.getElementById("lbClose").addEventListener("click", close);
  document.getElementById("lbPrev").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!single) show(current - 1);
  });
  document.getElementById("lbNext").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!single) show(current + 1);
  });
  // klik mimo obrázek zavře
  lb.addEventListener("click", (e) => {
    if (e.target === lb) close();
  });
  // klávesy
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (single) return;
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
}
/* ===== POPTÁVKOVÝ FORMULÁŘ ===== */
// Formulář odesílá JSON do zabezpečeného veřejného FormMail endpointu.
const FORMMAIL_ENDPOINT = "https://dashboard.webilio.cz/api/public/formmail";
const FORMMAIL_SITE_ID = "cc7ea04a-1644-45a6-af65-b4c4a21a5d1b";
const FORMMAIL_WEB = "Ploty Náplava";
const FORMMAIL_DOMAIN = "plotynaplava.cz";

const form = document.getElementById("poptavkaForm");
const status = document.getElementById("formStatus");
const formAlert = document.getElementById("formAlert");
const formAlertText = document.getElementById("formAlertText");
const formAlertClose = document.getElementById("formAlertClose");

const uiCopy = () => window.siteCopy || {};

if (form) {
  let formAlertTimer;

  const setStatus = (msg, type) => {
    status.textContent = msg;
    status.className = "form__status" + (type ? " is-" + type : "");
  };

  const hideFormAlert = () => {
    clearTimeout(formAlertTimer);
    formAlert?.classList.remove("is-visible");
    formAlert?.setAttribute("aria-hidden", "true");
  };

  const showFormAlert = (labels, firstField) => {
    if (!formAlert || !formAlertText) return;
    clearTimeout(formAlertTimer);
    formAlertText.textContent = uiCopy().form.fill.replace("{fields}", labels.join(", "));
    formAlert.classList.add("is-visible");
    formAlert.setAttribute("aria-hidden", "false");
    firstField?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => firstField?.focus({ preventScroll: true }), 250);
    formAlertTimer = setTimeout(hideFormAlert, 7000);
  };


  const attachmentInput = document.getElementById("prilohy");
  const MAX_ATTACHMENT_COUNT = 5;
  const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
  const MAX_ATTACHMENT_TOTAL_BYTES = 20 * 1024 * 1024;
  const allowedExtensions = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);
  const allowedMimeTypes = {
    jpg: new Set(["image/jpeg"]),
    jpeg: new Set(["image/jpeg"]),
    png: new Set(["image/png"]),
    webp: new Set(["image/webp"]),
    pdf: new Set(["application/pdf"]),
  };

  const attachmentHint = document.getElementById("attachmentHint");
  const attachmentList = document.getElementById("attachmentList");
  let selectedAttachments = [];

  const attachmentKey = (file) => [file.name, file.size, file.lastModified].join(":");
  const syncAttachmentFiles = () => {
    if (!attachmentInput || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    selectedAttachments.forEach((file) => transfer.items.add(file));
    attachmentInput.files = transfer.files;
  };
  const updateAttachmentHint = () => {
    if (!attachmentHint) return;
    const count = selectedAttachments.length;
    const copy = uiCopy().attachments;
    attachmentHint.textContent = count
      ? copy.selected.replace("{count}", count).replace("{max}", MAX_ATTACHMENT_COUNT)
      : copy.hint;
  };
  const renderAttachmentList = () => {
    if (!attachmentList) return;
    attachmentList.replaceChildren();
    selectedAttachments.forEach((file, index) => {
      const row = document.createElement("div");
      row.className = "attachment-list__item";
      const name = document.createElement("span");
      name.className = "attachment-list__name";
      name.textContent = file.name;
      const size = document.createElement("span");
      size.className = "attachment-list__size";
      size.textContent = file.size >= 1024 * 1024
        ? (file.size / (1024 * 1024)).toFixed(1) + " MB"
        : Math.max(1, Math.round(file.size / 1024)) + " KB";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "attachment-list__remove";
      remove.setAttribute("aria-label", (uiCopy().attachments.remove || "Odebrat soubor ") + file.name);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        selectedAttachments.splice(index, 1);
        syncAttachmentFiles();
        updateAttachmentHint();
        renderAttachmentList();
      });
      row.append(name, size, remove);
      attachmentList.append(row);
    });
    attachmentList.hidden = selectedAttachments.length === 0;
  };
  attachmentInput?.addEventListener("change", () => {
    const incoming = [...attachmentInput.files];
    const seen = new Set(selectedAttachments.map(attachmentKey));
    const before = selectedAttachments.length;
    incoming.forEach((file) => {
      if (!seen.has(attachmentKey(file)) && selectedAttachments.length < MAX_ATTACHMENT_COUNT) {
        selectedAttachments.push(file);
        seen.add(attachmentKey(file));
      }
    });
    syncAttachmentFiles();
    updateAttachmentHint();
    renderAttachmentList();
    if (before + incoming.length > selectedAttachments.length) {
      setStatus(uiCopy().attachments.max, "error");
    }
  });
  const hasValidSignature = async (file, extension) => {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end));
    if (extension === "jpg" || extension === "jpeg") {
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (extension === "png") {
      return bytes.length >= 8 && bytes.slice(0, 8).every((value, index) => value === [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a][index]);
    }
    if (extension === "webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    if (extension === "pdf") return ascii(0, 5) === "%PDF-";
    return false;
  };

  const validateAttachments = async () => {
    const files = [...(attachmentInput?.files || [])];
    if (!files.length) return { ok: true, files: [] };
    if (files.length > MAX_ATTACHMENT_COUNT) return { ok: false, message: uiCopy().attachments.max };
    const totalBytes = files.reduce((total, file) => total + file.size, 0);
    if (totalBytes > MAX_ATTACHMENT_TOTAL_BYTES) return { ok: false, message: uiCopy().attachments.total };
    for (const file of files) {
      const extension = file.name.toLowerCase().split(".").pop();
      const typeMatches = !file.type || allowedMimeTypes[extension]?.has(file.type);
      const valid = allowedExtensions.has(extension) && typeMatches && file.size > 0 && file.size <= MAX_ATTACHMENT_BYTES && await hasValidSignature(file, extension);
      if (!valid) return { ok: false, message: uiCopy().attachments.invalid.replace("{file}", file.name) };
    }
    return { ok: true, files };
  };

  const validate = async () => {
    const fields = [
      { el: document.getElementById("jmeno"), label: document.querySelector('label[for="jmeno"]')?.textContent.replace(/\s*\*\s*$/, "").trim() || "Jméno a příjmení", valid: (el) => el.value.trim().length >= 2 },
      { el: document.getElementById("telefon"), label: document.querySelector('label[for="telefon"]')?.textContent.replace(/\s*\*\s*$/, "").trim() || "Telefon", valid: (el) => el.value.replace(/\D/g, "").length >= 9 },
      { el: document.getElementById("email"), label: document.querySelector('label[for="email"]')?.textContent.replace(/\s*\*\s*$/, "").trim() || "E-mail", valid: (el) => el.value.trim() !== "" && el.validity.valid },
      { el: document.getElementById("souhlas"), label: uiCopy().form.required, valid: (el) => el.checked },
    ];
    const invalidFields = fields.filter(({ el, valid }) => {
      if (!el) return false;
      const invalid = !valid(el);
      el.classList.toggle("is-invalid", invalid);
      el.closest(".gdpr")?.classList.toggle("is-invalid", invalid);
      return invalid;
    });
    const attachmentValidation = await validateAttachments();
    return {
      ok: invalidFields.length === 0 && attachmentValidation.ok,
      invalidFields,
      attachmentError: attachmentValidation.ok ? "" : attachmentValidation.message,
      attachments: attachmentValidation.files || [],
    };
  };

  formAlertClose?.addEventListener("click", hideFormAlert);

  // Odebrání chybového stavu při psaní
  form.querySelectorAll("input, select, textarea").forEach((el) => {
    el.addEventListener("input", () => {
      el.classList.remove("is-invalid");
      el.closest(".gdpr")?.classList.remove("is-invalid");
      hideFormAlert();
    });
  });

  /* animace odeslání: naplnění tlačítka → fajfka přes obrazovku */
  const overlay = document.getElementById("successOverlay");
  const playSuccess = (btn) =>
    new Promise((resolve) => {
      btn.classList.add("is-sending");
      setTimeout(() => {
        btn.classList.remove("is-sending");
        btn.classList.add("is-done");
        if (overlay) {
          overlay.classList.add("is-visible");
          overlay.setAttribute("aria-hidden", "false");
        }
        setTimeout(() => {
          if (overlay) {
            overlay.classList.remove("is-visible");
            overlay.setAttribute("aria-hidden", "true");
          }
          btn.classList.remove("is-done");
          resolve();
        }, 2200);
      }, 950);
    });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const validation = await validate();
    if (!validation.ok) {
      if (validation.attachmentError) {
        setStatus(validation.attachmentError, "error");
        attachmentInput?.classList.add("is-invalid");
        attachmentInput?.focus();
      } else {
        setStatus(uiCopy().form.required, "error");
        showFormAlert(
          validation.invalidFields.map(({ label }) => label),
          validation.invalidFields[0]?.el
        );
      }
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const btn = form.querySelector(".form__submit");

    const rawFields = Object.fromEntries(
      [...new FormData(form).entries()]
        .filter(([, value]) => typeof value === "string")
        .map(([key, value]) => [key, value.trim()])
    );
    const fullPhone = String(data.telefonPredvolba || "+420") + " " + String(data.telefon || "");
    const multipart = new FormData();
    multipart.append("site_id", FORMMAIL_SITE_ID);
    multipart.append("web", FORMMAIL_WEB);
    multipart.append("domain", FORMMAIL_DOMAIN);
    multipart.append("name", data.jmeno?.trim() || "");
    multipart.append("email", data.email?.trim() || "");
    multipart.append("phone", fullPhone.trim());
    multipart.append("message", data.zprava?.trim() || "");
    multipart.append("service", data.typ?.trim() || "");

    const standardKeys = new Set(["jmeno", "email", "telefonPredvolba", "telefon", "zprava", "typ"]);
    Object.entries(rawFields).forEach(([key, value]) => {
      if (!standardKeys.has(key)) multipart.append(key, value);
    });
    validation.attachments.forEach((file) => {
      multipart.append("attachments", file, file.name);
    });

    if (btn.disabled) return;

    try {
      btn.disabled = true;
      setStatus(uiCopy().form.sending, "");
      const response = await fetch(FORMMAIL_ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        body: multipart,
      });
      const responseData = await response.json().catch(() => ({}));
      if (!response.ok || responseData.ok === false || responseData.success === false) {
        throw new Error(responseData.error || responseData.message || "Formulář se nepodařilo odeslat.");
      }

      await playSuccess(btn);
      form.reset();
      selectedAttachments = [];
      syncAttachmentFiles();
      updateAttachmentHint();
      renderAttachmentList();
      setStatus(uiCopy().form.success, "success");
    } catch (error) {
      setStatus(
        error.message || uiCopy().form.error || "Odeslání se nezdařilo. Zavolejte nám prosím na +420 737 803 040.",
        "error"
      );
    } finally {
      btn.disabled = false;
    }
    });
}

/* ===== COOKIE LIŠTA ===== */
(() => {
  const bar = document.getElementById("cookies");
  if (!bar) return;
  const KEY = "cookieConsent";

  const open = () => {
    bar.hidden = false;
    // dvojitý rAF, aby přechod proběhl i hned po zobrazení
    requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add("is-visible")));
  };
  const close = (choice) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice, date: new Date().toISOString() }));
    } catch (e) {}
    bar.classList.remove("is-visible");
    bar.addEventListener("transitionend", () => (bar.hidden = true), { once: true });
  };

  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch (e) {}
  if (!saved) open();

  document.getElementById("cookiesAccept")?.addEventListener("click", () => close("all"));
  document.getElementById("cookiesReject")?.addEventListener("click", () => close("necessary"));
  // odkaz v patičce – znovu otevře lištu pro změnu volby
  document.getElementById("cookiesSettings")?.addEventListener("click", (e) => {
    e.preventDefault();
    open();
  });
})();

/* ===== AI CHAT ===== */
(() => {
  const root = document.getElementById("chat");
  const toggle = document.getElementById("chatToggle");
  const panel = document.getElementById("chatPanel");
  const list = document.getElementById("chatMessages");
  const quick = document.getElementById("chatQuick");
  const closeButton = document.getElementById("chatClose");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const sendButton = form.querySelector(".chat__send");
  if (!root || !toggle || !form) return;

  // Bublina se zvedne nad spodní pruh patičky a nad otevřené okénko cookies,
  // aby nic z toho nepřekrývala (obojí sedí ve stejném rohu).
  const footerBottom = document.querySelector(".footer__bottom");
  const cookiesBar = document.getElementById("cookies");
  const heroSteps = document.querySelector(".hero__build");
  let liftQueued = false;
  const updateLift = () => {
    liftQueued = false;
    let lift = 0;
    if (footerBottom) lift = Math.max(lift, window.innerHeight - footerBottom.getBoundingClientRect().top);
    if (cookiesBar && cookiesBar.classList.contains("is-visible") && !cookiesBar.hidden) {
      const r = cookiesBar.getBoundingClientRect();
      lift = Math.max(lift, window.innerHeight - r.top - 8);
    }
    // ukazatel fází stavby v hero vede přes celou šířku – bublina se nad něj zvedne
    if (heroSteps) {
      const h = heroSteps.getBoundingClientRect();
      if (h.top < window.innerHeight && h.bottom > 0) lift = Math.max(lift, window.innerHeight - h.top + 6);
    }
    root.style.setProperty("--chat-lift", `${Math.round(lift)}px`);
  };
  const queueLift = () => {
    if (!liftQueued) { liftQueued = true; requestAnimationFrame(updateLift); }
  };
  window.addEventListener("scroll", queueLift, { passive: true });
  window.addEventListener("resize", queueLift);
  if (cookiesBar) {
    new MutationObserver(queueLift).observe(cookiesBar, { attributes: true, attributeFilter: ["class", "hidden"] });
  }
  updateLift();

  // AI odpovědi a konverzace zajišťuje Webilio server podle site_key.
  let conversationId = "";

  const askWebilioChat = async (msgs) => {
    const res = await fetch(
      "https://dashboard.webilio.cz/api/public/ai-chat/message?site_key=plotynaplava",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          site_key: "plotynaplava",
          conversation_id: conversationId || undefined,
          messages: msgs.slice(-20).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "HTTP " + res.status);
    }
    conversationId = String(data.conversation_id || conversationId || "");
    return (data.reply || "").trim();
  };

  // historie konverzace pro kontext (role user/assistant)
  const history = [];
  let busy = false;
  let greeted = false;

  const open = () => {
    root.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    panel.setAttribute("aria-hidden", "false");
    if (!greeted) {
      greeted = true;
      addMsg(
        uiCopy().chat.greeting,
        "bot"
      );
    }
    setTimeout(() => input.focus(), 250);
  };
  const close = () => {
    root.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-hidden", "true");
    toggle.focus({ preventScroll: true });
  };
  closeButton?.addEventListener("click", close);
  toggle.addEventListener("click", () =>
    root.classList.contains("is-open") ? close() : open()
  );

  quick?.querySelectorAll(".chat__quick-btn").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.question || button.textContent.trim();
      quick.classList.add("is-hidden");
      form.requestSubmit();
    });
  });

  // jednoduché vykreslení odkazů a zalomení
  // escapuje i uvozovky, aby text z odpovědi nemohl rozbít atribut href
  const escapeHtml = (s) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  const linkify = (s) =>
    escapeHtml(s)
      .replace(/(https?:\/\/[^\s&]+(?:&amp;[^\s&]+)*)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/(\+?\d[\d\s]{7,}\d)/g, (m) => `<a href="tel:${m.replace(/\s/g, "")}">${m}</a>`)
      .replace(/([\w.+-]+@[\w-]+\.[\w.-]+)/g, '<a href="mailto:$1">$1</a>');

  const addMsg = (text, who) => {
    const el = document.createElement("div");
    el.className = "chat__msg chat__msg--" + who;
    el.innerHTML = linkify(text);
    list.appendChild(el);
    list.scrollTop = list.scrollHeight;
    return el;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;

    addMsg(text, "user");
    history.push({ role: "user", content: text });
    input.value = "";
    quick?.classList.add("is-hidden");
    busy = true;
    if (sendButton) sendButton.disabled = true;

    const typing = document.createElement("div");
    typing.className = "chat__msg chat__msg--bot chat__msg--typing";
    typing.textContent = uiCopy().chat.typing;
    list.appendChild(typing);
    list.scrollTop = list.scrollHeight;

    try {
      const reply = await askWebilioChat(history);
      typing.remove();
      if (reply) {
        addMsg(reply, "bot");
        history.push({ role: "assistant", content: reply });
      } else {
        throw new Error("prázdná odpověď");
      }
    } catch (err) {
      typing.remove();
      addMsg(
        uiCopy().chat.error,
        "bot"
      );
    } finally {
      busy = false;
      if (sendButton) sendButton.disabled = false;
      input.focus();
    }
  });
})();

/* ===== GALERIE – „zobrazit další realizace" (plnění → odhalení) ===== */
(() => {
  const btn = document.getElementById("galleryMore");
  if (!btn) return;
  const extras = [...document.querySelectorAll(".gallery__img--extra")];

  btn.addEventListener("click", () => {
    if (btn.classList.contains("is-filling")) return;
    btn.classList.add("is-filling"); // efekt plnění zelenou

    // až doběhne plnění (~0,7 s), odhalíme skryté realizace
    setTimeout(() => {
      extras.forEach((el) => (el.style.display = "block"));

      // postupné nalétnutí – necháme element vykreslit ve skrytém stavu, pak spustíme přechod
      requestAnimationFrame(() => {
        extras.forEach((el, i) => {
          if (el.classList.contains("reveal")) {
            el.style.transitionDelay = i * 90 + "ms";
            el.classList.add("is-visible");
          }
        });
      });

      // tlačítko splnilo účel – plynule zmizí
      btn.style.transition = "opacity .45s ease, transform .45s ease";
      btn.style.opacity = "0";
      btn.style.transform = "translateY(-6px)";
      setTimeout(() => btn.remove(), 460);
    }, 720);
  });
})();

/* ===== HERO TLAČÍTKO „UKÁZKY PRACÍ" (plnění → scroll na sekci) ===== */
(() => {
  const btn = document.getElementById("heroGallery");
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    if (btn.classList.contains("is-filling")) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    btn.classList.add("is-filling");
    btn.setAttribute("aria-busy", "true");
    setTimeout(() => {
      const target = document.getElementById("ukazky");
      if (target) {
        if (window.__lenis) window.__lenis.scrollTo(target, { offset: -88 });
        else target.scrollIntoView({ behavior: "smooth" });
      }
      // po dojetí efekt zruš, ať je tlačítko zase připravené
      setTimeout(() => {
        btn.classList.remove("is-filling");
        btn.removeAttribute("aria-busy");
      }, 600);
    }, 720);
  });
})();

/* ===== TLAČÍTKO NAVIGOVAT (plnění → otevření navigace) ===== */
(() => {
  const mapFrame = document.querySelector(".map iframe[data-src]");
  if (mapFrame) {
    // Google Maps se načte až na výslovné kliknutí; volba se zapamatuje.
    const MAP_KEY = "mapConsent";
    const consentBox = document.getElementById("mapConsent");
    const loadMap = () => {
      if (mapFrame.src) return;
      mapFrame.src = mapFrame.dataset.src;
      mapFrame.hidden = false;
      if (consentBox) consentBox.hidden = true;
    };
    document.getElementById("mapLoad")?.addEventListener("click", () => {
      try {
        localStorage.setItem(MAP_KEY, "1");
      } catch (e) {}
      loadMap();
    });
    let mapAllowed = false;
    try {
      mapAllowed = localStorage.getItem(MAP_KEY) === "1";
    } catch (e) {}
    if (mapAllowed) loadMap();
  }

  const nav = document.getElementById("mapNav");
  if (!nav) return;

  nav.addEventListener("click", (e) => {
    if (nav.classList.contains("is-filling")) return; // už běží
    e.preventDefault();
    nav.classList.add("is-filling"); // efekt plnění zelenou

    // až doběhne plnění (~0,7 s), otevřeme navigaci
    setTimeout(() => {
      window.open(nav.href, "_blank", "noopener");
      nav.classList.remove("is-filling");
    }, 720);
  });
})();

/* ===== FAQ ACCORDION ===== */
(() => {
  document.querySelectorAll(".faq__item").forEach((item) => {
    const question = item.querySelector(".faq__q");
    const toggle = item.querySelector(".faq__toggle");
    if (!question || !toggle) return;
    const answer = item.querySelector(".faq__answer");
    if (answer) {
      const answerId = `faq-answer-${[...document.querySelectorAll(".faq__item")].indexOf(item) + 1}`;
      answer.id = answerId;
      toggle.setAttribute("aria-controls", answerId);
    }

    const setOpen = (open) => {
      item.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };

    question.addEventListener("click", (event) => {
      if (event.target.closest(".faq__toggle")) return;
      setOpen(!item.classList.contains("is-open"));
    });

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setOpen(!item.classList.contains("is-open"));
    });

    item.addEventListener("keydown", (event) => {
      if (event.target !== item || !["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      setOpen(!item.classList.contains("is-open"));
    });
  });
})();

/* ===== MODERNIZACE: stín hlavičky + dokreslení časové osy postupu ===== */
(() => {
  const header = document.getElementById("header");
  if (header) {
    // Nad hero sekcí je lišta průhledná, ztmaví se až po odscrollování pod hero.
    const heroBuild = document.querySelector(".hero--build");
    const onScroll = () => {
      const overHero = heroBuild ? heroBuild.getBoundingClientRect().bottom > header.offsetHeight + 1 : false;
      header.classList.toggle("is-over-hero", overHero);
      header.classList.toggle("is-scrolled", !overHero && window.scrollY > 8);
    };
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  const grid = document.querySelector(".process__grid");
  if (grid) {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      grid.classList.add("is-drawn");
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { grid.classList.add("is-drawn"); io.disconnect(); } });
      }, { threshold: 0.35 });
      io.observe(grid);
    }
  }
})();

/* ===== HERO: stavba plotu řízená scrollováním ===== */
(() => {
  const hero = document.querySelector(".hero--build");
  if (!hero) return;
  const stage = hero.querySelector(".hero__stage");
  const framesBox = hero.querySelector(".hero__frames");
  const frames = [...hero.querySelectorAll(".hero__frame")];
  const steps = [...hero.querySelectorAll(".hero__steps li")];
  const bar = hero.querySelector(".hero__bar i");
  const hint = hero.querySelector(".hero__hint");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || frames.length < 2) return;

  const last = frames.length - 1;
  let queued = false;
  const update = () => {
    queued = false;
    const rect = hero.getBoundingClientRect();
    const travel = hero.offsetHeight - stage.offsetHeight;
    const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 1;
    // posledních 12 % dráhy zůstane hotový plot, než scéna odjede
    const f = Math.min(1, p / 0.88) * last;
    frames.forEach((img, i) => {
      if (i === 0) return;
      img.style.opacity = Math.min(1, Math.max(0, f - (i - 1))).toFixed(3);
    });
    // pomalé „přiblížení“ – škálují se samotné snímky, rámeček zůstává (na mobilu má zaoblené rohy)
    const zoom = `scale(${(1.1 - 0.1 * p).toFixed(4)})`;
    frames.forEach((img) => { img.style.transform = zoom; });
    const current = Math.min(last, Math.round(f));
    steps.forEach((li, i) => {
      li.classList.toggle("is-active", i === current);
      li.classList.toggle("is-done", i < current);
    });
    if (bar) bar.style.transform = `scaleX(${(f / last).toFixed(4)})`;
    if (hint) hint.classList.toggle("is-hidden", p > 0.03);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();


/* ===== MINIBAGR: bagrování řízené scrollováním =====
   Pořadí snímků: rameno nahoře → kopání (původní foto) → lžíce plná hlíny → vysypání na hromadu.
   Snímek drží většinu úseku a jen krátce se prolne s dalším, aby rameno „necukalo“ přes sebe. */
(() => {
  const box = document.getElementById("dig");
  if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = [...box.querySelectorAll(".dig__frame")];
  if (frames.length < 2) return;
  box.classList.add("is-animated");
  const last = frames.length - 1;
  const smooth = (x) => x * x * (3 - 2 * x);
  let queued = false;
  const update = () => {
    queued = false;
    const r = box.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 = obrázek se právě vynořil dole, 1 = odjíždí nahoře
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
    const f = Math.min(1, Math.max(0, (p - 0.12) / 0.7)) * last;
    const i = Math.min(last, Math.floor(f));
    const frac = f - i;
    const blend = smooth(Math.min(1, Math.max(0, (frac - 0.65) / 0.35)));
    frames.forEach((img, k) => {
      let o = 0;
      if (k === i) o = 1;
      else if (k === i + 1) o = blend;
      img.style.opacity = o.toFixed(3);
      img.style.zIndex = k === i + 1 ? 2 : k === i ? 1 : 0;
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();
