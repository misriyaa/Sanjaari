/* ==========================================================================
   SANJAARI — Shared JavaScript (navigation, reveal, filters, currency, forms)
   Zero dependencies, progressive enhancement
   ========================================================================== */

(function () {
  "use strict";

  // Enable progressive-enhancement scroll reveal styles
  document.documentElement.classList.add("js-anim");

  // ------------------------------------------------------------------------
  // 1. Sticky header scroll state
  // ------------------------------------------------------------------------
  const header = document.querySelector(".site-header");
  if (header) {
    const syncHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  // ------------------------------------------------------------------------
  // 2. Mobile navigation drawer & accessible dropdown
  // ------------------------------------------------------------------------
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.querySelector(".nav-menu");
  const dropdowns = document.querySelectorAll(".nav-dropdown");

  const closeAllDropdowns = (except) => {
    dropdowns.forEach((dd) => {
      if (dd !== except) {
        dd.classList.remove("is-open");
        const trigger = dd.querySelector(".dropdown-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      }
    });
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const open = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      if (!open) closeAllDropdowns();
    });

    // Close menu when clicking a normal nav link on mobile
    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 960) {
          navMenu.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
          closeAllDropdowns();
        }
      });
    });
  }

  dropdowns.forEach((dd) => {
    const trigger = dd.querySelector(".dropdown-trigger");
    if (!trigger) return;
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !dd.classList.contains("is-open");
      closeAllDropdowns(dd);
      dd.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".nav-dropdown")) {
      closeAllDropdowns();
    }
    if (
      navMenu &&
      navToggle &&
      navMenu.classList.contains("is-open") &&
      !e.target.closest(".site-header")
    ) {
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns();
      if (navMenu && navToggle && navMenu.classList.contains("is-open")) {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.focus();
      }
    }
  });

  // ------------------------------------------------------------------------
  // 3. Scroll reveal (IntersectionObserver with reduced-motion fallback)
  // ------------------------------------------------------------------------
  const reveals = document.querySelectorAll(".reveal");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -10px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
  }

  // ------------------------------------------------------------------------
  // 4. Pricing page: Category filter & Currency switcher
  // ------------------------------------------------------------------------
  const filterBtns = document.querySelectorAll(".filter-btn[data-filter]");
  const packageCards = document.querySelectorAll(".package-card[data-category]");

  if (filterBtns.length && packageCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        packageCards.forEach((card) => {
          const show = filter === "all" || card.dataset.category === filter;
          card.classList.toggle("is-hidden", !show);
        });
      });
    });

    // Honor hash navigation (e.g. pricing.html#adventure)
    const hashFilter = window.location.hash.replace("#", "").toLowerCase();
    if (["adventure", "culture", "relaxation", "signature"].includes(hashFilter)) {
      const targetBtn = document.querySelector(`.filter-btn[data-filter="${hashFilter}"]`);
      if (targetBtn) targetBtn.click();
    }
  }

  const currencyBtns = document.querySelectorAll(".currency-btn[data-currency]");
  const priceEls = document.querySelectorAll("[data-price-usd]");
  const RATES = {
    USD: { symbol: "$", rate: 1 },
    EUR: { symbol: "€", rate: 0.92 },
    INR: { symbol: "₹", rate: 84 },
  };

  if (currencyBtns.length && priceEls.length) {
    const formatPrice = (usd, code) => {
      const { symbol, rate } = RATES[code] || RATES.USD;
      const converted = Math.round((Number(usd) * rate) / (code === "INR" ? 10 : 1)) * (code === "INR" ? 10 : 1);
      return symbol + converted.toLocaleString("en-US");
    };

    currencyBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.currency;
        currencyBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        priceEls.forEach((el) => {
          const prefix = el.dataset.pricePrefix || "";
          el.textContent = prefix + formatPrice(el.dataset.priceUsd, code);
        });
      });
    });
  }

  // ------------------------------------------------------------------------
  // 5. Contact / Inquiry form pre-selection & validation
  // ------------------------------------------------------------------------
  const params = new URLSearchParams(window.location.search);
  const requestedPkg = params.get("package");
  if (requestedPkg) {
    const pkgSelect = document.querySelector("select[name='package']");
    if (pkgSelect) {
      const match = Array.from(pkgSelect.options).find(
        (opt) => opt.value.toLowerCase() === requestedPkg.toLowerCase()
      );
      if (match) pkgSelect.value = match.value;
    }
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  document.querySelectorAll("form.js-inquiry-form").forEach((form) => {
    const feedback = form.querySelector(".form-feedback");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let valid = true;

      form.querySelectorAll(".form-field").forEach((field) => {
        field.classList.remove("has-error");
        const err = field.querySelector(".field-error");
        if (err) err.textContent = "";
      });

      const firstName = form.querySelector("[name='firstName']");
      const email = form.querySelector("[name='email']");
      const message = form.querySelector("[name='message']");

      const markError = (input, text) => {
        valid = false;
        const field = input.closest(".form-field");
        if (field) {
          field.classList.add("has-error");
          const err = field.querySelector(".field-error");
          if (err) err.textContent = text;
        }
      };

      if (firstName && !firstName.value.trim()) {
        markError(firstName, "Please enter your name.");
      }

      if (email && !emailPattern.test(email.value.trim())) {
        markError(email, "Please enter a valid email address.");
      }

      if (message && message.value.trim().length < 10) {
        markError(message, "Please share a few words about your trip (at least 10 characters).");
      }

      if (!valid) {
        if (feedback) {
          feedback.className = "form-feedback is-visible is-error";
          feedback.textContent = "Please check the highlighted fields before sending your inquiry.";
        }
        return;
      }

      const refId = "SNJ-" + Math.floor(100000 + Math.random() * 900000);
      const selectedPkg = form.querySelector("[name='package']");
      const pkgText = selectedPkg && selectedPkg.value ? ` for "${selectedPkg.value}"` : "";

      if (feedback) {
        feedback.className = "form-feedback is-visible is-success";
        feedback.textContent = "";

        const leadStrong = document.createElement("strong");
        leadStrong.textContent = `Thank you, ${firstName ? firstName.value.trim() : "traveler"}!`;
        feedback.appendChild(leadStrong);

        feedback.appendChild(document.createTextNode(` Your inquiry${pkgText} has been prepared (Reference: `));
        const refStrong = document.createElement("strong");
        refStrong.textContent = refId;
        feedback.appendChild(refStrong);

        feedback.appendChild(document.createTextNode("). Note: this is a static demo form — to reach us directly, email "));
        const mailLink = document.createElement("a");
        mailLink.href = "mailto:info@sanjaari.com";
        mailLink.style.textDecoration = "underline";
        mailLink.textContent = "info@sanjaari.com";
        feedback.appendChild(mailLink);
        feedback.appendChild(document.createTextNode("."));
      }

      form.reset();
    });
  });

  // ------------------------------------------------------------------------
  // 6. Newsletter form validation
  // ------------------------------------------------------------------------
  document.querySelectorAll("form.js-newsletter-form").forEach((form) => {
    const input = form.querySelector("input[type='email']");
    const msg = form.querySelector(".newsletter-msg");
    if (!input || !msg) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!emailPattern.test(input.value.trim())) {
        msg.textContent = "Please enter a valid email address to subscribe.";
        input.focus();
        return;
      }
      msg.textContent = "Welcome to Sanjaari — seasonal Bali notes are on their way (demo confirmation).";
      form.reset();
    });
  });

  // ------------------------------------------------------------------------
  // 7. Dynamic current year fallback
  // ------------------------------------------------------------------------
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
