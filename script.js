(() => {
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  // Year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile nav
  const nav = $("#site-nav");
  const toggle = $(".nav-toggle");
  const navLinks = $$("#site-nav .nav__link");

  function setNav(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("nav--open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.contains("nav--open");
      setNav(!isOpen);
    });

    navLinks.forEach(a => a.addEventListener("click", () => setNav(false)));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNav(false);
    });
  }

  // Smooth scroll w/ header offset
  const header = $(".header");
  const headerOffset = () => (header ? header.getBoundingClientRect().height : 0);

  function scrollToHash(hash) {
    const id = hash?.replace("#", "");
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const y = target.getBoundingClientRect().top + window.pageYOffset - headerOffset() - 10;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute("href");
    if (!hash || hash === "#") return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;

    e.preventDefault();
    history.pushState(null, "", hash);
    scrollToHash(hash);
  });

  // Active nav highlight
  const sections = ["about","classes","formats","portfolio","reviews","contacts"]
    .map(id => document.getElementById(id))
    .filter(Boolean);

  const linkById = new Map(
    navLinks
      .map(a => [a.getAttribute("href").slice(1), a])
      .filter(([id]) => !!id)
  );

  const spy = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach(a => a.classList.remove("is-active"));
      const link = linkById.get(id);
      if (link) link.classList.add("is-active");
    });
  }, { rootMargin: "-40% 0px -55% 0px", threshold: 0.01 });

  sections.forEach(s => spy.observe(s));

  // Reveal animations
  const revealEls = $$(".reveal");
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("is-visible");
        revealObs.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });

  revealEls.forEach(el => revealObs.observe(el));

  // Accordion
  const acc = $("[data-accordion]");
  if (acc) {

    $$(".acc-item", acc).forEach(item => {
      const btn = $(".acc-btn", item);
      const panel = $(".acc-panel", item);
      if (!btn || !panel) return;

      btn.addEventListener("click", () => {
        const expanded = btn.getAttribute("aria-expanded") === "true";

        // Close others (optional behaviour: single open)

        $$(".acc-item", acc).forEach(other => {
          const b = $(".acc-btn", other);
          const p = $(".acc-panel", other);
          if (!b || !p) return;
          b.setAttribute("aria-expanded", "false");
          p.hidden = true;
        });

        btn.setAttribute("aria-expanded", String(!expanded));
        panel.hidden = expanded;
      });
    });
  }

  // Copy to clipboard

  $$("[data-copy]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy") || "";
      if (!text) return;

      try {
        await navigator.clipboard.writeText(text);
        const old = btn.textContent;
        btn.textContent = "Скопировано";
        setTimeout(() => (btn.textContent = old), 1200);
      } catch {
        // Fallback
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    });
  });

  // Portfolio modal
  const modal = $("#workModal");
  const modalImg = $("#modalImg");
  const modalTitle = $("#modalTitle");
  const modalSubtitle = $("#modalSubtitle");
  const modalDetails = $("#modalDetails");
  let lastFocus = null;

  function openModal(data) {
    if (!modal) return;
    lastFocus = document.activeElement;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (modalImg) {
      modalImg.src = data.image || "";
      modalImg.alt = data.title ? `Фото: ${data.title}` : "Фото кейса";
    }
    if (modalTitle) modalTitle.textContent = data.title || "";
    if (modalSubtitle) modalSubtitle.textContent = data.subtitle || "";
    if (modalDetails) modalDetails.textContent = data.details || "";

    // Focus close button
    const closeBtn = $("[data-modal-close]", modal);
    closeBtn?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    if (modalImg) modalImg.src = "";
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }


  $$(".work").forEach(btn => {
    btn.addEventListener("click", () => {
      openModal({
        title: btn.dataset.title,
        subtitle: btn.dataset.subtitle,
        details: btn.dataset.details,
        image: btn.dataset.image
      });
    });
  });

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-modal-close]")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });
  }

  // Form validation (mock submit)
  const form = $("#contactForm");
  const status = $("#formStatus");

  function setError(name, message) {
    const el = document.querySelector(`[data-error-for="${name}"]`);
    if (el) el.textContent = message || "";
  }

  function validate(formData) {
    let ok = true;

    const name = (formData.get("name") || "").toString().trim();
    const contact = (formData.get("contact") || "").toString().trim();
    const message = (formData.get("message") || "").toString().trim();

    setError("name", "");
    setError("contact", "");
    setError("message", "");
    if (status) status.textContent = "";

    if (name.length < 2) { setError("name", "Введите имя (минимум 2 символа)."); ok = false; }
    if (contact.length < 3) { setError("contact", "Укажите телефон или username."); ok = false; }
    if (message.length < 8) { setError("message", "Напишите пару слов о запросе."); ok = false; }

    return ok;
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      if (!validate(fd)) return;

      // Mock sending
      const btn = form.querySelector('button[type="submit"]');
      const prev = btn?.textContent;
      if (btn) { btn.disabled = true; btn.textContent = "Отправляем…"; }

      await new Promise(r => setTimeout(r, 800));

      if (status) status.textContent = "Спасибо! Сообщение отправлено. Я скоро отвечу.";
      form.reset();

      if (btn) { btn.disabled = false; btn.textContent = prev || "Отправить"; }
    });
  }

})();