/** Inline SVG sprite reference (Kreston-compatible icon ids). */
export function icon(id) {
  return `<svg class="i" width="16" height="16" aria-hidden="true" focusable="false"><use href="/assets/img/icons.svg#${id}"></use></svg>`;
}

export const ANCHOR_SVG = `<svg class="lk" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/></svg>`;