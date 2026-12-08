// X Reader content script.
// The stylesheet (calm.css) does the hiding. It is ON by default, and this
// script only adds classes to the html element to switch things off or tune them, so
// the page never flashes the noisy layout while settings load.
(() => {
  const api = typeof browser !== "undefined" ? browser : chrome;
  const root = document.documentElement;

  const DEFAULTS = {
    enabled: true,
    hideComposer: true,   // the "What is happening?!" box on Home
    hideTabs: false,      // the For you / Following tab bar on Home
    hidePromos: true,     // ads, Who to follow, Premium upsells inside the feed
    quietMetrics: false,  // hide reply/repost/like/view counts
    focusMode: true,      // spotlight one post at a time, fade the rest
    hideAvatars: false,   // profile pictures next to posts
    hideBadges: false,    // checkmarks, affiliate badges and other icons by names
    hideMedia: false,     // photos, videos, GIFs and link cards
    fadeMedia: false,     // keep media dimmed until hovered
    width: 680            // feed width in px
  };

  function apply(s) {
    root.classList.toggle("xr-off", !s.enabled);
    root.classList.toggle("xr-show-composer", !s.hideComposer);
    root.classList.toggle("xr-no-tabs", !!s.hideTabs);
    markTabs(); // so the switch works at once, without a reload
    root.classList.toggle("xr-show-promos", !s.hidePromos);
    root.classList.toggle("xr-quiet-metrics", !!s.quietMetrics);
    root.classList.toggle("xr-focus", !!s.focusMode);
    root.classList.toggle("xr-no-avatars", !!s.hideAvatars);
    root.classList.toggle("xr-no-badges", !!s.hideBadges);
    root.classList.toggle("xr-no-media", !!s.hideMedia);
    root.classList.toggle("xr-fade-media", !!s.fadeMedia);
    focusOn = s.enabled && !!s.focusMode;
    updateFocus();
    root.style.setProperty("--xr-width", `${Number(s.width) || DEFAULTS.width}px`);
  }

  // --- Focus mode: the post crossing the reading line (a bit above the middle
  // of the screen) stays fully visible; everything else fades back. ---
  let focusOn = false;
  let focused = null;
  function updateFocus() {
    let best = null;
    if (focusOn) {
      const line = window.innerHeight * 0.4;
      let bestDist = Infinity;
      for (const cell of document.querySelectorAll('[data-testid="primaryColumn"] [data-testid="cellInnerDiv"]')) {
        if (!cell.querySelector('[data-testid="tweet"]')) continue;
        const r = cell.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        if (window.scrollY < 40) { best = cell; break; } // at the top: start with the first post
        const d = r.top <= line && r.bottom >= line ? 0 : Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line));
        if (d < bestDist) { bestDist = d; best = cell; }
      }
    }
    if (best === focused) return;
    if (focused) delete focused.dataset.xrFocus;
    if (best) best.dataset.xrFocus = "1";
    focused = best;
  }
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (scrollQueued || !focusOn) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; updateFocus(); });
  }, { passive: true });
  window.addEventListener("resize", updateFocus, { passive: true });

  api.storage.sync.get(DEFAULTS).then(apply);
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    api.storage.sync.get(DEFAULTS).then(apply);
  });

  // --- SPA route tracking: X never reloads the page, so watch the URL. ---
  let lastPath = "";
  function updateRoute() {
    const p = location.pathname;
    if (p === lastPath) return;
    lastPath = p;
    root.dataset.xrRoute = p === "/home" || p === "/" ? "home" : "other";
  }
  updateRoute();
  window.addEventListener("popstate", updateRoute);
  setInterval(updateRoute, 400);

  // --- Mark promoted posts. Ads only differ by a small "Ad" label, which CSS
  // can't match on text, so tag those cells here and let CSS hide them. ---
  const AD_LABELS = new Set(["Ad", "Promoted", "Anzeige", "Publicité", "Anuncio", "Promocionado", "広告", "프로모션"]);
  function scanCell(cell) {
    if (cell.dataset.xrChecked) return;
    const tweet = cell.querySelector('[data-testid="tweet"]');
    if (!tweet) return; // not rendered yet; observer will see it again
    cell.dataset.xrChecked = "1";
    markCapped(tweet, cell.parentElement);
    const text = tweet.querySelector('[data-testid="tweetText"]');
    for (const span of tweet.querySelectorAll("span")) {
      if (text && text.contains(span)) continue;
      if (span.childElementCount === 0 && AD_LABELS.has(span.textContent.trim())) {
        cell.dataset.xrAd = "1";
        return;
      }
    }
  }
  // --- Widen the posts. X caps the timeline and each post with its own
  // max-width (separate from the column), so walk from a post up to the
  // feed column and tag every capped element; CSS lifts the cap. ---
  function markCapped(el, stop) {
    for (; el && el !== stop; el = el.parentElement) {
      if (el.dataset.xrWide) continue;
      if (getComputedStyle(el).maxWidth !== "none") el.dataset.xrWide = "1";
    }
  }
  function widenShared() {
    const col = document.querySelector('[data-testid="primaryColumn"]');
    const cell = col && col.querySelector('[data-testid="cellInnerDiv"]');
    if (cell) markCapped(cell.parentElement, col);
  }

  // --- Find the inline composer on Home: climb from its Post button to the
  // largest block that holds no feed, tabs or timeline, and tag it. ---
  function markComposer() {
    const col = document.querySelector('[data-testid="primaryColumn"]');
    if (!col) return;
    const btn = col.querySelector('[data-testid="tweetButtonInline"], [data-testid="tweetTextarea_0"]');
    if (!btn) return;
    let el = btn;
    while (el.parentElement && el.parentElement !== col &&
           !el.parentElement.querySelector('[data-testid="cellInnerDiv"], section, [role="tablist"]')) {
      el = el.parentElement;
    }
    el.dataset.xrComposer = "1";
  }

  // --- Media: climb from a photo/video/card to the whole media block (stopping
  // before anything that also holds the post's text, name or action bar) and
  // tag it, so it can be hidden or faded cleanly without leaving an empty frame. ---
  const MEDIA = '[data-testid="tweetPhoto"], [data-testid="videoPlayer"], [data-testid="videoComponent"], [data-testid="card.wrapper"]';
  const NOT_MEDIA = '[data-testid="tweetText"], [data-testid="User-Name"], [role="group"]';
  function markMedia() {
    for (const m of document.querySelectorAll('[data-testid="primaryColumn"] :is(' + MEDIA + '):not([data-xr-seen])')) {
      m.dataset.xrSeen = "1";
      const tweet = m.closest('[data-testid="tweet"]');
      if (!tweet) continue;
      let el = m;
      while (el.parentElement && el.parentElement !== tweet && !el.parentElement.querySelector(NOT_MEDIA)) {
        el = el.parentElement;
      }
      el.dataset.xrMedia = "1";
    }
  }

  // --- Home tab bar (For you / Following / lists): tag the sticky header that
  // holds the tab list, never anything that also holds the composer or the feed.
  // (A plain climb ran away before the feed had loaded and hid everything.) ---
  const FEED = '[data-testid="cellInnerDiv"], section, [data-testid="tweetTextarea_0"], [data-testid="tweetButtonInline"]';
  function markTabs() {
    for (const t of document.querySelectorAll("[data-xr-tabs]")) {
      if (t.querySelector(FEED)) delete t.dataset.xrTabs;
    }
    const col = document.querySelector('[data-testid="primaryColumn"]');
    const tabs = col && col.querySelector('[role="tablist"]');
    if (!tabs || tabs.closest("[data-xr-tabs]")) return;
    let pick = null;
    for (let el = tabs, i = 0; el && el !== col && i < 12; el = el.parentElement, i++) {
      if (el.querySelector(FEED)) break;
      if (getComputedStyle(el).position === "sticky") { pick = el; break; }
    }
    (pick || tabs).dataset.xrTabs = "1";
  }

  function scanAll() {
    document.querySelectorAll('[data-testid="cellInnerDiv"]:not([data-xr-checked])').forEach(scanCell);
    widenShared();
    markComposer();
    markTabs();
    markMedia();
    updateFocus();
  }
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scanAll(); });
  });
  function start() {
    observer.observe(document.body, { childList: true, subtree: true });
    scanAll();
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
