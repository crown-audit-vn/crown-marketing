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
  flt?.addEventListener("input", () => {
    const q = norm(flt.value);
    tree?.querySelectorAll("a,.lbl").forEach((a) => {
      const row = a.closest(".row") || a;
      const show = !q || norm(a.textContent).includes(q);
      row.style.display = show ? "" : "none";
    });
  });

  const loaiFlt = document.getElementById("loaiFlt");
  loaiFlt?.addEventListener("change", () => {
    const v = loaiFlt.value;
    tree?.querySelectorAll(".grp").forEach((g) => {
      g.style.display = !v || g.dataset.loai === v ? "" : "none";
    });
  });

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