/* Crown library — persist sidebar tree expand/collapse + scroll (sessionStorage) */
(function () {
  const PREFIX = "crown-tree:";

  function ctx() {
    const kind = document.body?.dataset?.tree || "lib";
    return { kind, key: PREFIX + kind };
  }

  function read() {
    try {
      return JSON.parse(sessionStorage.getItem(ctx().key) || "null");
    } catch {
      return null;
    }
  }

  function write(state) {
    try {
      sessionStorage.setItem(ctx().key, JSON.stringify(state));
    } catch {
      /* quota / private mode */
    }
  }

  function branchId(li) {
    return li?.dataset?.branchId || li?.dataset?.key || "";
  }

  function branchEls(tree) {
    return tree.querySelectorAll("li[data-branch-id], li[data-key]");
  }

  function scrollPort(tree) {
    if (!tree) return null;
    return (
      tree.querySelector(":scope > .nodes") ||
      tree.querySelector(":scope > .acc-list") ||
      tree.querySelector(":scope > .account-nav") ||
      tree
    );
  }

  function setOpen(li, open) {
    li.classList.toggle("open", open);
    const tw = li.querySelector(":scope > .row > .tw:not(.leaf)");
    if (tw) tw.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function collectOpen(tree) {
    const ids = [];
    branchEls(tree).forEach((li) => {
      if (li.classList.contains("open")) {
        const id = branchId(li);
        if (id) ids.push(id);
      }
    });
    return ids;
  }

  function ancestorBranchIds(tree) {
    const cur = tree.querySelector(
      ".row a.cur, li.cur > .row a, .acc-list .it.on, .acc-list .it[aria-current='page']"
    );
    if (!cur) return [];
    const ids = [];
    let li = cur.closest("li");
    while (li && tree.contains(li)) {
      const id = branchId(li);
      if (id) ids.push(id);
      li = li.parentElement?.closest("li");
    }
    return ids;
  }

  function scrollCurIfNeeded(tree) {
    const port = scrollPort(tree);
    if (!port) return;
    const cur = tree.querySelector(".row a.cur, .acc-list .it.on, .acc-list .it[aria-current='page']");
    if (!cur) return;
    const cr = cur.getBoundingClientRect();
    const tr = port.getBoundingClientRect();
    if (cr.top < tr.top + 8 || cr.bottom > tr.bottom - 8) {
      cur.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  function restore(tree) {
    if (!tree) return;
    const saved = read();
    const must = new Set([...(saved?.open || []), ...ancestorBranchIds(tree)]);

    if (saved?.open) {
      branchEls(tree).forEach((li) => {
        const id = branchId(li);
        if (!id) return;
        setOpen(li, must.has(id));
      });
    } else {
      ancestorBranchIds(tree).forEach((id) => {
        const li = tree.querySelector(`li[data-branch-id="${id}"], li[data-key="${id}"]`);
        if (li) setOpen(li, true);
      });
    }

    document.documentElement.classList.add("tree-restored");

    const port = scrollPort(tree);
    const hadRatio = saved && typeof saved.scrollRatio === "number" && saved.scrollRatio > 0;
    const hadScroll = saved && typeof saved.scroll === "number" && saved.scroll > 0;
    if (port && (hadRatio || hadScroll)) {
      const applyScroll = () => {
        const max = Math.max(0, port.scrollHeight - port.clientHeight);
        if (hadRatio && max > 0) port.scrollTop = Math.round(saved.scrollRatio * max);
        else if (hadScroll) port.scrollTop = Math.min(saved.scroll, max);
      };
      requestAnimationFrame(() => {
        applyScroll();
        requestAnimationFrame(applyScroll);
      });
    } else {
      scrollCurIfNeeded(tree);
    }
  }

  function save(tree) {
    if (!tree) return;
    const port = scrollPort(tree);
    const max = port ? Math.max(0, port.scrollHeight - port.clientHeight) : 0;
    const scrollTop = port ? port.scrollTop : 0;
    const scrollRatio = max > 0 ? scrollTop / max : 0;
    write({ open: collectOpen(tree), scroll: scrollTop, scrollRatio });
  }

  function attach(tree) {
    if (!tree || tree.dataset.treeStateBound) return;
    tree.dataset.treeStateBound = "1";

    const port = scrollPort(tree);
    let scrollT;
    const onScroll = () => {
      clearTimeout(scrollT);
      scrollT = setTimeout(() => save(tree), 120);
    };
    port.addEventListener("scroll", onScroll, { passive: true });
    if (port !== tree) {
      tree.addEventListener("scroll", onScroll, { passive: true });
    }

    tree.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (link && tree.contains(link)) {
        const href = link.getAttribute("href") || "";
        if (href && !href.startsWith("#")) save(tree);
      }
    });
  }

  const tree = document.getElementById("tree");
  if (tree) restore(tree);

  window.CROWN_TREE = { restore, attach, save, scrollPort };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => attach(document.getElementById("tree")));
  } else {
    attach(tree);
  }
})();