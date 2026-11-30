(() => {
  "use strict";
  const S = window.STORY;
  const OW = window.OPEN_WHEN;
  const $ = (sel, root = document) => root.querySelector(sel);
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // ── element helper: text only, never raw HTML from content ──
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null) node.append(c);
    return node;
  }
  // append, skipping null/undefined (DOM append would print "null")
  const put = (parent, ...kids) => { parent.append(...kids.flat().filter((k) => k != null)); return parent; };
  function svg(markup, cls) { // static, trusted markup defined in this file only
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    s.innerHTML = markup;
    return s;
  }

  // ── storage (falls back to memory) ──
  const KEY = "still-rooting-for-you:v1";
  let memory = {};
  const store = {
    load() { try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : {}; } catch { return memory; } },
    save(data) { memory = data; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* memory only */ } },
  };
  const state = Object.assign({ visited: false, env: {} }, store.load());
  const save = () => store.save(state);

  // ── Google Drive links → embeddable URLs ──
  function driveId(url) {
    if (!/(?:drive|docs)\.google\.com/.test(url || "")) return null;
    const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
    return m ? m[1] : null;
  }
  function mediaUrl(url, kind) {
    const id = driveId(url);
    if (!id) return url;
    return kind === "audio" ? `https://drive.google.com/uc?export=download&id=${id}` : `https://lh3.googleusercontent.com/d/${id}=w1600`;
  }

  // ════════════════════════ Page building ════════════════════════
  function makePage(kind, section, extra = "") {
    const content = el("div", { class: "page__content" });
    const folio = el("div", { class: "page__folio" });
    const node = el("section", { class: `page page--${kind} ${extra}`.trim(), "data-section": section }, content, folio);
    return { node, content, folio, kind, section };
  }

  // ── scrapbook photos (sized from the real image ratio so pages paginate exactly) ──
  const ratios = {}; // image url → width / height
  function photoSize(src, maxW, maxH) {
    const r = ratios[src] || 0.8;
    let w = maxW, h = w / r;
    if (h > maxH) { h = maxH; w = h * r; }
    return { w: Math.round(w), h: Math.round(h) };
  }
  const DOODLES = [
    '<path d="M20 3v11M20 26v11M3 20h11M26 20h11"/><path d="M33 6l-3 3M7 34l3-3"/>',
    '<path d="M9 35C15 25 22 16 33 5"/><path d="M15 27c-5-1-8-4-8-8 5 0 8 3 8 8zM21 19c0-5 3-8 8-8 0 5-3 8-8 8zM26 12c1-4 4-6 8-6-1 4-4 6-8 6z"/>',
    '<path d="M5 31c8 5 21 3 25-7s-6-15-10-8 4 11 13 6"/>',
    '<path d="M20 5l4.2 9.6 10.4 1-7.9 6.9 2.4 10.2L20 27.4l-9.1 5.3 2.4-10.2-7.9-6.9 10.4-1z"/>',
    '<circle cx="9" cy="11" r="2.2"/><circle cx="22" cy="7" r="1.4"/><circle cx="17" cy="21" r="2.8"/><circle cx="30" cy="17" r="1.6"/><circle cx="11" cy="31" r="1.4"/>',
  ];
  function doodle(n) {
    const d = svg(DOODLES[n % DOODLES.length], "doodle doodle--" + (n % DOODLES.length));
    d.setAttribute("viewBox", "0 0 40 40");
    return d;
  }
  function scrapPhoto(photo, n, maxW, maxH) {
    const v = n % 4;
    const fig = el("figure", { class: `scrap scrap--v${v}`, style: `--tilt:${[-2.6, 2.2, -1.6, 3][v]}deg` });
    const pending = (w, h, msg) => el("div", { class: "scrap__pending", role: "img", "aria-label": (photo && photo.alt) || "Photo", style: `width:${w}px;height:${h}px` }, msg);
    if (!photo || !photo.src) {
      const { w, h } = photoSize("", maxW, maxH);
      fig.append(pending(w, h, "Photo coming soon"));
    } else {
      const src = mediaUrl(photo.src, "image");
      const { w, h } = photoSize(src, maxW, maxH);
      const img = el("img", { src, alt: photo.alt || "", width: w, height: h, style: `width:${w}px;height:${h}px`, decoding: "async", referrerpolicy: "no-referrer", draggable: "false" });
      const btn = el("button", { class: "scrap__btn", type: "button", "aria-label": `Enlarge photo: ${photo.alt || "photo"}`,
        onclick: () => openLightbox(src, photo.alt, "", btn) }, img);
      img.addEventListener("error", () => { console.warn(`[gift] Photo failed to load: ${photo.src}`); btn.replaceWith(pending(w, h, "This photo couldn't load.")); });
      fig.append(btn);
    }
    // decoration: tape / photo corners, varies per photo
    if (v === 0) fig.append(el("span", { class: "tape tape--top", "aria-hidden": "true" }));
    if (v === 1) fig.append(el("span", { class: "tape tape--tl", "aria-hidden": "true" }), el("span", { class: "tape tape--br", "aria-hidden": "true" }));
    if (v === 2) ["tl", "tr", "bl", "br"].forEach((c) => fig.append(el("span", { class: `corner corner--${c}`, "aria-hidden": "true" })));
    if (v === 3) fig.append(el("span", { class: "tape tape--tr tape--olive", "aria-hidden": "true" }), el("span", { class: "tape tape--bl tape--olive", "aria-hidden": "true" }));
    return fig;
  }
  const contentW = () => dims.pw - dims.pad * 2 - 4;
  // one photo beside a doodle, alternating sides
  function photoRow(photo, n) {
    return el("div", { class: `scrap-row scrap-row--${n % 2 ? "right" : "left"}` },
      scrapPhoto(photo, n, contentW() * 0.8, dims.ph * (spread ? 0.42 : 0.4)), doodle(n));
  }
  // two photos overlapping, collage style
  function collage(list, n) {
    const many = list.length > 1;
    return el("div", { class: `collage${many ? "" : " collage--one"}` },
      list.map((ph, i) => scrapPhoto(ph, n + i, contentW() * (many ? 0.5 : 0.8), dims.ph * (many ? 0.32 : 0.4))),
      doodle(n + 2));
  }


  // Flow a list of items across as many pages as needed (measured off-screen).
  // item = { text, split, defer, make(text, isContinuation) → Element }
  // `defer` items (photos) that don't fit move to the top of the next page while text keeps filling this one.
  function flow(section, head, items, wrap) {
    const pages = [];
    const host = $("#measure");
    let pg, box, deferred = [];
    const start = (first) => {
      pg = makePage("text", section);
      host.append(pg.node);
      if (first && head) put(pg.content, head());
      box = wrap ? wrap() : pg.content;
      if (wrap) pg.content.append(box);
      pages.push(pg);
      if (!first && deferred.length) { deferred.forEach((it) => box.append(it.make(it.text))); deferred = []; }
    };
    const over = () => pg.content.scrollHeight > pg.content.clientHeight + 1;
    const hasStuff = () => (wrap ? box.childElementCount > 0 || pg.content.childElementCount > 1 : pg.content.childElementCount > 0);
    start(true);
    const queue = items.slice();
    let guard = 0;
    while (queue.length && guard++ < 3000) {
      const it = queue.shift();
      const node = it.make(it.text, it.cont);
      box.append(node);
      if (!over()) continue;
      node.remove();
      if (it.defer && hasStuff()) { deferred.push(it); continue; }
      if (it.split) {
        const words = it.text.split(" ");
        let lo = 0, hi = words.length - 1;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          const n = it.make(words.slice(0, mid).join(" "), it.cont);
          box.append(n); const ok = !over(); n.remove();
          if (ok) lo = mid; else hi = mid - 1;
        }
        if (lo >= 4 && words.length - lo >= 2) {
          box.append(it.make(words.slice(0, lo).join(" "), it.cont));
          queue.unshift({ ...it, text: words.slice(lo).join(" "), cont: true });
          start(false);
          continue;
        }
      }
      if (!hasStuff()) { box.append(node); continue; }
      start(false);
      queue.unshift(it);
    }
    if (deferred.length) start(false);
    pages.forEach((p) => p.node.remove());
    return pages;
  }
  const para = (cls) => (t, cont) => el("p", { class: [cls, cont ? "cont" : ""].filter(Boolean).join(" ") || null, text: t });
  const paraItems = (list, cls) => list.map((text) => ({ text, split: true, make: para(cls) }));

  // ── individual pages ──
  function coverPage() {
    const p = makePage("cover", "cover", "page--center");
    const actions = el("div", { class: "cover__actions" },
      el("button", { class: "btn btn--primary", type: "button", id: "open-gift", onclick: (e) => { e.stopPropagation(); openBook(); } }, S.opening.cta),
      state.visited ? el("button", { class: "link-btn", type: "button", onclick: (e) => { e.stopPropagation(); goToSection("letters", true); } }, S.opening.shortcut) : null);
    p.node.append(el("div", { class: "cover__frame", "aria-hidden": "true" }));
    put(p.content,
      el("p", { class: "cover__kicker", text: S.book.subtitle }),
      el("h2", { class: "cover__title", text: S.book.title }),
      el("p", { class: "cover__for", text: `For ${S.recipient}` }),
      S.reunionDate ? el("p", { class: "cover__date", text: S.reunionDate }) : null,
      el("div", { class: "seal", "aria-hidden": "true" },
        el("span", { class: "seal__half seal__half--l" }), el("span", { class: "seal__half seal__half--r" }),
        el("span", { class: "seal__letter", text: S.recipient.charAt(0) })),
      actions);
    return p;
  }
  function openingPage() {
    const p = makePage("endpaper", "opening", "page--center");
    const [title, ...rest] = S.opening.lines;
    p.content.append(el("div", { class: "endpaper__card" },
      el("p", { class: "page-kicker", text: S.opening.kicker || "01 — An unexpected gift" }),
      el("h2", { class: "opening__title", text: title }),
      rest.map((l) => el("p", { class: "opening__line", text: l })),
      el("p", { class: "turn-hint", text: S.book.turnHint })));
    return p;
  }
  function contentsPage() {
    const p = makePage("text", "contents");
    p.list = el("ol", { class: "contents" });
    p.content.append(el("h2", { class: "page-title", text: S.book.contentsTitle }), p.list);
    return p;
  }
  const ORNAMENT_MARKUP = '<path d="M2 6h20M38 6h20" stroke="currentColor" stroke-width="1" fill="none"/><path d="M30 1.5l3.5 4.5-3.5 4.5-3.5-4.5z" fill="currentColor"/>';
  const ornament = () => { const o = svg(ORNAMENT_MARKUP, "ornament"); o.setAttribute("viewBox", "0 0 60 12"); return o; };
  function chapterPage(section, kicker, title, aside) {
    const p = makePage("text", section, "page--center chapter-page");
    put(p.content,
      el("p", { class: "page-kicker", text: kicker }),
      el("h2", { class: "page-title", text: title }),
      ornament(),
      aside ? el("p", { class: "aside", text: aside }) : null);
    return p;
  }

  function transitionPage(text) {
    const p = makePage("text", "scrapbook", "page--center");
    p.content.append(el("p", { class: "transition-text", text }));
    return p;
  }

  function backCoverPage() {
    const p = makePage("back-cover", "back", "page--center");
    p.node.append(el("div", { class: "cover__frame", "aria-hidden": "true" }));
    p.content.append(el("p", { class: "back-cover__text", text: S.book.endNote }));
    return p;
  }
  const blankPage = (kind = "endpaper", section = "blank") => makePage(kind, section);

  // ── envelope tiles ──
  const MOTIFS = {
    crescent: '<path d="M15 4a8 8 0 1 0 5 14A7 7 0 0 1 15 4z"/>',
    rain: '<path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.5 3.5 0 0 1 0 7z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 10c0-3 2.5-5 6-5 0 3.5-2.5 5-6 5z"/>',
    compass: '<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/>',
    "two-figures": '<circle cx="8.5" cy="8" r="2.5"/><circle cx="15.5" cy="8" r="2.5"/><path d="M4 19c0-3 2-5 4.5-5s4.5 2 4.5 5"/><path d="M11 19c0-3 2-5 4.5-5S20 16 20 19"/>',
    path: '<path d="M6 21c0-4 12-3 12-8S8 10 8 6s4-3 6-3"/>',
    star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7z"/>',
    coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3c-1 1 1 2 0 3M12.5 3c-1 1 1 2 0 3"/>',
    "gold-star": '<path d="M12 4l1.8 6.2L20 12l-6.2 1.8L12 20l-1.8-6.2L4 12l6.2-1.8z"/>',
  };
  let tileSeen = {};
  function envelopeTile(env) {
    const seen = el("span", { class: "env-tile__seen" });
    tileSeen[env.id] = seen;
    const btn = el("button", {
      class: `env-tile${env.special ? " env-tile--special" : ""}`, type: "button",
      style: `--c:${env.color}`, "aria-haspopup": "dialog", "data-env": env.id,
      onclick: () => openEnvelope(env, btn),
    },
      el("span", { class: "env-tile__body", "aria-hidden": "true" },
        el("span", { class: "env-tile__flap" }),
        el("span", { class: "env-tile__seal" }, svg(MOTIFS[env.motif] || MOTIFS.star))),
      el("span", { class: "env-tile__text" },
        env.kicker ? el("span", { class: "env-tile__kicker", text: env.kicker }) : null,
        el("span", { class: "env-tile__label", text: env.label }),
        seen));
    updateSeen(env.id);
    return el("li", {}, btn);
  }
  function updateSeen(id) {
    const s = state.env[id];
    if (tileSeen[id]) tileSeen[id].textContent = s && s.seen && s.seen.length ? "opened before" : "";
  }

  // ── assemble the whole book ──
  function buildPages(spread) {
    tileSeen = {};
    const sb = S.scrapbook, c = S.closing;
    const P = [coverPage(), openingPage()];
    const contents = contentsPage();
    P.push(contents);
    P.push(chapterPage("scrapbook", sb.kicker, sb.heading, sb.aside));

    // The letter flows continuously; each old photo sits right before its part of the text.
    const letter = [];
    sb.spreads.forEach((sp, i) => {
      letter.push({ split: false, defer: true, make: () => photoRow(sp.photo, i) });
      if (i === 0) letter.push({ split: false, make: () => el("p", { class: "salutation", text: sb.salutation }) });
      letter.push(...paraItems(sp.paragraphs));
    });
    letter.push(...paraItems(sb.continuation.paragraphs));
    letter.push({ split: false, make: () => el("div", {}, el("p", { class: "signoff", text: sb.signoff }), el("p", { class: "signature", text: sb.signature })) });
    P.push(...flow("scrapbook", null, letter));
    P.push(transitionPage(sb.transition));

    const intro = OW.intro.paragraphs;
    P.push(...flow("open-when", () => [el("p", { class: "page-kicker", text: S.openWhen.kicker }), el("h2", { class: "page-title", text: OW.intro.subtitle, style: "margin-bottom:.7em" })],
      [...paraItems(intro.slice(0, -1)), { text: intro[intro.length - 1], split: false, make: para("intro-last") }]));
    P.push(...flow("letters", null, OW.envelopes.map((env) => ({ split: false, make: () => envelopeTile(env) })),
      () => el("ul", { class: "env-grid", role: "list" })));

    // Closing: photos as a collage alongside the closing words.
    const photos = (c.photos || []).filter((ph) => ph && ph.src);
    const first = photos.slice(0, 2), last = photos.slice(2);
    const closing = [];
    if (first.length) closing.push({ split: false, defer: true, make: () => collage(first, 0) });
    c.lines.forEach((l) => closing.push({ text: l, split: true, make: para("closing-line") }));
    if (last.length) closing.push({ split: false, defer: true, make: () => collage(last, 1) });
    closing.push({ split: false, make: () => el("div", { class: "closing-sign" },
      el("p", { class: "signature", text: S.sender }),
      el("p", { class: "closing-tagline", text: c.tagline }),
      el("button", { class: "link-btn", type: "button", onclick: () => goToSection("letters", true) }, c.backLink)) });
    P.push(...flow("closing", () => [el("p", { class: "page-kicker", text: c.kicker }), el("h2", { class: "page-title closing-title", text: c.heading })], closing));

    if (spread && (P.length + 1) % 2) P.push(blankPage());
    P.push(backCoverPage());

    // folios + contents
    P.forEach((p, i) => { if (!["cover", "back-cover", "endpaper"].includes(p.kind)) p.folio.textContent = String(i); });
    const firstOf = (sec) => P.findIndex((p) => p.section === sec);
    [
      [S.opening.kicker || "01 — An unexpected gift", "opening"],
      [sb.kicker, "scrapbook"],
      [S.openWhen.kicker, "open-when"],
      [c.kicker, "closing"],
    ].forEach(([k, sec]) => {
      const [no, name] = k.split(" — ");
      const idx = firstOf(sec);
      contents.list.append(el("li", {}, el("button", { type: "button", onclick: () => goToIndex(idx) },
        el("span", {}, el("span", { class: "contents__no", text: no }), el("span", { class: "contents__name", text: name })),
        el("span", { class: "contents__page", text: `p. ${idx}` }))));
    });
    return P;
  }


  // ════════════════════════ Book mechanics ════════════════════════
  const book = $("#book");
  let pages = [], leaves = [], L = 0, spread = false, dims = null;
  const turning = new Set();
  const turnMs = () => (reducedMotion() ? 1 : 750);

  function computeDims() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const controlsH = $("#controls").offsetHeight || 56;
    const top = document.body.classList.contains("has-music") ? 52 : 8;
    const avH = vh - controlsH - top - 10;
    const isSpread = vw >= 860 && vw / vh > 1.1;
    let pw, ph;
    if (isSpread) {
      pw = Math.min((vw - 64) / 2, avH * 0.72, 540);
      ph = Math.min(avH, pw / 0.7);
    } else {
      // phones: use (almost) the whole screen
      pw = Math.min(vw - 14, 520);
      ph = Math.max(Math.min(avH, pw * 2.1), Math.min(avH, 360));
    }
    pw = Math.floor(pw); ph = Math.floor(ph);
    const fs = isSpread ? Math.min(18, pw / 23) : Math.max(16.5, Math.min(18, pw / 21.5));
    return { spread: isSpread, pw, ph, fs: fs.toFixed(2), pad: Math.round(Math.max(22, Math.min(40, pw * 0.072))) };
  }
  function applyDims(d) {
    root.style.setProperty("--pw", d.pw + "px");
    root.style.setProperty("--ph", d.ph + "px");
    root.style.setProperty("--fs", d.fs + "px");
    root.style.setProperty("--pad", d.pad + "px");
  }

  function buildLeaves() {
    book.replaceChildren();
    book.className = `book ${spread ? "book--spread" : "book--single"}`;
    leaves = [];
    const addLeaf = (front, back) => {
      front.node.classList.add("page--right");
      back.node.classList.add(spread ? "page--left" : "page--right");
      const f = el("div", { class: "face face--front" }, front.node);
      const b = el("div", { class: "face face--back" }, back.node);
      const leaf = el("div", { class: "leaf" }, f, b);
      book.append(leaf);
      leaves.push({ el: leaf, front: f, back: b, frontIdx: pages.indexOf(front), backIdx: pages.indexOf(back) });
    };
    if (spread) for (let i = 0; i < pages.length; i += 2) addLeaf(pages[i], pages[i + 1]);
    else pages.forEach((p) => addLeaf(p, blankPage(p.kind === "cover" ? "endpaper" : "text")));
  }

  function render() {
    const N = leaves.length;
    leaves.forEach((lf, i) => {
      const flipped = i < L;
      lf.el.classList.toggle("is-flipped", flipped);
      lf.el.style.zIndex = turning.has(i) ? N + 5 : flipped ? i + 1 : N - i;
      lf.front.inert = i !== L;
      lf.back.inert = !(spread && i === L - 1);
      lf.el.setAttribute("aria-hidden", i === L || (spread && i === L - 1) ? "false" : "true");
    });
    book.classList.toggle("is-closed-front", L === 0);
    book.classList.toggle("is-closed-back", L === N);
    $("#prev").disabled = L === 0;
    $("#next").disabled = L >= N - (spread ? 0 : 1);
    $("#status").textContent = statusText();
  }
  function statusText() {
    const N = leaves.length, last = pages.length - 2;
    if (L === 0) return "Cover";
    if (spread) return L === N ? "The end" : `${2 * L - 1}–${Math.min(2 * L, last)} of ${last}`;
    return L === pages.length - 1 ? "The end" : `${L} of ${last}`;
  }
  const currentIndex = () => (spread ? Math.max(0, 2 * L - 1) : L);
  const leafFor = (idx) => (spread ? (idx % 2 === 0 ? idx / 2 : (idx + 1) / 2) : idx);
  const maxL = () => (spread ? leaves.length : leaves.length - 1);

  function turnTo(target) {
    target = Math.max(0, Math.min(maxL(), target));
    if (target === L) return;
    if (Math.abs(target - L) > 1) return jumpTo(target);
    const i = target > L ? L : L - 1;
    const leaf = leaves[i].el;
    turning.add(i);
    leaf.classList.add("is-turning");
    L = target;
    render();
    setTimeout(() => { turning.delete(i); leaf.classList.remove("is-turning"); render(); }, turnMs() + 40);
  }
  function jumpTo(target) {
    const go = () => { book.classList.add("no-anim"); L = target; render(); void book.offsetWidth; book.classList.remove("no-anim"); };
    if (reducedMotion() || !book.animate) return go();
    book.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in" }).onfinish = () => {
      go();
      book.animate([{ opacity: 0, transform: getComputedStyle(book).transform.replace("none", "") + " translateY(6px)" }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    };
  }
  function goToIndex(idx, instant) {
    if (idx < 0) return;
    breakSeal();
    const t = leafFor(idx);
    if (instant) { book.classList.add("no-anim"); L = Math.min(t, maxL()); render(); void book.offsetWidth; book.classList.remove("no-anim"); }
    else turnTo(t);
  }
  function goToSection(sec, focusFirst) {
    const idx = pages.findIndex((p) => p.section === sec);
    goToIndex(idx);
    if (focusFirst && sec === "letters") setTimeout(() => { const t = book.querySelector('.face:not([inert]) .env-tile'); if (t) t.focus({ preventScroll: true }); }, 480);
  }
  function breakSeal() {
    const cover = pages[0] && pages[0].node;
    if (cover) cover.classList.add("seal-broken");
    if (!state.visited) { state.visited = true; save(); }
  }
  function openBook() {
    if (L !== 0) return;
    breakSeal();
    setTimeout(() => turnTo(1), reducedMotion() ? 0 : 360);
  }
  const next = () => (L === 0 ? openBook() : turnTo(L + 1));
  const prev = () => turnTo(L - 1);

  // ── input: tap edges, swipe, keys, controls ──
  let down = null, swiped = false;
  book.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; swiped = false; });
  book.addEventListener("pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; dx < 0 ? next() : prev(); }
  });
  book.addEventListener("click", (e) => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);
  book.addEventListener("click", (e) => {
    if (e.target.closest("button, a, input, label")) return;
    if (L === 0) return openBook();
    const r = book.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (spread ? x < 0.5 : x < 0.3) prev(); else next();
  });
  document.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Home") { e.preventDefault(); goToIndex(0); }
  });
  $("#next").addEventListener("click", next);
  $("#prev").addEventListener("click", prev);
  $("#to-contents").addEventListener("click", () => goToSection("contents"));
  $("#to-letters").addEventListener("click", () => goToSection("letters", true));

  // ════════════════════════ Envelope notes ════════════════════════
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function nextMessage(env) {
    const ids = env.messages.map((m) => m.id);
    let s = state.env[env.id];
    const valid = s && Array.isArray(s.order) && s.order.length === ids.length && ids.every((x) => s.order.includes(x));
    if (!valid) s = state.env[env.id] = { order: shuffle(ids), pos: 0, seen: [] };
    if (s.pos >= s.order.length) {
      const last = s.order[s.order.length - 1];
      let order;
      do { order = shuffle(ids); } while (ids.length > 1 && order[0] === last);
      s.order = order; s.pos = 0;
    }
    const id = s.order[s.pos++];
    if (!s.seen.includes(id)) s.seen.push(id);
    save();
    return { msg: env.messages.find((m) => m.id === id), index: s.pos, total: s.order.length };
  }
  const INLINE_REF = /([A-Z][A-Za-z'’-]+ \d+:\d+(?:[–-]\d+)?) \((https:\/\/quran\.com\/[^)\s]+)\)/g;
  function linkify(text) {
    const frag = document.createDocumentFragment();
    let last = 0, m;
    INLINE_REF.lastIndex = 0;
    while ((m = INLINE_REF.exec(text))) {
      frag.append(text.slice(last, m.index), el("a", { href: m[2], target: "_blank", rel: "noopener", text: m[1] }));
      last = m.index + m[0].length;
    }
    frag.append(text.slice(last));
    return frag;
  }
  function renderBlocks(blocks) {
    const out = [];
    let group = null;
    for (const b of blocks) {
      if (b.type === "p") { group = null; out.push(el("p", {}, linkify(b.text))); continue; }
      if (!group) { group = el("blockquote", { class: "ayah" }); out.push(group); }
      if (b.type === "arabic") group.append(el("p", { class: "ayah__ar", lang: "ar", dir: "rtl", text: b.text }));
      else if (b.type === "quote") group.append(el("p", { class: "ayah__en", text: b.text }));
      else if (b.type === "ref") group.append(el("p", { class: "ayah__ref" }, "— ", el("a", { href: b.url, target: "_blank", rel: "noopener", text: b.label })));
    }
    return out;
  }
  const noteDialog = $("#note-dialog");
  let currentEnv = null, returnFocus = null;
  function showNote(animate) {
    const { msg, index, total } = nextMessage(currentEnv);
    const body = $("#note-body");
    $("#note-title").textContent = msg.title || "";
    body.replaceChildren(...renderBlocks(msg.blocks));
    $("#note-progress").textContent = `Note ${index} of ${total}`;
    if (animate && !reducedMotion()) { body.classList.remove("is-swap"); void body.offsetWidth; body.classList.add("is-swap"); }
    $("#note").scrollTop = 0;
    updateSeen(currentEnv.id);
  }
  function openEnvelope(env, trigger) {
    currentEnv = env; returnFocus = trigger;
    $(".note-dialog__frame").style.setProperty("--c", env.color);
    $("#note-env-label").textContent = env.label;
    showNote(false);
    noteDialog.showModal();
    $("#note").focus({ preventScroll: true });
  }
  $("#note-next").addEventListener("click", () => { showNote(true); $("#note").focus({ preventScroll: true }); });

  function wireDialog(dlg, onClose) {
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    dlg.addEventListener("close", onClose);
    dlg.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const f = [...dlg.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dlg.contains(document.activeElement) || document.activeElement.id === "note")) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }
  wireDialog(noteDialog, () => { if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true }); });

  const lightbox = $("#lightbox");
  let lbReturn = null;
  function openLightbox(src, alt, caption, trigger) {
    lbReturn = trigger;
    const img = $("#lightbox-img");
    img.src = src; img.alt = alt || "";
    $("#lightbox-caption").textContent = caption || "";
    lightbox.showModal();
    $(".lightbox__close").focus();
  }
  wireDialog(lightbox, () => { if (lbReturn && lbReturn.isConnected) lbReturn.focus({ preventScroll: true }); });

  // ── music (off by default; starts only on tap) ──
  function setupMusic() {
    if (!S.music || !S.music.src) return;
    const box = $("#music"), btn = $("#music-btn"), label = $("#music-label"), audio = $("#music-audio");
    audio.src = mediaUrl(S.music.src, "audio");
    if (S.music.title) btn.title = S.music.title;
    box.hidden = false;
    document.body.classList.add("has-music");
    btn.addEventListener("click", async () => {
      if (audio.paused) {
        try { await audio.play(); btn.setAttribute("aria-pressed", "true"); label.textContent = "Pause music"; }
        catch (err) { console.warn("[gift] Music could not play:", err); label.textContent = "Music unavailable"; }
      } else { audio.pause(); btn.setAttribute("aria-pressed", "false"); label.textContent = "Play music"; }
    });
    audio.addEventListener("error", () => { label.textContent = "Music unavailable"; });
  }

  // ════════════════════════ Build / rebuild ════════════════════════
  function build(keep) {
    dims = computeDims();
    spread = dims.spread;
    applyDims(dims);
    pages = buildPages(spread);
    buildLeaves();
    let idx = 0;
    if (keep && keep.section && keep.section !== "cover") {
      const sec = keep.section === "blank" ? "closing" : keep.section;
      const f = pages.findIndex((p) => p.section === sec);
      const count = pages.filter((p) => p.section === sec).length;
      idx = Math.max(0, f + Math.min(keep.offset || 0, Math.max(0, count - 1)));
    }
    book.classList.add("no-anim");
    L = Math.min(leafFor(idx), maxL());
    if (L > 0) pages[0].node.classList.add("seal-broken");
    render();
    void book.offsetWidth;
    book.classList.remove("no-anim");
  }
  function here() {
    const i = currentIndex(), p = pages[i];
    if (!p) return { section: "cover" };
    return { section: p.section, offset: i - pages.findIndex((q) => q.section === p.section) };
  }
  function rebuildKeepingPlace() {
    if (turning.size || document.querySelector("dialog[open]")) return setTimeout(rebuildKeepingPlace, 400);
    build(here());
  }
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const d = computeDims();
      if (d.spread === dims.spread && Math.abs(d.pw - dims.pw) < 8 && Math.abs(d.ph - dims.ph) < 8) return;
      rebuildKeepingPlace();
    }, 220);
  });

  // Learn each photo's shape before laying out pages, so text flows around them exactly.
  function preloadPhotos() {
    const srcs = [...S.scrapbook.spreads.map((s) => s.photo && s.photo.src), ...(S.closing.photos || []).map((p) => p && p.src)]
      .filter(Boolean).map((s) => mediaUrl(s, "image"));
    return Promise.all(srcs.map((src) => new Promise((resolve) => {
      const im = new Image();
      im.referrerPolicy = "no-referrer";
      im.onload = () => { if (im.naturalWidth) ratios[src] = im.naturalWidth / im.naturalHeight; resolve(); };
      im.onerror = () => resolve();
      im.src = src;
    })));
  }

  async function init() {
    setupMusic();
    const photos = preloadPhotos();
    let photosDone = false;
    photos.then(() => { photosDone = true; });
    try { await Promise.race([Promise.all([document.fonts.ready, photos]), new Promise((r) => setTimeout(r, 3500))]); } catch { /* ignore */ }
    const hash = location.hash.slice(1);
    const start = hash === "open-when" || hash === "letters" ? "letters" : hash === "closing" ? "closing" : null;
    build(start ? { section: start } : null);
    if (start) breakSeal();
    if (!photosDone) photos.then(rebuildKeepingPlace); // slow connection: re-layout once photos arrive
  }
  init();
})();
