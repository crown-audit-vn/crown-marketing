(function () {
  const SITE = window.CROWN_LIBRARY || {};
  const norm = (s) =>
    (s || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase();

  /* Reading preferences */
  const prefKey = "crown-library-prefs";
  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(prefKey) || "{}");
    } catch {
      return {};
    }
  }
  function savePrefs(p) {
    localStorage.setItem(prefKey, JSON.stringify(p));
  }
  const prefs = loadPrefs();
  if (prefs.theme) document.body.classList.add("theme-" + prefs.theme);
  if (prefs.font === "serif") document.body.classList.add("font-serif");
  if (prefs.size) document.documentElement.style.setProperty("--font-size", prefs.size + "px");

  document.querySelectorAll("[data-reading]").forEach((btn) => {
    const k = btn.dataset.reading;
  const val = btn.dataset.value;
    if (k === "size" && prefs.size === val) btn.setAttribute("aria-pressed", "true");
    if (k === "font" && prefs.font === val) btn.setAttribute("aria-pressed", "true");
    if (k === "theme" && prefs.theme === val) btn.setAttribute("aria-pressed", "true");
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(`[data-reading="${k}"]`)
        .forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      if (k === "size") {
        prefs.size = Number(val);
        document.documentElement.style.setProperty("--font-size", val + "px");
      }
      if (k === "font") {
        prefs.font = val;
        document.body.classList.toggle("font-serif", val === "serif");
      }
      if (k === "theme") {
        document.body.classList.remove("theme-sepia", "theme-dark");
        if (val !== "light") document.body.classList.add("theme-" + val);
        prefs.theme = val === "light" ? null : val;
      }
      savePrefs(prefs);
    });
  });

  /* Mobile drawers */
  const side = document.getElementById("navSidebar");
  const toc = document.getElementById("tocSidebar");
  document.querySelectorAll("[data-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.drawer;
      if (t === "nav") side?.classList.toggle("open");
      if (t === "toc") toc?.classList.toggle("open");
    });
  });

  /* Ecosystem menu */
  const ecoBtn = document.getElementById("ecoBtn");
  const ecoMenu = document.getElementById("ecoMenu");
  ecoBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    ecoMenu?.classList.toggle("open");
  });
  document.addEventListener("click", () => ecoMenu?.classList.remove("open"));

  /* Copy link to heading */
  document.querySelectorAll(".doc-body h2[id], .doc-body h3[id], .doc-body h4[id]").forEach((h) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "copy-link-btn";
    b.textContent = "🔗";
    b.title = "Sao chép liên kết";
    b.addEventListener("click", () => {
      const url = location.origin + location.pathname + "#" + h.id;
      navigator.clipboard?.writeText(url);
    });
    h.appendChild(b);
  });

  /* TOC scroll spy */
  const tocLinks = [...document.querySelectorAll("#onPageToc a[href^='#']")];
  if (tocLinks.length) {
    const ids = tocLinks.map((a) => a.getAttribute("href").slice(1)).filter(Boolean);
    const targets = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!vis[0]) return;
        const id = vis[0].target.id;
        tocLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.25, 0.5] }
    );
    targets.forEach((t) => obs.observe(t));
  }

  /* Anchor highlight on load */
  if (location.hash) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) {
      el.classList.add("ref-highlight");
      setTimeout(() => el.classList.remove("ref-highlight"), 2500);
    }
  }

  /* Glossary */
  const terms = SITE.glossaryTerms || {};
  const pop = document.getElementById("termPopover");
  function hidePop() {
    pop?.classList.remove("open");
  }
  function showTerm(termId, anchor) {
    const t = terms[termId];
    if (!t || !pop) return;
    pop.innerHTML =
      "<h4>" +
      escapeHtml(t.term) +
      "</h4><p>" +
      escapeHtml((t.definitions && t.definitions[0]?.definition) || "") +
      "</p><p><a href=\"" +
      escapeHtml(t.href || "#") +
      "\">Xem đầy đủ trong thuật ngữ →</a></p>";
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.min(r.left, window.innerWidth - 380) + "px";
    pop.style.top = r.bottom + 8 + "px";
    pop.classList.add("open");
  }
  document.querySelectorAll(".term-ref,[data-term]").forEach((el) => {
    const id = el.dataset.term;
    if (!id) return;
    el.style.cursor = "help";
    el.addEventListener("mouseenter", () => showTerm(id, el));
    el.addEventListener("mouseleave", () => setTimeout(hidePop, 200));
    el.addEventListener("click", (e) => {
      e.preventDefault();
      showTerm(id, el);
    });
  });
  document.addEventListener("click", (e) => {
    if (pop && !pop.contains(e.target)) hidePop();
  });

  /* BCTC line drawer */
  const lineMap = SITE.bctcLines || {};
  const drawer = document.getElementById("bctcDrawer");
  const backdrop = document.getElementById("bctcBackdrop");
  function closeDrawer() {
    drawer?.classList.remove("open");
    backdrop?.classList.remove("open");
  }
  function openLine(code) {
    const item = lineMap[code];
    if (!item || !drawer) return;
    drawer.innerHTML =
      '<button type="button" class="bctc-drawer-close" aria-label="Đóng">✕</button>' +
      "<h3>Mã số " +
      escapeHtml(code) +
      " — " +
      escapeHtml(item.label || "") +
      "</h3>" +
      (item.formulaHtml || "") +
      (item.guidanceHtml || "") +
      (item.accountsHtml || "");
    drawer.querySelector(".bctc-drawer-close")?.addEventListener("click", closeDrawer);
    drawer.classList.add("open");
    backdrop?.classList.add("open");
  }
  backdrop?.addEventListener("click", closeDrawer);
  document.querySelectorAll(".bctc-line-link,[data-line].bctc-line-link").forEach((a) => {
    a.addEventListener("click", (e) => {
      const code = a.dataset.line;
      if (lineMap[code]) {
        e.preventDefault();
        openLine(code);
      }
    });
  });
  if (location.hash.startsWith("#pp-ms-")) {
    const code = location.hash.replace("#pp-ms-", "");
    if (lineMap[code]) openLine(code);
  }

  /* Search */
  const overlay = document.getElementById("searchOverlay");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  let searchBundles = {};
  let searchLoaded = new Set();

  async function loadSection(id) {
    if (searchLoaded.has(id)) return;
    const url = "/assets/search/" + id + ".json";
    const res = await fetch(url);
    if (res.ok) {
      searchBundles[id] = await res.json();
      searchLoaded.add(id);
    }
  }

  async function ensureSearch() {
    const manifest = SITE.searchManifest || { sections: [] };
    await Promise.all(manifest.sections.map((s) => loadSection(s.id)));
  }

  function openSearch() {
    overlay?.classList.add("open");
    searchInput?.focus();
    ensureSearch();
  }
  function closeSearch() {
    overlay?.classList.remove("open");
  }
  document.getElementById("searchOpenBtn")?.addEventListener("click", openSearch);
  document.getElementById("searchCloseBtn")?.addEventListener("click", closeSearch);
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) closeSearch();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "k") {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "/" && !/input|textarea/i.test(document.activeElement?.tagName || "")) {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "Escape") {
      closeSearch();
      closeDrawer();
    }
  });

  searchInput?.addEventListener("input", () => {
    const q = norm(searchInput.value.trim());
    if (!q || q.length < 2) {
      searchResults.innerHTML = "<p class=\"muted\" style=\"padding:12px\">Nhập ít nhất 2 ký tự…</p>";
      return;
    }
    const hits = [];
    for (const items of Object.values(searchBundles)) {
      for (const it of items) {
        if (norm(it.t + " " + (it.k || "") + " " + (it.s || "")).includes(q)) hits.push(it);
        if (hits.length >= 40) break;
      }
      if (hits.length >= 40) break;
    }
    searchResults.innerHTML = hits.length
      ? hits
          .map(
            (h) =>
              '<a href="' +
              escapeHtml(h.u) +
              '"><strong>' +
              escapeHtml(h.t) +
              "</strong><div class=\"meta\">" +
              escapeHtml(h.s || "") +
              "</div></a>"
          )
          .join("")
      : "<p style=\"padding:12px\">Không có kết quả.</p>";
  });

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();