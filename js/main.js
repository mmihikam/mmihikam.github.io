/**
 * PAGE BUILDER
 * ---------------------------------------------------------------------------
 * Reads window.SITE (js/data.js) and builds the page, then wires up the
 * draggable windows. You shouldn't need to edit this file to change content.
 */
(function () {
  "use strict";

  const D = window.SITE;
  const P = D.person;
  const app = document.getElementById("app");
  const page = document.body.getAttribute("data-page") || "home";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------- helpers */
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ext = (u) => (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "");
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const fig = (name) => (window.FIGURES && window.FIGURES[name]) || "";
  const year = new Date().getFullYear();

  /* ---------------------------------------------------------- svg pieces */
  // Wordmark: the full name set wide, like the badge on a piece of hi-fi gear
  const wordmark = (cls = "") => `<span class="mark ${cls}">${esc(P.fullName)}</span>`;

  // The cusp that the frame's side edges pinch into, with a line out to a label
  const horn = (side, label) => `
    <div class="horn horn--${side}" aria-hidden="true">
      <svg viewBox="0 0 40 220" preserveAspectRatio="none"><path d="M1 0 C 1 70, 6 100, 40 110 C 6 120, 1 150, 1 220" /></svg>
      <span class="horn-line"></span><span class="horn-label">${esc(label)}</span>
    </div>`;

  // Strip with spikes at both ends: "▶▶▶ ——— LABEL ——— ◀◀◀"
  const spikes = `<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M0 0 C 4 24, 14 30, 40 30 C 14 30, 4 36, 0 60 Z M46 10 C 49 24, 54 30, 72 30 C 54 30, 49 36, 46 50 Z M78 20 C 80 26, 84 30, 96 30 C 84 30, 80 34, 78 40 Z"/></svg>`;
  const strip = (label) => `
    <div class="strip" aria-hidden="true">
      <span class="strip-spikes">${spikes}</span>
      <span class="strip-rule"><i></i><i></i></span>
      ${label ? `<span class="strip-label">${esc(label)}</span>
      <span class="strip-rule"><i></i><i></i></span>` : ""}
      <span class="strip-spikes strip-spikes--r">${spikes}</span>
    </div>`;

  // Corner ruler: a line with an end dot, a pill tick and a number
  const ruler = (corner, h, v) => `
    <div class="ruler ruler--${corner}" aria-hidden="true">
      <span class="ruler-h"><b></b><em>${esc(h)}</em></span>
      <span class="ruler-v"><b></b><em>${esc(v)}</em></span>
    </div>`;

  const play = `<svg class="play" viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0 L10 6 L0 12 Z"/></svg>`;
  const tab = (label, attrs) => `<button class="tab" type="button" ${attrs}>${play}<span>${esc(label)}</span></button>`;
  const roman = (n) => [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]
    .reduce((out, [v, r]) => { while (n >= v) { out += r; n -= v; } return out; }, "");

  /* ----------------------------------------------------------------- keys */
  // Line glyphs for the transport keys on the home window
  const G = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const glyphs = {
    about: G(`<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.6-7 8-7s8 2.5 8 7"/>`),
    work: G(`<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 12.5l9 4 9-4M3 17l9 4 9-4"/>`),
    experience: G(`<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V4h6v3M3 12.5h18"/>`),
    links: G(`<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>`),
    contact: G(`<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 7l9 6 9-6"/>`),
    resume: G(`<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>`),
  };
  const keys = [
    ["about", "About"],
    ["work", "Work"],
    ["experience", "Experience"],
    ["links", "Links"],
    ["contact", "Contact"],
  ].concat(P.resume ? [["resume", "Résumé"]] : []);

  // Window title bar: number box, title, a rule like the screen strips, close key
  function bar(title, no, closable, id) {
    return `
      <div class="win-bar">
        ${no ? `<span class="win-no">${esc(no)}</span>` : ""}
        <${closable ? "h2" : "p"} class="win-title"${id ? ` id="${id}"` : ""}>${esc(title)}</${closable ? "h2" : "p"}>
        <span class="win-rule" aria-hidden="true"><i></i><i></i></span>
        ${closable ? `<button class="win-x" type="button" aria-label="Close ${esc(title)}"><span aria-hidden="true"></span></button>` : ""}
      </div>`;
  }

  /* --------------------------------------------------------------- chrome */
  function header() {
    return `
      <a class="skip" href="#main">Skip to content</a>
      <header class="hdr" id="hdr">
        <p class="hdr-a lbl">Industrial engineering<br>Minor in ${esc(P.minor.toLowerCase())}</p>
        <a class="hdr-mid" href="#top" aria-label="${esc(P.fullName)}, back to top">${wordmark()}</a>
        <div class="hdr-r">
          <p class="hdr-c lbl">${esc(P.school)}<br>${esc(P.city)}</p>
          <button class="mode" type="button" aria-label="Switch to dark mode" data-mode>
            <svg class="mode-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>
            <svg class="mode-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>
          </button>
          <button class="hdr-d lbl" type="button" data-window="contact">Contact</button>
        </div>
      </header>`;
  }

  function preloader() {
    if (page === "404" || reduceMotion || sessionStorage.getItem("seen")) return "";
    return `
      <div class="pre" aria-hidden="true">
        ${ruler("tl", "88.2", "134.22")}${ruler("tr", "88.2", "134.22")}${ruler("bl", "88.2", "134.22")}${ruler("br", "88.2", "134.22")}
        <div class="pre-mid">${wordmark("mark--pre")}<p class="lbl pre-count">Loading <span data-count>000</span>%</p></div>
      </div>`;
  }

  /* ----------------------------------------------------------------- home */
  function hero() {
    return `
      <section class="screen hero" id="top" aria-label="Home">
        <div class="frame frame--notch"></div>
        ${ruler("tl", "40.4259° N, 86.9081° W", "West Lafayette")}${ruler("tr", `IE ’${P.classOf.slice(-2)}`, "Purdue")}
        ${horn("l", "Side A")}${horn("r", "Side B")}
        <div class="win win--home" data-home>
          ${bar("Home", "", false)}
          <div class="win-body home">
            <h1 class="home-name">${esc(P.fullName)}</h1>
            <p class="home-sub">${esc(D.home.sub)}</p>
            <ul class="keys">
              ${keys.map(([k, l]) => `<li><button type="button" class="key" data-window="${k}">${glyphs[k]}<span>${esc(l)}</span></button></li>`).join("")}
            </ul>
          </div>
          <div class="home-foot lbl"><span>${esc(P.degree)}, minor in ${esc(P.minor)}</span><span>Drag the bar to move this window</span></div>
        </div>
        <div class="screen-foot">
          <p class="lbl">No. 001 &nbsp; Portfolio &nbsp; ${year}<br>Email ${esc(P.email)}</p>
        </div>
      </section>`;
  }

  function marquee() {
    const run = `<span>${esc(P.fullName)}</span>`.repeat(3);
    return `
      <section class="screen big" aria-label="${esc(P.fullName)}">
        <div class="frame"></div>
        ${strip(`${P.degree.replace("B.S. ", "")}, ${P.school}`)}
        <div class="big-track" aria-hidden="true"><div class="big-run">${run}</div><div class="big-run">${run}</div></div>
        <div class="big-card">${fig("cadPart")}</div>
        <div class="screen-foot">
          <p class="lbl"><span class="xx">XX1</span>Side A: process improvement<br>Side B: product design</p>
          <p class="lbl">Fig. 00<br>Gear assembly, exploded view</p>
        </div>
        ${tab("About me", 'data-window="about"')}
      </section>`;
  }

  // Experience: internships first, then school
  function experienceScreen() {
    const row = (e, i) => `
      <li class="xp-row">
        <span class="xx">${pad(i + 1)}</span>
        <div class="xp-head">
          <h3 class="xp-org">${esc(e.org)}</h3>
          <p class="lbl">${esc(e.title)}${e.place ? `, ${esc(e.place)}` : ""}</p>
        </div>
        <p class="lbl xp-time">${esc(e.time)}</p>
        <div class="xp-body">
          <p>${esc(e.text)}</p>
          ${e.points.length ? `<ul class="w-bullets">${e.points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          ${e.project ? `<button class="w-btn" type="button" data-window="file-${esc(e.project)}">${play}See the project</button>` : ""}
          ${e.link ? `<a class="w-btn" href="${esc(e.link)}"${ext(e.link)}>${play}${esc(e.linkLabel || "Open")}</a>` : ""}
        </div>
      </li>`;
    return `
      <section class="screen xp" id="experience" aria-labelledby="xp-t">
        <div class="frame"></div>
        ${strip("Experience")}
        <div class="xp-in">
          <h2 class="xp-h" id="xp-t">Experience</h2>
          <ol class="xp-list">
            ${D.experience.map(row).join("")}
          </ol>
        </div>
        <div class="screen-foot">
          <p class="lbl">Internships and leadership</p>
          <p class="lbl">${esc(P.city)}</p>
        </div>
      </section>`;
  }

  function projectScreen(p, i) {
    return `
      <section class="screen sheet" id="${esc(p.id)}" aria-labelledby="${esc(p.id)}-t">
        <div class="frame"></div>
        ${strip(`Fig. ${pad(i + 1)}  ${p.title}`)}
        <button class="sheet-fig" type="button" data-window="file-${esc(p.id)}" aria-label="Open the ${esc(p.title)} file">${fig(p.figure)}<span class="fig-tip" aria-hidden="true">${play}Open file</span></button>
        <div class="screen-foot">
          <div class="sheet-id">
            <span class="xx">${pad(i + 1)}</span>
            <div>
              <h2 class="sheet-title" id="${esc(p.id)}-t">${esc(p.title)}</h2>
              <p class="lbl">${esc(p.org)}, ${esc(p.year)}</p>
            </div>
          </div>
          <p class="lbl sheet-cat">${esc(p.category)}<br>Fig. ${pad(i + 1)} of ${pad(D.projects.length)}</p>
        </div>
        ${tab("Open file", `data-window="file-${esc(p.id)}"`)}
      </section>`;
  }

  function contactScreen() {
    return `
      <section class="screen deep" id="contact" aria-labelledby="contact-t">
        <div class="frame"></div>
        ${strip("")}
        <h2 class="deep-h" id="contact-t"><span>Get in</span> <span>touch</span></h2>
        <ul class="deep-links">
          <li><a href="mailto:${esc(P.email)}">${esc(P.email)}</a></li>
          <li><a href="${esc(P.linkedin)}"${ext(P.linkedin)}>LinkedIn</a></li>
          ${P.resume ? `<li><a href="${esc(P.resume)}"${ext(P.resume)}>Résumé</a></li>` : ""}
        </ul>
        <div class="screen-foot">
          <p class="lbl foot-mark"><span class="xx">${roman(year)}</span><span>${esc(P.city)}</span></p>
          <p class="lbl">${esc(P.school)}<br>Class of ${esc(P.classOf)}</p>
        </div>
      </section>`;
  }

  function notFound() {
    return `
      <section class="screen deep nf" aria-labelledby="nf-t">
        <div class="frame"></div>
        ${strip("Error 404")}
        <h1 class="deep-h" id="nf-t"><span>Lost</span> <span>track</span></h1>
        <p class="nf-text">This page doesn’t exist, or it moved.</p>
        <ul class="deep-links"><li><a href="index.html">Back to the home page</a></li></ul>
      </section>`;
  }

  /* --------------------------------------------------------------- render */
  app.innerHTML =
    preloader() + header() +
    `<main id="main">${page === "404" ? notFound() : hero() + experienceScreen() + marquee() + D.projects.map(projectScreen).join("") + contactScreen()}</main>`;

  /* ============================================================ windows */
  // Content for each window. Any element with data-window="<name>" opens one.
  const section = (label, body) => `<h3 class="w-h">${esc(label)}</h3>${body}`;
  const chips = (items) => `<ul class="chips">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  const extLink = (label, url) => `<a class="w-link" href="${esc(url)}"${ext(url)}>${esc(label)}</a>`;

  const windows = {
    about: () => ({
      title: "About",
      body: `
        <div class="w-who">
          <div class="w-avatar">${P.portrait ? `<img src="${esc(P.portrait)}" alt="${esc(P.fullName)}">` : `<span aria-hidden="true">${esc(P.fullName.split(" ").map((w) => w[0]).join(""))}</span>`}</div>
          <div>
            <p class="w-name">${esc(P.fullName)}</p>
            <p>${esc(P.degree)}</p>
            <p>Minor in ${esc(P.minor)}</p>
            <p>${esc(P.school)}</p>
            <p>Class of ${esc(P.classOf)}, ${esc(P.city)}</p>
          </div>
        </div>
        ${D.about.intro.map((t) => `<p class="w-p">${esc(t)}</p>`).join("")}
        ${D.about.skills.map((g) => section(g.group, chips(g.items))).join("")}
        ${D.about.courses && D.about.courses.length ? section("Relevant coursework", `<ul class="w-bullets">${D.about.courses.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`) : ""}`,
    }),
    work: () => ({
      title: "Work",
      body: `
        <ol class="w-list">
          ${D.projects.map((p, i) => `
            <li>
              <span class="w-num">${pad(i + 1)}</span>
              <div><p class="w-strong">${esc(p.title)}</p><p class="w-meta">${esc(p.org)}, ${esc(p.year)}</p></div>
              <button type="button" class="w-btn" data-window="file-${esc(p.id)}">Open file</button>
            </li>`).join("")}
        </ol>`,
    }),
    experience: () => ({
      title: "Experience",
      body: `
        <ol class="w-list w-list--time">
          ${D.experience.map((e) => `<li><div><p class="w-strong">${esc(e.org)}</p><p class="w-meta">${esc(e.title)}${e.place ? `, ${esc(e.place)}` : ""}<br>${esc(e.time)}</p><p class="w-p">${esc(e.text)}</p>${e.points.length ? `<ul class="w-bullets w-p">${e.points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</div></li>`).join("")}
        </ol>`,
    }),
    links: () => ({
      title: "Links",
      body: `
        <ul class="w-links">
          <li>${extLink("LinkedIn", P.linkedin)}</li>
          <li>${extLink("GitHub", P.github)}</li>
          ${D.projects.filter((p) => p.link).map((p) => `<li>${extLink(`${p.title}: ${p.linkLabel.toLowerCase()}`, p.link)}</li>`).join("")}
          ${P.resume ? `<li>${extLink("Résumé (PDF)", P.resume)}</li>` : ""}
          <li>${extLink(`Email: ${P.email}`, "mailto:" + P.email)}</li>
        </ul>
        <p class="w-note">Links open in a new tab.</p>`,
    }),
    contact: () => ({
      title: "Contact",
      body: `
        <p class="w-p">Email me at: <a class="w-link" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p>
        <p class="w-actions"><a class="w-btn w-btn--solid" href="mailto:${esc(P.email)}">Email me</a>${extLink("LinkedIn", P.linkedin)}</p>`,
    }),
    resume: () => ({
      title: "Résumé",
      body: `<p class="w-p">${extLink("Open the résumé (PDF)", P.resume)}</p>`,
    }),
  };
  D.projects.forEach((p, i) => {
    windows["file-" + p.id] = () => ({
      title: p.title,
      no: pad(i + 1),
      wide: true,
      body: `
        <p class="w-kicker">Fig. ${pad(i + 1)} of ${pad(D.projects.length)}, ${esc(p.category)}</p>
        <p class="w-name">${esc(p.title)}</p>
        <p class="w-tag">${esc(p.tagline)}</p>
        <dl class="w-meta-grid">
          <div><dt>Where</dt><dd>${esc(p.org)}</dd></div>
          <div><dt>Year</dt><dd>${esc(p.year)}</dd></div>
          <div><dt>Tools</dt><dd>${chips(p.stack)}</dd></div>
        </dl>
        ${p.link ? `<p class="w-actions"><a class="w-btn w-btn--solid" href="${esc(p.link)}"${ext(p.link)}>${esc(p.linkLabel)}</a></p>` : ""}
        ${section("Overview", `<p class="w-p">${esc(p.overview)}</p>`)}
        ${section("The problem", `<p class="w-p">${esc(p.problem)}</p>`)}
        ${section(p.group ? "What we did" : "What I did", `<p class="w-p">${esc(p.approach)}</p>`)}
        ${p.schematic ? section("Schematic", `<div class="w-fig">${fig(p.schematic)}</div><p class="w-note">Redrawn from our LTspice schematic.</p>`) : ""}
        ${p.parts.length ? section("Parts", chips(p.parts)) : ""}
        ${p.results.length ? section("Results", `<ul class="w-bullets">${p.results.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`) : ""}
        ${p.reflection ? section("Looking back", `<p class="w-p">${esc(p.reflection)}</p>`) : ""}
        ${p.team.length > 1 ? section("Team", `<ul class="w-team">${p.team.map((t) => `<li>${esc(t.name)}${t.role ? `<span>${esc(t.role)}</span>` : ""}</li>`).join("")}</ul>`) : ""}`,
    });
  });

  let zTop = 300, spawn = 0;
  const open = new Map();

  function openWindow(name, opener) {
    if (!windows[name]) return;
    if (open.has(name)) { raise(open.get(name)); open.get(name).focus(); return; }
    const spec = windows[name]();
    const el = document.createElement("div");
    el.className = "win win--float" + (spec.wide ? " win--wide" : "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-labelledby", `w-${name}-t`);
    el.tabIndex = -1;
    el.innerHTML = bar(spec.title, spec.no, true, `w-${name}-t`) + `<div class="win-body">${spec.body}</div>`;
    document.body.appendChild(el);
    const r = el.getBoundingClientRect();
    const off = (spawn++ % 6) * 26;
    place(el, Math.max(12, innerWidth - r.width - 60 - off * 1.5), 96 + off);
    if (innerWidth < 700) place(el, (innerWidth - r.width) / 2, 80 + (off % 3) * 10);
    el._opener = opener;
    open.set(name, el);
    raise(el);
    el.focus();
    el.querySelector(".win-x").addEventListener("click", () => closeWindow(name));
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeWindow(name); } });
    makeDraggable(el);
  }

  function closeWindow(name) {
    const el = open.get(name);
    if (!el) return;
    open.delete(name);
    el.remove();
    if (el._opener && document.contains(el._opener)) el._opener.focus();
  }

  function raise(el) { el.style.zIndex = ++zTop; }

  // Keep a window inside the browser window
  // The body may slide off screen; the title bar always stays inside the browser window
  function place(el, x, y) {
    const w = el.offsetWidth, bar = el.querySelector(".win-bar").offsetHeight;
    x = Math.min(Math.max(x, 0), Math.max(0, innerWidth - w));
    y = Math.min(Math.max(y, 0), innerHeight - bar);
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
  }

  function makeDraggable(el) {
    const bar = el.querySelector(".win-bar");
    const isHome = el.hasAttribute("data-home");
    let sx = 0, sy = 0, ox = 0, oy = 0;
    el.addEventListener("pointerdown", () => raise(el));
    bar.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      sx = e.clientX; sy = e.clientY;
      if (isHome) { ox = el._tx || 0; oy = el._ty || 0; } else { ox = el.offsetLeft; oy = el.offsetTop; }
      bar.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
    });
    bar.addEventListener("pointermove", (e) => {
      if (!bar.hasPointerCapture(e.pointerId)) return;
      const x = ox + e.clientX - sx, y = oy + e.clientY - sy;
      if (isHome) moveHome(el, x, y);
      else place(el, x, y);
    });
    const end = (e) => { if (bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId); el.classList.remove("is-dragging"); };
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
  }

  // The home window moves by transform; clamp it to the frame of its screen
  function moveHome(el, x, y) {
    const sec = el.offsetParent, m = 14, bar = el.querySelector(".win-bar").offsetHeight;
    const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdr")) || 88;
    const minX = m - el.offsetLeft, maxX = sec.clientWidth - m - el.offsetLeft - el.offsetWidth;
    const minY = hdr + m - el.offsetTop, maxY = sec.clientHeight - m - el.offsetTop - bar;
    x = Math.min(Math.max(x, Math.min(minX, 0)), Math.max(maxX, 0));
    y = Math.min(Math.max(y, Math.min(minY, 0)), Math.max(maxY, 0));
    el._tx = x; el._ty = y;
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  // After a resize, pull every window back inside
  addEventListener("resize", () => {
    open.forEach((el) => place(el, el.offsetLeft, el.offsetTop));
    const h = app.querySelector("[data-home]");
    if (h && h._tx != null) moveHome(h, h._tx, h._ty);
  });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-window]");
    if (!t) return;
    e.preventDefault();
    openWindow(t.getAttribute("data-window"), t);
  });

  // The home window can be dragged around its screen too
  const home = app.querySelector("[data-home]");
  if (home) makeDraggable(home);

  // Deep link: index.html#file-theremin opens that project's window
  if (/^#file-/.test(location.hash) && windows[location.hash.slice(1)]) {
    const id = location.hash.slice(6);
    const target = document.getElementById(id);
    if (target) target.scrollIntoView();
    openWindow(location.hash.slice(1), null);
  }

  /* ---------------------------------------------------------- behaviors */
  // Drawings: an "open file" tag follows the cursor
  app.querySelectorAll(".sheet-fig").forEach((b) => {
    const tip = b.querySelector(".fig-tip");
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      tip.style.transform = `translate(${Math.round(e.clientX - r.left + 18)}px, ${Math.round(e.clientY - r.top + 22)}px)`;
    });
  });

  // Dark mode: the same palette, reversed. The choice is kept between visits.
  const root = document.documentElement, modeBtn = app.querySelector("[data-mode]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const setTheme = (dark) => {
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    if (modeBtn) modeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    if (themeMeta) themeMeta.content = dark ? "#29353c" : "#aac7d8";
  };
  setTheme(root.dataset.theme === "dark");
  if (modeBtn) modeBtn.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    setTheme(dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
  });

  // Snow: type "snow" anywhere, or tap the year in the last footer five times quickly.
  // Drawn on one canvas: flakes fall, land on the pile, stack up, and the settled pile can be pushed around with the mouse.
  let snow = null;
  function toggleSnow() {
    if (snow) { snow.classList.add("snow--off"); const s = snow; snow = null; s._stop(); setTimeout(() => s.remove(), 1200); return; }
    snow = document.createElement("div");
    snow.className = "snow"; snow.setAttribute("aria-hidden", "true");
    const cv = document.createElement("canvas");
    snow.appendChild(cv);
    snow._stop = runSnow(cv);
    document.body.appendChild(snow);
  }

  function runSnow(cv) {
    const ctx = cv.getContext("2d");
    const glyphs = ["❄", "❅", "❆", "✼", "❉", "*"], specks = ["dot", "dot", "glow", "ring"];
    const font = `"Segoe UI Symbol", "Apple Symbols", "DejaVu Sans", ${getComputedStyle(document.body).fontFamily}`;
    const slow = matchMedia("(prefers-reduced-motion: reduce)").matches ? .35 : 1;
    const G = .22, STEP = 1000 / 60;
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now(), acc = 0, cap = 0;
    const sprites = new Map(), falling = [], pile = [];
    const mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };

    // pre-rendered flake images, so hundreds of glyphs stay cheap to draw
    function sprite(kind, size) {
      const key = kind + size;
      if (sprites.has(key)) return sprites.get(key);
      const box = Math.ceil(size * 1.5 + 6), c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = c.height = Math.ceil(box * dpr); g.scale(dpr, dpr);
      const m = box / 2;
      g.shadowColor = "rgba(41, 53, 60, .35)"; g.shadowBlur = 2 * dpr;
      g.fillStyle = g.strokeStyle = "#fff";
      if (kind === "dot") { g.beginPath(); g.arc(m, m, size / 2, 0, 7); g.fill(); }
      else if (kind === "glow") {
        g.shadowColor = "rgba(255, 255, 255, .7)"; g.shadowBlur = 5 * dpr;
        g.beginPath(); g.arc(m, m, size / 2, 0, 7); g.fill();
      } else if (kind === "ring") { g.lineWidth = 1.5; g.beginPath(); g.arc(m, m, size / 2 - .75, 0, 7); g.stroke(); }
      else { g.font = `${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(kind + "︎", m, m + size * .05); }
      const s = { c, box };
      sprites.set(key, s);
      return s;
    }

    function makeFlake(i, scatter) {
      const speck = i % 3 === 2; // roughly 1 in 3 is a small speck
      const kind = speck ? specks[i % specks.length] : glyphs[i % glyphs.length];
      const size = Math.round(speck ? (kind === "ring" ? 6 + Math.random() * 5 : 3 + Math.random() * 3) : 10 + Math.random() * 16);
      return {
        kind, size, r: speck ? Math.max(size / 2, 2) : size * .36,
        alpha: .55 + Math.random() * .45,
        x: Math.random() * W, y: scatter ? Math.random() * H : -20 - Math.random() * 40,
        sway: (speck ? 15 : 30) * Math.random(), phase: Math.random() * 7, freq: .3 + Math.random() * .4,
        speed: (H + 60) / ((speck ? 13 + Math.random() * 10 : 9 + Math.random() * 12 - size / 6) * 1000),
        angle: Math.random() * 6.28, spin: (Math.random() - .5) * .0006 * (speck ? 0 : 1),
      };
    }

    function resize() {
      const oldH = H;
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      sprites.clear();
      cap = Math.round(Math.min(1040, Math.max(320, W * .64)));
      if (oldH) for (const p of pile) { p.y += H - oldH; p.py += H - oldH; p.x = Math.min(p.x, W - p.r); p.px = p.x; }
    }

    // surface height of the pile, in 6px columns, so falling flakes know where to land
    const COL = 6; let surface = [];
    function updateSurface() {
      surface = new Array(Math.ceil(W / COL) + 1).fill(H);
      for (const p of pile) {
        const a = Math.max(0, Math.floor((p.x - p.r) / COL)), b = Math.min(surface.length - 1, Math.floor((p.x + p.r) / COL));
        for (let i = a; i <= b; i++) if (p.y - p.r < surface[i]) surface[i] = p.y - p.r;
      }
    }

    function physics() {
      // verlet: velocity is the difference from the last position
      for (const p of pile) {
        const vx = (p.x - p.px) * .97, vy = (p.y - p.py) * .97;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + G;
        p.angle += vx * .06;
      }
      // spatial grid for neighbour checks
      const cell = 24, grid = new Map();
      for (let i = 0; i < pile.length; i++) {
        const p = pile[i], k = ((p.x / cell) | 0) * 4096 + ((p.y / cell + 64) | 0);
        (grid.get(k) || grid.set(k, []).get(k)).push(i);
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < pile.length; i++) {
          const p = pile[i], cx = (p.x / cell) | 0, cy = (p.y / cell + 64) | 0;
          for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
            const list = grid.get(gx * 4096 + gy); if (!list) continue;
            for (const j of list) {
              if (j <= i) continue;
              const q = pile[j], dx = q.x - p.x, dy = q.y - p.y, min = p.r + q.r, d2 = dx * dx + dy * dy;
              if (d2 >= min * min || d2 === 0) continue;
              const d = Math.sqrt(d2), push = (min - d) / d * .5;
              p.x -= dx * push; p.y -= dy * push; q.x += dx * push; q.y += dy * push;
              // a little stickiness, so flakes heap up instead of flowing flat like sand
              p.px += (p.x - p.px) * .12; q.px += (q.x - q.px) * .12;
            }
          }
        }
        for (const p of pile) {
          if (p.y > H - p.r) { p.y = H - p.r; p.px += (p.x - p.px) * .35; } // floor, with friction
          if (p.x < p.r) { p.x = p.r; p.px = p.x; } else if (p.x > W - p.r) { p.x = W - p.r; p.px = p.x; }
        }
      }
      // the mouse shoves anything it passes through, in the direction it is moving
      if (performance.now() - mouse.t < 80) {
        const R = 42;
        for (const p of pile) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
          if (d > R + p.r || d === 0) continue;
          const f = 1 - d / (R + p.r);
          let ix = (mouse.vx * .35 + dx / d * 2.5) * f, iy = (mouse.vy * .35 + dy / d * 2.5 - 1.5) * f;
          const m = Math.hypot(ix, iy); if (m > 9) { ix *= 9 / m; iy *= 9 / m; }
          p.px -= ix; p.py -= iy;
        }
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(now - last, 50); last = now;
      updateSurface();
      for (let i = 0; i < falling.length; i++) {
        const f = falling[i];
        f.y += f.speed * dt * slow;
        f.angle += f.spin * dt * slow;
        const sx = f.x + Math.sin(now / 1000 * f.freq + f.phase) * f.sway;
        const col = surface[Math.max(0, Math.min(surface.length - 1, Math.floor(sx / COL)))];
        if (f.y + f.r >= col) {
          if (pile.length < cap) pile.push({ kind: f.kind, size: f.size, r: f.r, alpha: f.alpha, angle: f.angle, x: sx, y: col - f.r, px: sx, py: col - f.r - 1 });
          falling[i] = makeFlake(i, false);
        }
      }
      acc += dt;
      while (acc >= STEP) { physics(); acc -= STEP; }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const draw = (f, x, y) => {
        const s = sprite(f.kind, f.size);
        ctx.globalAlpha = f.alpha;
        ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
        if (f.angle) ctx.rotate(f.angle);
        ctx.drawImage(s.c, -s.box / 2, -s.box / 2, s.box, s.box);
      };
      for (const f of falling) draw(f, f.x + Math.sin(now / 1000 * f.freq + f.phase) * f.sway, f.y);
      for (const p of pile) draw(p, p.x, p.y);
      ctx.globalAlpha = 1;
    }

    function onMove(e) {
      const t = performance.now();
      if (t - mouse.t < 100) { mouse.vx = e.clientX - mouse.x; mouse.vy = e.clientY - mouse.y; } else { mouse.vx = mouse.vy = 0; }
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = t;
    }

    resize();
    const n = Math.min(130, Math.round(innerWidth / 12));
    for (let i = 0; i < n; i++) falling.push(makeFlake(i, true));
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); removeEventListener("pointermove", onMove); };
  }
  let typed = "";
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "snow") { typed = ""; toggleSnow(); }
  });
  const yearMark = app.querySelector(".foot-mark .xx");
  if (yearMark) {
    let taps = [];
    yearMark.addEventListener("click", () => {
      const now = Date.now();
      taps = taps.filter((t) => now - t < 2500).concat(now);
      if (taps.length >= 5) { taps = []; toggleSnow(); }
    });
  }

  // Preloader: counts to 100, then lifts away (once per visit)
  const pre = app.querySelector(".pre");
  if (pre) {
    sessionStorage.setItem("seen", "1");
    const out = pre.querySelector("[data-count]");
    const t0 = performance.now(), dur = 1100;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      out.textContent = pad(Math.round(100 * k * k * (3 - 2 * k)), 3);
      if (k < 1) requestAnimationFrame(step);
      else { pre.classList.add("pre--done"); setTimeout(() => pre.remove(), 800); }
    };
    requestAnimationFrame(step);
  }
})();
