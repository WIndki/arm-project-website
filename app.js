"use strict";

(function () {
  // Global Lucide icon renderer helper
  window.refreshIcons = function () {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  };

  // Lucide icon hydration & sliding indicator sync on load
  window.addEventListener("load", () => {
    window.refreshIcons();
    window.syncAllSlidingControls();
  });

  // 1. Apple-Style Sliding Indicator Controller for all Tabs & Segmented Controls
  const slidingControllers = [];

  window.syncAllSlidingControls = function () {
    slidingControllers.forEach(fn => fn());
  };

  function setupSlidingControl(host, isUnderline) {
    if (!host || host.dataset.slideInit) return;
    host.dataset.slideInit = "1";
    host.classList.add("slide-host");

    const thumb = document.createElement("span");
    thumb.className = "slide-thumb";
    thumb.setAttribute("aria-hidden", "true");
    host.prepend(thumb);

    function positionThumb(instant) {
      const active = host.querySelector("button.active");
      if (!active || active.offsetWidth === 0) return;
      if (instant) thumb.style.transition = "none";
      const x = active.offsetLeft;
      const y = active.offsetTop;
      thumb.style.width = active.offsetWidth + "px";
      if (isUnderline) {
        thumb.style.transform = `translate3d(${x}px, 0, 0)`;
      } else {
        thumb.style.height = active.offsetHeight + "px";
        thumb.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      if (instant) {
        void thumb.offsetWidth;
        thumb.style.transition = "";
      }
    }

    host.addEventListener("click", e => {
      if (e.target.closest("button")) {
        requestAnimationFrame(() => positionThumb(false));
      }
    });

    slidingControllers.push(() => positionThumb(false));
    requestAnimationFrame(() => positionThumb(true));
  }

  function initAllSlidingControls() {
    document.querySelectorAll(".seg-control, .filter-pills, .mode-switch").forEach(el => setupSlidingControl(el, false));
    document.querySelectorAll(".deep-tabs, .code-tabs").forEach(el => setupSlidingControl(el, true));
  }

  initAllSlidingControls();
  window.addEventListener("resize", () => window.syncAllSlidingControls());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => window.syncAllSlidingControls());
  }

  // 2. Scroll-Triggered Chart Reveal + Smooth Replay on User Switch
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealedStages = new WeakSet();

  const chartIO = (!reduceMotion && "IntersectionObserver" in window)
    ? new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (!e.isIntersecting) return;
          revealedStages.add(e.target);
          e.target.classList.add("is-animated");
          chartIO.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 })
    : null;

  window.prepareStageMotion = function (stageEl, forceReplay) {
    if (!stageEl) return;
    if (reduceMotion) {
      stageEl.classList.add("is-animated");
      return;
    }
    if (forceReplay) {
      revealedStages.add(stageEl);
      stageEl.classList.remove("is-animated");
      void stageEl.offsetWidth;
      stageEl.classList.add("is-animated");
      return;
    }
    if (revealedStages.has(stageEl)) {
      stageEl.classList.add("is-animated");
      return;
    }
    if (chartIO) {
      chartIO.observe(stageEl);
    } else {
      stageEl.classList.add("is-animated");
    }
  };

  // 3. Reading Progress Hairline
  const progressEl = document.getElementById("scroll-progress");
  function syncScrollProgress() {
    if (!progressEl) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    progressEl.style.width = pct.toFixed(2) + "%";
  }
  syncScrollProgress();
  window.addEventListener("scroll", syncScrollProgress, { passive: true });
  window.addEventListener("resize", syncScrollProgress, { passive: true });

  // 4. Theme toggle
  const root = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const themeIconWrap = document.getElementById("theme-icon-wrap");

  function syncThemeUI() {
    const isDark = root.dataset.theme === "dark";
    if (themeLabel) themeLabel.textContent = isDark ? "Light" : "Dark";
    if (themeIconWrap) themeIconWrap.innerHTML = `<i data-lucide="${isDark ? "sun" : "moon"}" class="ic sm"></i>`;
    window.refreshIcons();
    themeBtn?.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  }
  syncThemeUI();

  themeBtn?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("arm-theme", root.dataset.theme); } catch (_) {}
    syncThemeUI();
    window.dispatchEvent(new CustomEvent("themechange", { detail: root.dataset.theme }));
  });

  // 5. Scroll-Spy
  const navLinks = [...document.querySelectorAll("#hud-nav a[href^='#']")];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const visible = new Set();
    const updateActive = () => {
      const atBottom = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 4;
      const active = atBottom ? sections[sections.length - 1] : sections.filter(s => visible.has(s.id)).pop();
      navLinks.forEach(a => a.classList.toggle("is-active", !!active && a.getAttribute("href") === "#" + active.id));
    };
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id));
      updateActive();
    }, { rootMargin: "-18% 0px -64% 0px" });
    sections.forEach(s => spy.observe(s));
  }

  // 6. Mobile navigation drawer
  const menuBtn = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  menuBtn?.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", String(!open));
    if (drawer) drawer.hidden = open;
  });
  drawer?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      menuBtn?.setAttribute("aria-expanded", "false");
      drawer.hidden = true;
    });
  });

  // 7. Scroll reveal + KPI count-up
  const rvItems = [...document.querySelectorAll(".rv:not(.in)")];
  if (reduceMotion || !("IntersectionObserver" in window)) {
    rvItems.forEach(el => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    rvItems.forEach(el => io.observe(el));
  }

  const counters = [...document.querySelectorAll(".count-up")];
  if (!reduceMotion && counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const node = e.target;
        cio.unobserve(node);
        const target = parseFloat(node.dataset.target);
        const prefix = node.dataset.prefix || "";
        const suffix = node.dataset.suffix || "";
        const dec = node.dataset.decimals ? Number(node.dataset.decimals) : 1;
        const dur = 950;
        const t0 = performance.now();
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          node.textContent = prefix + (target * eased).toFixed(dec) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    counters.forEach(c => cio.observe(c));
  }

  // 8. Toast & Paper placeholder
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 2600);
  }

  document.getElementById("paper-placeholder-btn")?.addEventListener("click", () => {
    showToast("Paper PDF / arXiv link coming soon (KDD 2027).");
  });

  // 9. Code tabs (with smooth cross-fade) & Copy
  const codeSnippets = {
    setup: {
      lang: "SHELL · CLONE ARM-FRAMEWORK",
      code: `git clone https://github.com/WIndki/ARM-Framework.git
cd ARM-Framework

# Training-Free · Off-the-shelf backbones
# Benchmarks: LoCoMo | LongMemEval-S | LongMemEval-M | AgentMemoryBench`
    },
    loop: {
      lang: "ARM · RUNTIME PIPELINE",
      code: `1. Reasoner  : Solve user prompt using compact Working Memory + semantic updates
2. Harness   : Record user prompt and Reasoner reply into Level 1 Trajectory
3. Memorizer : Compress new trajectories into Episodic & Semantic Memory in background
4. Harness   : Verify every source link deterministically (reject and regenerate on error)
5. Harness   : Synchronize only changed Semantic Memory entries back to Reasoner`
    }
  };

  const codeLang = document.getElementById("code-lang");
  const codeContent = document.getElementById("code-content");
  function setCodeTab(key, animate) {
    const item = codeSnippets[key];
    if (!item || !codeContent) return;
    if (codeLang) codeLang.textContent = item.lang;
    codeContent.textContent = item.code;
    if (animate) {
      codeContent.parentElement.classList.remove("panel-anim");
      void codeContent.parentElement.offsetWidth;
      codeContent.parentElement.classList.add("panel-anim");
    }
    document.querySelectorAll("#code-tabs .ctab").forEach(b => {
      const on = b.dataset.ctab === key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
  }
  setCodeTab("setup", false);
  document.querySelectorAll("#code-tabs .ctab").forEach(b => {
    b.addEventListener("click", () => setCodeTab(b.dataset.ctab, true));
  });

  document.querySelectorAll(".copy-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        showToast("Copied to clipboard.");
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = target.textContent;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        showToast("Copied to clipboard.");
      }
    });
  });
})();
