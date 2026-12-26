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

  function bindDropdown(btnId, menuId) {
    const btn = document.getElementById(btnId);
    const menu = document.getElementById(menuId);
    btn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = menu?.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu?.addEventListener("click", (e) => e.stopPropagation());
  }
  bindDropdown("ecoBtn", "ecoMenu");
  bindDropdown("catBtn", "catMenu");
  document.addEventListener("click", () => {
    document.getElementById("ecoMenu")?.classList.remove("open");
    document.getElementById("catBtn")?.setAttribute("aria-expanded", "false");
    document.getElementById("catMenu")?.classList.remove("open");
  });

  /* Nav tree filter */
  const navFilter = document.getElementById("navFilter");
  const navTree = document.getElementById("navTree");
  function applyNavFilter() {
    const q = norm(navFilter?.value || "");
  if (!navTree) return;
    navTree.querySelectorAll("a").forEach((a) => {
      const t = norm(a.textContent);
      const show = !q || t.includes(q);
      a.style.display = show ? "" : "none";
      if (show && q) {
        let el = a.parentElement;
        while (el && el !== navTree) {
          if (el.tagName === "DETAILS") el.open = true;
          el = el.parentElement;
        }
      }
    });
    navTree.querySelectorAll("details").forEach((d) => {
      const links = [...d.querySelectorAll("a")];
      const anyVisible = links.some((a) => a.style.display !== "none");
      d.style.display = !q || anyVisible ? "" : "none";
    });
  }
  navFilter?.addEventListener("input", applyNavFilter);

  document.getElementById("navExpandAll")?.addEventListener("click", () => {
    navTree?.querySelectorAll("details").forEach((d) => {
      d.open = true;
    });
  });
  document.getElementById("navCollapseAll")?.addEventListener("click", () => {
    navTree?.querySelectorAll("details").forEach((d) => {
      d.open = false;
    });
  });

  /* Account explorer filters */
  const accountFilter = document.getElementById("accountFilter");
  const accountLoai = document.getElementById("accountLoaiFilter");
  const accountNav = document.getElementById("accountNav");
  function applyAccountFilter() {
    const q = norm(accountFilter?.value || "");
    const loai = accountLoai?.value || "";
    accountNav?.querySelectorAll(".account-nav-item").forEach((a) => {
      const text = norm(a.textContent);
      const matchLoai = !loai || a.dataset.loai === loai;
      const matchQ = !q || text.includes(q) || norm(a.dataset.code).includes(q);
      a.style.display = matchLoai && matchQ ? "" : "none";
    });
  }
  accountFilter?.addEventListener("input", applyAccountFilter);
  accountLoai?.addEventListener("change", applyAccountFilter);

  /* Chart of accounts table (Phụ lục II) */
  const coaSearch = document.getElementById("coaSearch");
  const coaLoai = document.getElementById("coaLoai");
  function applyCoaFilter() {
    const q = norm(coaSearch?.value || "");
    const loai = coaLoai?.value || "";
    document.querySelectorAll(".coa-row").forEach((tr) => {
      const text = norm(tr.textContent);
      const matchLoai = !loai || tr.dataset.loai === loai;
      const matchQ = !q || text.includes(q) || norm(tr.dataset.code).includes(q);
      tr.style.display = matchLoai && matchQ ? "" : "none";
    });
  }
  coaSearch?.addEventListener("input", applyCoaFilter);
  coaLoai?.addEventListener("change", applyCoaFilter);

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

  if (location.hash) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) {
      el.classList.add("ref-highlight");
      setTimeout(() => el.classList.remove("ref-highlight"), 2500);
    }
  }

  /* Glossary popover (terms lazy-loaded) */
  /** @type {Record<string, object> | null} */
  let terms = SITE.glossaryTerms || null;
  let termsLoading = null;
  async function ensureGlossaryTerms() {
    if (terms) return terms;
    if (!termsLoading) {
      termsLoading = fetch("/assets/glossary/terms.json")
        .then((r) => r.json())
        .then((data) => {
          terms = data;
          SITE.glossaryTerms = data;
          return data;
        })
        .catch(() => ({}));
    }
    return termsLoading;
  }
  const pop = document.getElementById("termPopover");
  let popHideTimer = null;
  function hidePop() {
    pop?.classList.remove("open");
  }
  async function showTerm(termId, anchor) {
    await ensureGlossaryTerms();
    const t = terms?.[termId];
    if (!t || !pop) return;
    if (popHideTimer) {
      clearTimeout(popHideTimer);
      popHideTimer = null;
    }
    pop.innerHTML =
      "<h4>" +
      escapeHtml(t.term) +
      "</h4><p>" +
      escapeHtml((t.definitions && t.definitions[0]?.definition) || "") +
      "</p><p><a href=\"" +
      escapeHtml(t.href || "#") +
      "\">Xem đầy đủ trong thuật ngữ →</a></p>";
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.min(Math.max(8, r.left), window.innerWidth - 380) + "px";
    pop.style.top = r.bottom + 8 + "px";
    pop.classList.add("open");
  }
  document.querySelectorAll(".term-ref,[data-term]").forEach((el) => {
    const id = el.dataset.term;
    if (!id) return;
    el.style.cursor = "help";
    el.addEventListener("mouseenter", () => {
      void showTerm(id, el);
    });
    el.addEventListener("mouseleave", () => {
      popHideTimer = setTimeout(hidePop, 280);
    });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      void showTerm(id, el);
    });
  });
  pop?.addEventListener("mouseenter", () => {
    if (popHideTimer) {
      clearTimeout(popHideTimer);
      popHideTimer = null;
    }
  });
  pop?.addEventListener("mouseleave", () => {
    popHideTimer = setTimeout(hidePop, 200);
  });
  document.addEventListener("click", (e) => {
    if (pop?.classList.contains("open") && !pop.contains(e.target)) {
      const onTerm = e.target.closest?.("[data-term],.term-ref");
      if (!onTerm) hidePop();
    }
  });

  /* BCTC line drawer */
  /** @type {Record<string, object>} */
  let lineMap = SITE.bctcLines || {};
  const drawer = document.getElementById("bctcDrawer") || document.getElementById("bpanel");
  const backdrop = document.getElementById("bctcBackdrop");
  let bctcBound = false;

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
    drawer.querySelectorAll("a[href^='#ms-']").forEach((a) => {
      a.addEventListener("click", (ev) => {
        const codeInner = a.getAttribute("href")?.replace("#ms-", "");
        if (codeInner && lineMap[codeInner]) {
          ev.preventDefault();
          openLine(codeInner);
        }
      });
    });
    drawer.classList.add("open");
    backdrop?.classList.add("open");
  }

  function bindBctcUi() {
    if (bctcBound) return;
    bctcBound = true;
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
    document.querySelectorAll("tr[data-line]").forEach((row) => {
      const code = row.getAttribute("data-line");
      if (!lineMap[code]) return;
      row.style.cursor = "pointer";
      row.addEventListener("click", (e) => {
        if (e.target.closest("a.tk-chip,.coa-account-link")) return;
        if (e.target.closest("a.bctc-line-link")) return;
        openLine(code);
      });
    });
    if (location.hash.startsWith("#pp-ms-")) {
      const code = location.hash.replace("#pp-ms-", "");
      if (lineMap[code]) openLine(code);
    }
  }

  const bctcLinesUrl = document.body.dataset.bctcLines;
  if (bctcLinesUrl) {
    fetch(bctcLinesUrl)
      .then((r) => r.json())
      .then((data) => {
        lineMap = data;
        SITE.bctcLines = data;
        bindBctcUi();
      })
      .catch(() => bindBctcUi());
  } else {
    bindBctcUi();
  }

  /* Search */
  const overlay = document.getElementById("searchOverlay") || document.getElementById("kvn-search-dialog");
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
    if (overlay?.showModal) {
      overlay.showModal();
    } else {
      overlay?.classList.add("open");
    }
    searchInput?.focus();
    ensureSearch();
  }
  function closeSearch() {
    if (overlay?.close) overlay.close();
    else overlay?.classList.remove("open");
  }
  document.getElementById("searchOpenBtn")?.addEventListener("click", openSearch);
  document.getElementById("searchTrigger")?.addEventListener("click", (e) => {
    if (e.target.tagName !== "INPUT") openSearch();
  });
  document.querySelector(".hero .big input")?.addEventListener("focus", openSearch);
  document.getElementById("searchCloseBtn")?.addEventListener("click", closeSearch);
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) closeSearch();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "k") {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) {
      e.preventDefault();
      openSearch();
    }
    if (e.key === "Escape") {
      closeSearch();
      closeDrawer();
      hidePop();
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

  /* Archetype tabs (TT99 TK, Phụ lục II, …) */
  function activateTab(group, tabId, opts = {}) {
    if (!group) return;
    group.querySelectorAll('[role="tab"]').forEach((btn) => {
      const on = btn.dataset.tabTarget === tabId;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    group.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
      const on = panel.id === `${group.dataset.tabGroup}-panel-${tabId}`;
      panel.classList.toggle("is-active", on);
      if (on) panel.removeAttribute("hidden");
      else panel.setAttribute("hidden", "");
    });
    if (opts.pushHash) {
      const url = new URL(location.href);
      url.hash = "tab-" + tabId;
      history.replaceState(null, "", url);
    }
  }

  document.querySelectorAll(".lib-tabs").forEach((group) => {
    const gid = group.dataset.tabGroup;
    group.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.addEventListener("click", () => activateTab(group, btn.dataset.tabTarget, { pushHash: true }));
    });
    const hash = location.hash.replace(/^#/, "");
    if (hash === "tra-cuu" || hash === "tab-tra-cuu") activateTab(group, "tra-cuu");
    else if (hash.startsWith("tab-")) activateTab(group, hash.slice(4));
  });

  /* Phụ lục II interactive catalog filter */
  const coaCatSearch = document.getElementById("coaCatSearch");
  const coaCatLoai = document.getElementById("coaCatLoai");
  function applyCoaCatalogFilter() {
    const q = norm(coaCatSearch?.value || "");
    const loai = coaCatLoai?.value || "";
    document.querySelectorAll(".coa-card").forEach((card) => {
      const text = norm(card.textContent);
      const matchLoai = !loai || card.dataset.loai === loai;
      const matchQ = !q || text.includes(q) || norm(card.dataset.code).includes(q);
      card.style.display = matchLoai && matchQ ? "" : "none";
    });
    document.querySelectorAll(".coa-class-block").forEach((sec) => {
      const any = [...sec.querySelectorAll(".coa-card")].some((c) => c.style.display !== "none");
      sec.style.display = !q && !loai ? "" : any ? "" : "none";
    });
  }
  coaCatSearch?.addEventListener("input", applyCoaCatalogFilter);
  coaCatLoai?.addEventListener("change", applyCoaCatalogFilter);

  function bindCompareFilter(input) {
    const sel = input.dataset.filterTarget;
    const table = sel ? document.querySelector(sel) : document.getElementById("mapTable");
    if (!table) return;
    input.addEventListener("input", () => {
      const q = norm(input.value || "");
      table.querySelectorAll("tbody tr[data-row]").forEach((tr) => {
        const codes = norm(tr.dataset.codes || tr.textContent);
        tr.style.display = !q || codes.includes(q) || norm(tr.textContent).includes(q) ? "" : "none";
      });
    });
  }
  document.querySelectorAll(".compare-filter,#mapSearch").forEach(bindCompareFilter);

  /* Wait for BCTC drawer transition before external tests measure bounds */
  drawer?.addEventListener("transitionend", () => {
    drawer.dataset.transitionState = drawer.classList.contains("open") ? "open" : "closed";
  });
})();