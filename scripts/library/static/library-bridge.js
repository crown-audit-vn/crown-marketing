/* Crown library UI — tree toggle, filters, reading prefs, mega menu */
(function () {
  const norm = (s) =>
    (s || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase();

  const tree = document.getElementById("tree");
  const menuBtn = document.querySelector(".menu-btn");
  menuBtn?.addEventListener("click", () => {
    const on = document.body.classList.toggle("tree-open");
    menuBtn.setAttribute("aria-expanded", on ? "true" : "false");
  });

  const persistTree = () => window.CROWN_TREE?.save?.(tree);

  tree?.querySelectorAll(".tw:not(.leaf)").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const li = btn.closest("li");
      if (!li) return;
      const open = li.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      persistTree();
    });
  });

  tree?.querySelectorAll("[data-a=open],[data-a=close]").forEach((b) => {
    b.addEventListener("click", () => {
      const open = b.dataset.a === "open";
      tree.querySelectorAll("li.l0,li.l1,li.l2,li.l3").forEach((li) => {
        li.classList.toggle("open", open);
        li.querySelectorAll(".tw:not(.leaf)").forEach((tw) => tw.setAttribute("aria-expanded", open ? "true" : "false"));
      });
      persistTree();
    });
  });

  const flt = document.getElementById("treeFilter");
  const loaiFlt = document.getElementById("loaiFlt");

  function filterBlob(el) {
    return norm(el?.dataset?.s || el?.textContent || "");
  }

  function applyAccListFilter(list, q, loai) {
    let any = false;
    list.querySelectorAll(":scope > a.principle").forEach((a) => {
      const show = (!loai || loai === "") && (!q || filterBlob(a).includes(q));
      a.style.display = show ? "" : "none";
      if (show) any = true;
    });
    list.querySelectorAll(".grp").forEach((grp) => {
      const loaiOk = !loai || grp.dataset.loai === loai;
      let grpAny = false;
      grp.querySelectorAll("a.it").forEach((a) => {
        const show = loaiOk && (!q || filterBlob(a).includes(q));
        a.style.display = show ? "" : "none";
        if (show) grpAny = true;
      });
      grp.style.display = loaiOk && (!q || grpAny) ? "" : "none";
      if (grpAny && loaiOk) any = true;
    });
    const empty = list.querySelector(".acc-empty");
    if (empty) empty.hidden = !q || any;
    return any;
  }

  function resetNodesFilter(nodes) {
    nodes.querySelectorAll(".row").forEach((row) => {
      row.style.display = "";
      delete row.dataset.filterMatch;
    });
    nodes.querySelectorAll("li").forEach((li) => {
      li.style.display = "";
      li.classList.remove("hide");
    });
    const empty = nodes.querySelector(".tree-filter-empty");
    if (empty) empty.hidden = true;
  }

  function applyNodesFilter(nodes, q) {
    if (!q) {
      resetNodesFilter(nodes);
      return true;
    }
    nodes.querySelectorAll(".row").forEach((row) => {
      const link = row.querySelector("a.tree-nav");
      const lbl = row.querySelector(".lbl");
      const blob = norm(link?.textContent || lbl?.textContent || "");
      row.dataset.filterMatch = blob.includes(q) ? "1" : "0";
    });
    function branchVisible(li) {
      const row = li.querySelector(":scope > .row");
      const selfMatch = row?.dataset.filterMatch === "1";
      const kids = li.querySelector(":scope > ul > li");
      let childAny = false;
      if (kids) {
        li.querySelectorAll(":scope > ul > li").forEach((child) => {
          if (branchVisible(child)) childAny = true;
        });
      }
      const show = selfMatch || childAny;
      if (row) row.style.display = show ? "" : "none";
      return show;
    }
    let any = false;
    nodes.querySelectorAll(":scope > ul > li").forEach((li) => {
      if (branchVisible(li)) any = true;
    });
    if (any) {
      nodes.querySelectorAll("li").forEach((li) => {
        if (li.querySelector(":scope > .row")?.style.display !== "none") {
          li.classList.add("open");
        }
      });
    }
    const empty = nodes.querySelector(".tree-filter-empty");
    if (empty) empty.hidden = any;
    return any;
  }

  function applyTreeFilter() {
    if (!tree) return;
    const q = norm(flt?.value || "");
    const loai = loaiFlt?.value || "";
    tree.querySelectorAll(".acc-list").forEach((list) => applyAccListFilter(list, q, loai));
    const nodes = tree.querySelector(".nodes");
    if (nodes) applyNodesFilter(nodes, q);
    tree.querySelectorAll(".back,.docname,.docmeta,.flt,.loai-flt,.tree-legend,.tree-actions").forEach((el) => {
      el.style.display = "";
    });
  }

  flt?.addEventListener("input", applyTreeFilter);
  loaiFlt?.addEventListener("change", applyTreeFilter);

  const aaBtn = document.getElementById("aa-btn");
  const aaPop = document.getElementById("aa-pop");
  aaBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !aaPop?.classList.contains("open");
    aaPop?.classList.toggle("open", open);
    if (open) aaPop?.removeAttribute("hidden");
    else aaPop?.setAttribute("hidden", "");
    aaBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", () => {
    aaPop?.classList.remove("open");
    aaPop?.setAttribute("hidden", "");
    aaBtn?.setAttribute("aria-expanded", "false");
  });
  aaPop?.addEventListener("click", (e) => e.stopPropagation());

  function applyRead(p) {
    const d = document.documentElement;
    if (p.fs) d.dataset.fs = p.fs;
    else delete d.dataset.fs;
    if (p.font) d.dataset.font = p.font;
    else delete d.dataset.font;
    if (p.bg) d.dataset.bg = p.bg;
    else delete d.dataset.bg;
    localStorage.setItem("crown-read", JSON.stringify(p));
  }
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem("crown-read") || "{}");
  } catch {
    prefs = {};
  }
  function syncAaPressed() {
    aaPop?.querySelectorAll("button[data-fs]").forEach((b) => {
      b.classList.toggle("on", (prefs.fs || "") === (b.dataset.fs || ""));
      b.setAttribute("aria-pressed", b.classList.contains("on") ? "true" : "false");
    });
    aaPop?.querySelectorAll("button[data-font]").forEach((b) => {
      const on = (prefs.font || "sans") === b.dataset.font;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    aaPop?.querySelectorAll("button[data-bg]").forEach((b) => {
      const on = (prefs.bg || "") === (b.dataset.bg || "");
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  syncAaPressed();
  aaPop?.querySelectorAll("[data-fs],[data-font],[data-bg]").forEach((btn) => {
    btn.setAttribute("type", "button");
    btn.addEventListener("click", () => {
      const fs = btn.dataset.fs;
      const font = btn.dataset.font;
      const bg = btn.dataset.bg;
      if (fs !== undefined) prefs.fs = fs || undefined;
      if (font) prefs.font = font;
      if (bg !== undefined) prefs.bg = bg || undefined;
      applyRead(prefs);
      syncAaPressed();
    });
  });

  const crumbToggle = document.querySelector(".crumb-toggle .more");
  const crumbMiddle = document.getElementById("crumb-middle");
  crumbToggle?.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = crumbMiddle?.classList.toggle("open");
    crumbToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  document.querySelector(".info-picker .infobtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const pop = document.getElementById("info-pop");
    const btn = e.currentTarget;
    const open = pop?.hasAttribute("hidden");
    if (open) pop.removeAttribute("hidden");
    else pop?.setAttribute("hidden", "");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", () => {
    document.getElementById("info-pop")?.setAttribute("hidden", "");
    document.querySelector(".info-picker .infobtn")?.setAttribute("aria-expanded", "false");
  });
  document.getElementById("info-pop")?.addEventListener("click", (e) => e.stopPropagation());

  const libBtn = document.querySelector(".libbtn");
  const libPop = document.getElementById("library-pop");
  libBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const hidden = libPop?.hasAttribute("hidden");
    if (hidden) libPop.removeAttribute("hidden");
    else libPop?.setAttribute("hidden", "");
    libBtn.setAttribute("aria-expanded", hidden ? "true" : "false");
  });
  document.addEventListener("click", () => libPop?.setAttribute("hidden", ""));
})();