// Community Church — interactions
(() => {
  const doc = document.documentElement;
  doc.classList.remove("no-js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- header shadow + mobile nav ---------- */
  const header = document.querySelector("[data-header]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const onScrollHeader = () => header && header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();
  toggle?.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal, .photo");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- hero parallax: mouse on computers, scroll on phones ---------- */
  const layers = document.querySelectorAll("[data-depth]");
  if (layers.length && !reduceMotion) {
    const setLayers = (dx, dy) => layers.forEach((el) => {
      const d = parseFloat(el.dataset.depth);
      el.style.setProperty("--x", `${(dx * d).toFixed(1)}px`);
      el.style.setProperty("--y", `${(dy * d).toFixed(1)}px`);
    });
    if (finePointer) {
      let raf = 0;
      window.addEventListener("pointermove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const dx = (e.clientX / window.innerWidth - 0.5) * -60;
          const dy = (e.clientY / window.innerHeight - 0.5) * -60;
          setLayers(dx, dy + window.scrollY * -0.15);
        });
      }, { passive: true });
    } else {
      window.addEventListener("scroll", () => {
        const y = window.scrollY;
        setLayers(Math.sin(y / 180) * 12, y * -0.35);
      }, { passive: true });
    }
  }

  /* ---------- slow background drift inside sections ---------- */
  const bgs = document.querySelectorAll("[data-parallax]");
  if (bgs.length && !reduceMotion) {
    const drift = () => bgs.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      const off = (r.top + r.height / 2 - window.innerHeight / 2) * -0.12;
      el.style.setProperty("--y", `${off.toFixed(1)}px`);
    });
    window.addEventListener("scroll", () => requestAnimationFrame(drift), { passive: true });
    drift();
  }

  /* ---------- tilt cards toward the cursor ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(py * -10).toFixed(2)}deg`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------- waves that morph as you scroll ---------- */
  const waves = document.querySelectorAll("[data-wave]");
  if (waves.length && !reduceMotion) {
    const draw = () => {
      waves.forEach((p, i) => {
        const r = p.ownerSVGElement.getBoundingClientRect();
        const t = (r.top / window.innerHeight) * Math.PI + i;
        const a = 40 + Math.sin(t) * 30;
        const b = 40 - Math.sin(t) * 30;
        p.setAttribute("d", `M0,40 C360,${a.toFixed(1)} 1080,${b.toFixed(1)} 1440,40 L1440,80 L0,80 Z`);
      });
    };
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { draw(); ticking = false; });
    }, { passive: true });
    draw();
  }

  /* ---------- launcher ---------- */
  const launcher = document.querySelector("[data-launcher]");
  if (launcher) {
    const btn = launcher.querySelector("[data-launcher-button]");
    const panel = launcher.querySelector("[data-launcher-panel]");
    const bubble = launcher.querySelector("[data-launcher-bubble]");
    const scrim = launcher.querySelector("[data-launcher-scrim]");
    const seenKey = "cc-launcher-seen";
    let seen = false;
    try { seen = localStorage.getItem(seenKey) === "1"; } catch {}

    const setOpen = (open) => {
      launcher.classList.toggle("open", open);
      launcher.classList.remove("bubble");
      btn.setAttribute("aria-expanded", String(open));
      if (open) { panel.hidden = false; requestAnimationFrame(() => launcher.classList.add("open")); }
      else { setTimeout(() => { if (!launcher.classList.contains("open")) panel.hidden = true; }, 450); }
      try { localStorage.setItem(seenKey, "1"); } catch {}
    };
    btn.addEventListener("click", () => setOpen(!launcher.classList.contains("open")));
    bubble.addEventListener("click", () => setOpen(true));
    scrim?.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && launcher.classList.contains("open")) { setOpen(false); btn.focus(); } });
    document.addEventListener("click", (e) => { if (launcher.classList.contains("open") && !launcher.contains(e.target)) setOpen(false); });

    // Spring in after a few seconds. First-time visitors also get the bubble once.
    setTimeout(() => {
      launcher.classList.add("ready");
      if (!seen) {
        setTimeout(() => launcher.classList.add("bubble"), 700);
        setTimeout(() => launcher.classList.remove("bubble"), 6500);
        try { localStorage.setItem(seenKey, "1"); } catch {}
      }
    }, seen ? 800 : 4000);

    // Gentle breathing pulse every so often while idle.
    if (!reduceMotion) {
      setInterval(() => {
        if (launcher.classList.contains("open") || document.hidden) return;
        launcher.classList.remove("breathe"); void launcher.offsetWidth; launcher.classList.add("breathe");
      }, 22000);
      // Nudge when the visitor scrolls back to the top.
      let wasDown = false;
      window.addEventListener("scroll", () => {
        if (window.scrollY > 600) wasDown = true;
        else if (wasDown && window.scrollY < 80 && !launcher.classList.contains("open")) {
          wasDown = false;
          launcher.classList.remove("nudge"); void launcher.offsetWidth; launcher.classList.add("nudge");
        }
      }, { passive: true });
    }
  }

  /* ---------- easter egg: click the logo 5 times ---------- */
  const logo = document.querySelector("[data-logo]");
  let clicks = 0, timer;
  logo?.addEventListener("click", (e) => {
    clicks++;
    clearTimeout(timer);
    timer = setTimeout(() => (clicks = 0), 1200);
    if (clicks >= 3) e.preventDefault();
    if (clicks === 5) { clicks = 0; confetti(); }
  });
  function confetti() {
    if (reduceMotion) return;
    const colors = ["#FF5233", "#282828", "#E4E0D6", "#26382B", "#FFFFFF"];
    for (let i = 0; i < 120; i++) {
      const c = document.createElement("span");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dx", (Math.random() * 200 - 100).toFixed(0) + "px");
      c.style.setProperty("--rot", (Math.random() * 1080).toFixed(0) + "deg");
      c.style.animationDuration = (2 + Math.random() * 2).toFixed(2) + "s";
      c.style.animationDelay = (Math.random() * 0.4).toFixed(2) + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4600);
    }
  }

  /* ---------- click-to-play video (keeps pages fast) ---------- */
  document.querySelectorAll("[data-youtube]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.youtube;
      if (!id) return;
      el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    });
  });
})();
