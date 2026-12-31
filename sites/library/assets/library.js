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
  const toc = document.getElementById("pageTocRail") || document.getElementById("tocSidebar");
  const tocBtn = document.querySelector(".toc-btn");
  function syncTocBtn() {
    if (!tocBtn || !toc) return;
    const hasLinks = toc.querySelector(".ontoc a[href^='#']");
    const narrow = window.matchMedia("(max-width: 1100px)").matches;
    tocBtn.hidden = !(hasLinks && narrow);
  }
  syncTocBtn();
  window.addEventListener("resize", syncTocBtn);
  document.querySelectorAll("[data-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.drawer;
      if (t === "nav") side?.classList.toggle("open");
      if (t === "toc") {
        toc?.classList.toggle("open");
        btn.setAttribute("aria-expanded", toc?.classList.contains("open") ? "true" : "false");
      }
    });
  });
  document.addEventListener("click", (e) => {
    if (!toc?.classList.contains("open")) return;
    if (e.target.closest(".toc-btn,.rail,#pageTocRail")) return;
    toc.classList.remove("open");
    tocBtn?.setAttribute("aria-expanded", "false");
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
    let any = false;
    accountNav?.querySelectorAll(".account-nav-item").forEach((a) => {
      const text = norm(a.textContent);
      const matchLoai = !loai || a.dataset.loai === loai;
      const matchQ = !q || text.includes(q) || norm(a.dataset.code).includes(q);
      const show = matchLoai && matchQ;
      a.style.display = show ? "" : "none";
      if (show) any = true;
    });
    const empty = document.getElementById("accountFilterEmpty");
    if (empty) empty.hidden = !(q || loai) || any;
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
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        void showTerm(id, el);
      }
      if (e.key === "Escape") hidePop();
    });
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

  const SEARCH_SUGGESTIONS = [
    { q: "112", title: "112", sub: "Tài khoản hoặc mã BCTC" },
    { q: "hàng tồn kho", title: "Hàng tồn kho", sub: "VAS / chỉ tiêu BCTC" },
    { q: "VAS 01", title: "VAS 01", sub: "Chuẩn mực kế toán" },
    { q: "doanh thu", title: "Doanh thu", sub: "Thuật ngữ" },
  ];
  const RECENT_KEY = "crown-library-search-recent";
  const RECENT_MAX = 5;
  let searchFocusIdx = -1;
  let lastSearchHits = [];
  let lastSearchQuery = "";

  function svgIcon(id, size) {
    const s = size || 16;
    return `<svg class="i" width="${s}" height="${s}" aria-hidden="true" focusable="false"><use href="/assets/img/icons.svg#${id}"></use></svg>`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadRecentSearches() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((x) => typeof x === "string" && x.trim()).slice(0, RECENT_MAX) : [];
    } catch {
      return [];
    }
  }

  function saveRecentSearch(q) {
    const t = (q || "").trim();
    if (t.length < 2) return;
    const prev = loadRecentSearches().filter((x) => norm(x) !== norm(t));
    prev.unshift(t);
    localStorage.setItem(RECENT_KEY, JSON.stringify(prev.slice(0, RECENT_MAX)));
  }

  function normIndexMap(text) {
    const origForNorm = [];
    let normStr = "";
    for (let i = 0; i < text.length; i++) {
      const piece = norm(text[i]);
      for (let j = 0; j < piece.length; j++) origForNorm.push(i);
      normStr += piece;
    }
    return { normStr, origForNorm };
  }

  function highlightQuery(text, qRaw) {
    const plain = String(text || "");
    if (!plain) return "";
    const parts = String(qRaw || "")
      .trim()
      .split(/\s+/)
      .filter((p) => p.length > 0);
    if (!parts.length) return escapeHtml(plain);
    const mark = new Set();
    for (const part of parts) {
      const nq = norm(part);
      if (!nq) continue;
      const { normStr, origForNorm } = normIndexMap(plain);
      let from = 0;
      while (from <= normStr.length - nq.length) {
        const idx = normStr.indexOf(nq, from);
        if (idx === -1) break;
        for (let k = idx; k < idx + nq.length; k++) {
          if (origForNorm[k] !== undefined) mark.add(origForNorm[k]);
        }
        from = idx + 1;
      }
    }
    let html = "";
    for (let i = 0; i < plain.length; i++) {
      const esc = escapeHtml(plain[i]);
      html += mark.has(i) ? `<mark class="search-mark">${esc}</mark>` : esc;
    }
    return html;
  }

  function kindIcon(kind) {
    if (kind === "account") return "i-chart";
    if (kind === "standard") return "i-book";
    if (kind === "glossary") return "i-open";
    if (kind === "bctc-line") return "i-scale";
    return "i-file";
  }

  function searchRowHtml({ href, query, title, sub, iconId, active }) {
    const hlTitle = query ? highlightQuery(title, query) : escapeHtml(title);
    const hlSub = sub ? (query ? highlightQuery(sub, query) : escapeHtml(sub)) : "";
    const tag = href ? "a" : "button";
    const extra = href ? ` href="${escapeHtml(href)}"` : ` type="button" data-search-q="${escapeHtml(query || title)}"`;
    return `<${tag} class="search-row${active ? " is-active" : ""}"${extra}>
      <span class="search-row-ico">${svgIcon(iconId || "i-file")}</span>
      <span class="search-row-body">
        <span class="search-row-title">${hlTitle}</span>
        ${hlSub ? `<span class="search-row-sub">${hlSub}</span>` : ""}
      </span>
      <span class="search-row-enter" aria-hidden="true">${svgIcon("i-return")}</span>
    </${tag}>`;
  }

  function searchRows() {
    return searchResults ? [...searchResults.querySelectorAll("a.search-row, button.search-row[data-search-q]")] : [];
  }

  function setSearchActive(idx) {
    const rows = searchRows();
    searchFocusIdx = rows.length ? Math.max(0, Math.min(idx, rows.length - 1)) : -1;
    rows.forEach((el, i) => {
      el.classList.toggle("is-active", i === searchFocusIdx);
    });
    const active = rows[searchFocusIdx];
    active?.scrollIntoView({ block: "nearest" });
  }

  function bindSearchRows() {
    searchResults?.querySelectorAll("button.search-row[data-search-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = btn.dataset.searchQ || "";
        if (searchInput) searchInput.value = q;
        syncSearchClear();
        searchInput?.dispatchEvent(new Event("input", { bubbles: true }));
        searchInput?.focus();
      });
    });
    searchResults?.querySelectorAll("a.search-row").forEach((a) => {
      a.addEventListener("click", () => {
        const q = (searchInput?.value || "").trim();
        if (q) saveRecentSearch(q);
      });
    });
  }

  function renderSearchIdle() {
    if (!searchResults) return;
    const recent = loadRecentSearches();
    let html = '<div class="search-panel">';
    if (recent.length) {
      html += `<p class="search-group-h">Tra cứu gần đây</p>`;
      html += recent
        .map((q) => searchRowHtml({ query: q, title: q, sub: "Tìm lại", iconId: "i-search" }))
        .join("");
    }
    html += `<p class="search-group-h">${recent.length ? "Gợi ý" : "Gợi ý tra cứu"}</p>`;
    html += SEARCH_SUGGESTIONS.map((s) =>
      searchRowHtml({ query: s.q, title: s.title, sub: s.sub, iconId: "i-zap" })
    ).join("");
    html += "</div>";
    searchResults.innerHTML = html;
    searchFocusIdx = -1;
    bindSearchRows();
  }

  function syncSearchClear() {
    const btn = document.getElementById("searchClearBtn");
    const has = !!(searchInput?.value || "").trim();
    if (btn) btn.hidden = !has;
  }

  function openSearch() {
    if (overlay?.showModal) {
      overlay.showModal();
    } else {
      overlay?.classList.add("open");
    }
    searchInput?.focus();
    ensureSearch();
    syncSearchClear();
    if (!searchInput?.value?.trim()) renderSearchIdle();
  }
  function closeSearch() {
    if (overlay?.close) overlay.close();
    else overlay?.classList.remove("open");
  }
  document.querySelectorAll("#searchOpenBtn,#searchOpenBtn404").forEach((el) => el.addEventListener("click", openSearch));
  const searchTrigger = document.getElementById("searchTrigger");
  searchTrigger?.addEventListener("click", (e) => {
    e.preventDefault();
    openSearch();
  });
  searchTrigger?.querySelector("input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openSearch();
    }
  });
  document.querySelector(".hero .big input")?.addEventListener("focus", openSearch);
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
      document.getElementById("info-pop")?.setAttribute("hidden", "");
    }
  });

  function searchScore(it, q, qRaw) {
    const t = norm(it.t || "");
    const k = norm(it.k || "");
    const blob = `${t} ${k} ${norm(it.s || "")}`;
    if (!blob.includes(q)) return -1;
    let score = 10;
    const kind = it.kind || "";
    if (kind === "account" || /^tk\s*\d+/.test(k) || t.startsWith("tai khoan")) score += 80;
    else if (kind === "standard" || k.includes("chuan muc")) score += 50;
    else if (kind === "glossary") score += 35;
    else if (kind === "bctc-line" || k.includes("bctc")) score += 20;
    if (t === q || k === q || t.replace(/\s/g, "") === qRaw.replace(/\s/g, "")) score += 120;
    if (t.startsWith(q) || k.startsWith(q)) score += 40;
  if (/^\d{2,3}$/.test(qRaw) && (t.includes(q) || k.includes(q))) score += 30;
    return score;
  }

  const SEARCH_SHOW = 12;
  let searchShowAll = false;

  const kindLabel = (h) => {
    const k = h.kind || "";
    if (k === "account") return "Tài khoản";
    if (k === "standard") return "Chuẩn mực";
    if (k === "glossary") return "Thuật ngữ";
    if (k === "bctc-line") return "BCTC";
    return "Trang";
  };

  function dedupeSearchHits(hits) {
    const byUrl = new Map();
    for (const h of hits) {
      const key = h.u;
      const prev = byUrl.get(key);
      if (!prev || h.score > prev.score) byUrl.set(key, h);
    }
    const deduped = [...byUrl.values()];
    const accountBest = new Map();
    const rest = [];
    const preferAccount = (a, b) => {
      if (!b) return a;
      const a99 = (a.u || "").includes("/tt99-2025/");
      const b99 = (b.u || "").includes("/tt99-2025/");
      if (a99 !== b99) return a99 ? a : b;
      return (a.score || 0) >= (b.score || 0) ? a : b;
    };
    for (const h of deduped) {
      const code = h.u?.match(/\/tai-khoan\/(\d{3})\//)?.[1];
      if (!code) {
        rest.push(h);
        continue;
      }
      accountBest.set(code, preferAccount(h, accountBest.get(code)));
    }
    return [...rest, ...accountBest.values()];
  }

  function renderSearchHits(hits, q) {
    lastSearchHits = hits;
    lastSearchQuery = q;
    const limit = searchShowAll ? hits.length : SEARCH_SHOW;
    const visible = hits.slice(0, limit);
    const more = hits.length > limit;
    if (!visible.length) {
      searchResults.innerHTML = `<div class="search-empty"><p>Không có kết quả cho <strong>${escapeHtml(q)}</strong></p><p class="muted">Thử mã tài khoản (111), mã BCTC (112), VAS/VSA hoặc tên thuật ngữ.</p></div>`;
      searchFocusIdx = -1;
      return;
    }
    const groups = new Map();
    for (const h of visible) {
      const label = kindLabel(h);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(h);
    }
    let html = '<div class="search-panel">';
    for (const label of [...groups.keys()]) {
      html += `<p class="search-group-h">${escapeHtml(label)}</p>`;
      html += groups
        .get(label)
        .map((h) =>
          searchRowHtml({
            href: h.u,
            query: q,
            title: h.t,
            sub: h.s || kindLabel(h),
            iconId: kindIcon(h.kind),
          })
        )
        .join("");
    }
    if (more) {
      html += `<button type="button" class="search-more-btn" id="searchMoreBtn">Xem thêm (${hits.length - limit} kết quả)</button>`;
    } else if (searchShowAll && hits.length > SEARCH_SHOW) {
      html += `<button type="button" class="search-more-btn" id="searchMoreBtn">Thu gọn danh sách</button>`;
    }
    html += "</div>";
    searchResults.innerHTML = html;
    document.getElementById("searchMoreBtn")?.addEventListener("click", () => {
      searchShowAll = !searchShowAll;
      renderSearchHits(hits, q);
    });
    bindSearchRows();
    if (searchFocusIdx >= 0) setSearchActive(searchFocusIdx);
    else searchFocusIdx = -1;
  }

  document.getElementById("searchClearBtn")?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    syncSearchClear();
    renderSearchIdle();
    searchInput?.focus();
  });

  searchInput?.addEventListener("input", () => {
    syncSearchClear();
    const qRaw = searchInput.value.trim();
    const q = norm(qRaw);
    searchShowAll = false;
    if (!q || q.length < 2) {
      renderSearchIdle();
      return;
    }
    const hits = [];
    for (const items of Object.values(searchBundles)) {
      for (const it of items) {
        const score = searchScore(it, q, qRaw);
        if (score >= 0) hits.push({ ...it, score });
      }
    }
    hits.sort((a, b) => b.score - a.score || a.t.localeCompare(b.t, "vi"));
    searchFocusIdx = -1;
    renderSearchHits(dedupeSearchHits(hits), qRaw);
  });

  searchInput?.addEventListener("keydown", (e) => {
    const rows = searchRows();
    if (e.key === "ArrowDown" && rows.length) {
      e.preventDefault();
      setSearchActive(searchFocusIdx < 0 ? 0 : searchFocusIdx + 1);
      return;
    }
    if (e.key === "ArrowUp" && rows.length) {
      e.preventDefault();
      setSearchActive(searchFocusIdx < 0 ? rows.length - 1 : searchFocusIdx - 1);
      return;
    }
    if (e.key === "Enter") {
      const rowsNow = searchRows();
      const el = rowsNow[searchFocusIdx];
      if (el) {
        e.preventDefault();
        if (el.tagName === "A") {
          saveRecentSearch(searchInput?.value?.trim() || "");
          location.href = el.href;
        } else {
          el.click();
        }
      }
    }
  });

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
    let visible = 0;
    document.querySelectorAll(".coa-card").forEach((card) => {
      const text = norm(card.textContent);
      const matchLoai = !loai || card.dataset.loai === loai;
      const matchQ = !q || text.includes(q) || norm(card.dataset.code).includes(q);
      const show = matchLoai && matchQ;
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });
    document.querySelectorAll(".coa-class-block").forEach((sec) => {
      const any = [...sec.querySelectorAll(".coa-card")].some((c) => c.style.display !== "none");
      sec.style.display = !q && !loai ? "" : any ? "" : "none";
    });
    const coaCount = document.getElementById("coaListCount");
    if (coaCount) {
      const label = coaCount.dataset.countLabel || "tài khoản";
      coaCount.textContent = `${visible} ${label}`;
    }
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

  /* Glossary page filter + collapsible defs */
  const glossaryFilter = document.getElementById("glossaryFilter");
  const glossaryStandardFilter = document.getElementById("glossaryStandardFilter");
  const glossaryEmpty = document.getElementById("glossaryFilterEmpty");

  function applyGlossaryCollapse(section) {
    const blocks = [...section.querySelectorAll(".glossary-definition")];
    blocks.forEach((bq, i) => {
      if (bq.dataset.glossaryBound) return;
      bq.dataset.glossaryBound = "1";
      const p = bq.querySelector("p");
      const text = p?.textContent || "";
      const long = text.length > 320;
      const extra = blocks.length > 1 && i > 0;
      if (!long && !extra) return;
      const full = text;
      bq.dataset.fullText = full;
      const short = full.length > 220 ? full.slice(0, 220).trim() + "…" : full;
      if (long) p.textContent = short;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "glossary-more";
      btn.textContent = "Xem thêm";
      let open = false;
      btn.addEventListener("click", () => {
        open = !open;
        p.textContent = open ? full : short;
        btn.textContent = open ? "Thu gọn" : "Xem thêm";
        bq.classList.toggle("is-expanded", open);
      });
      bq.appendChild(btn);
    });
  }

  document.querySelectorAll(".glossary-term").forEach(applyGlossaryCollapse);

  function glossaryFilterMatch(section, q, std) {
    const title = section.querySelector(".glossary-term-title")?.textContent || "";
    const defs = [...section.querySelectorAll(".glossary-definition p")].map((p) => p.textContent).join(" ");
    const src = section.querySelector(".glossary-term-sources")?.textContent || "";
    if (std && !src.includes(std)) return false;
    if (!q) return true;
    return norm(`${title} ${defs} ${src}`).includes(q);
  }

  function applyGlossaryFilters() {
    const q = norm(glossaryFilter?.value.trim() || "");
    const std = glossaryStandardFilter?.value || "";
    let any = false;
    document.querySelectorAll(".glossary-letter").forEach((h) => {
      let letterAny = false;
      let el = h.nextElementSibling;
      while (el && !el.classList.contains("glossary-letter")) {
        if (el.classList?.contains("glossary-term")) {
          const show = glossaryFilterMatch(el, q, std);
          el.style.display = show ? "" : "none";
          if (show) {
            letterAny = true;
            any = true;
            if (q) {
              el.querySelectorAll(".glossary-definition").forEach((bq) => {
                bq.classList.add("is-expanded");
                const btn = bq.querySelector(".glossary-more");
                const p = bq.querySelector("p");
                if (btn && p && bq.dataset.fullText) p.textContent = bq.dataset.fullText;
              });
            }
          }
        }
        el = el.nextElementSibling;
      }
      h.style.display = !(q || std) || letterAny ? "" : "none";
    });
    if (glossaryEmpty) glossaryEmpty.hidden = !(q || std) || any;
  }

  glossaryFilter?.addEventListener("input", applyGlossaryFilters);
  glossaryStandardFilter?.addEventListener("change", applyGlossaryFilters);

  if (location.hash.startsWith("#term-")) {
    const term = document.querySelector(location.hash);
    term?.querySelectorAll(".glossary-definition").forEach((bq) => {
      bq.classList.add("is-expanded");
      const btn = bq.querySelector(".glossary-more");
      if (btn) btn.click();
    });
  }

  const glossaryScrollMargin = () =>
    window.matchMedia("(max-width: 900px)").matches
      ? "calc(var(--top-h, 60px) + 52px)"
      : "calc(var(--top-h, 60px) + 12px)";
  const applyGlossaryScrollMargin = () => {
    const m = glossaryScrollMargin();
    document.querySelectorAll(".glossary-letter,[id^='term-']").forEach((el) => {
      el.style.scrollMarginTop = m;
    });
  };
  applyGlossaryScrollMargin();
  window.matchMedia("(max-width: 900px)").addEventListener("change", applyGlossaryScrollMargin);

  const glossaryAz = document.querySelector(".glossary-az-rail,.glossary-az-sticky");
  if (glossaryAz) {
    glossaryAz.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href")?.slice(1);
        const target = id ? document.getElementById(id) : null;
        if (!target) return;
        e.preventDefault();
        const margin =
          parseFloat(getComputedStyle(target).scrollMarginTop) ||
          parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) ||
          72;
        const y = target.getBoundingClientRect().top + window.scrollY - margin;
        window.scrollTo({ top: y, behavior: "smooth" });
        history.pushState(null, "", "#" + id);
      });
    });
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = e.target.id;
          glossaryAz.querySelectorAll("a").forEach((a) =>
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + id)
          );
        }
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 }
    );
    document.querySelectorAll(".glossary-letter").forEach((h) => obs.observe(h));
  }

  /* Wide tables — scroll cue + focus ring */
  document.querySelectorAll(".reading table,.legal-verbatim table,.coa-table-wrap table").forEach((table) => {
    const wrap = table.closest(".bctc-table-wrap,.coa-table-wrap") || table.parentElement;
    if (!wrap || wrap.dataset.tableScroll) return;
    wrap.dataset.tableScroll = "1";
    wrap.classList.add("table-scroll-wrap");
    wrap.setAttribute("tabindex", "0");
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", "Bảng có thể cuộn ngang");
    const syncScrollCue = () => {
      const atEnd = wrap.scrollWidth - wrap.scrollLeft <= wrap.clientWidth + 2;
      wrap.classList.toggle("is-scrolled-end", atEnd);
    };
    wrap.addEventListener("scroll", syncScrollCue, { passive: true });
    syncScrollCue();
  });

  function updateHubListCount(grid) {
    if (!grid) return;
    const countEl = grid.closest(".hub-list-panel")?.querySelector("#hubListCount");
    if (!countEl) return;
    const label = countEl.dataset.countLabel || "mục";
    const visible = [...grid.querySelectorAll(".hub-list-row, .hub-card")].filter(
      (r) => r.style.display !== "none"
    ).length;
    countEl.textContent = `${visible} ${label}`;
  }
  const hubFilter = document.getElementById("hubFilter");
  const hubFilterEmpty = document.getElementById("hubFilterEmpty");
  const hubCardGrid = document.getElementById("hubCardGrid");
  hubFilter?.addEventListener("input", () => {
    const q = norm(hubFilter.value.trim());
    let any = false;
    hubCardGrid?.querySelectorAll(".hub-list-row, .hub-card").forEach((card) => {
      const blob = norm(card.getAttribute("data-hub-filter") || card.textContent);
      const show = !q || blob.includes(q);
      card.style.display = show ? "" : "none";
      if (show) any = true;
    });
    if (hubFilterEmpty) hubFilterEmpty.hidden = !q || any;
    updateHubListCount(hubCardGrid);
  });
  if (hubCardGrid) updateHubListCount(hubCardGrid);

  /* Back to top */
  if (document.body.dataset.page && document.body.dataset.page !== "/") {
    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "back-to-top";
    topBtn.setAttribute("aria-label", "Lên đầu trang");
    topBtn.textContent = "↑";
    topBtn.hidden = true;
    document.body.appendChild(topBtn);
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    window.addEventListener(
      "scroll",
      () => {
        topBtn.hidden = window.scrollY < 600;
      },
      { passive: true }
    );
  }

  /* Wait for BCTC drawer transition before external tests measure bounds */
  drawer?.addEventListener("transitionend", () => {
    drawer.dataset.transitionState = drawer.classList.contains("open") ? "open" : "closed";
  });
})();