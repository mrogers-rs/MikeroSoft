(() => {
  const games = window.MIKEROSOFT_GAMES;
  const stage = document.getElementById("stage");
  const dots = document.getElementById("dots");
  const title = document.getElementById("info-title");
  const tagline = document.getElementById("info-tagline");
  const chips = document.getElementById("info-chips");
  const play = document.getElementById("play");
  const root = document.documentElement;
  const n = games.length;
  const STORE = "mikerosoft:last";

  document.getElementById("year").textContent = new Date().getFullYear();

  // Start on the game named in ?game= or #id, else the last one played.
  const want = new URLSearchParams(location.search).get("game") || location.hash.slice(1) || localStorage.getItem(STORE);
  let index = Math.max(0, games.findIndex((g) => g.id === want));
  let dragOffset = 0; // in cards, while dragging

  const cards = games.map((g, i) => {
    const el = document.createElement("div");
    el.className = "card" + (g.status === "soon" ? " soon" : "");
    el.style.setProperty("--c", g.accent);
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", `${g.title}, ${i + 1} of ${n}`);
    if (g.status === "soon") {
      el.innerHTML = `<div><div class="big"></div><span class="badge">Coming soon</span></div>`;
      el.querySelector(".big").textContent = g.title;
    } else {
      let media;
      if (g.video) {
        media = document.createElement("video");
        media.muted = true; media.defaultMuted = true;
        media.loop = true; media.playsInline = true;
        media.setAttribute("muted", ""); media.setAttribute("playsinline", "");
        media.preload = "none";
        media.poster = g.image;
        media.src = g.video;
        media.disablePictureInPicture = true;
        media.setAttribute("aria-hidden", "true");
      } else {
        media = document.createElement("img");
        media.src = g.image; media.alt = ""; media.draggable = false;
      }
      const label = document.createElement("div");
      label.className = "label"; label.textContent = g.title;
      el.append(media, label);
    }
    el.addEventListener("click", () => {
      if (moved) return;
      if (i === index) launch(); else go(i);
    });
    stage.appendChild(el);

    const d = document.createElement("button");
    d.className = "dot"; d.type = "button";
    d.setAttribute("aria-label", g.title);
    d.addEventListener("click", () => go(i));
    dots.appendChild(d);
    return el;
  });

  // Shortest signed distance around the loop.
  const rel = (i) => {
    let d = i - index - dragOffset;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };

  function layout() {
    const w = cards[0].offsetWidth;
    cards.forEach((el, i) => {
      const d = rel(i);
      const a = Math.abs(d);
      const x = d * w * 0.62;
      const z = -a * 160;
      const ry = Math.max(-50, Math.min(50, -d * 35));
      const s = 1 - Math.min(a, 3) * 0.06;
      el.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${ry}deg) scale(${s})`;
      el.style.zIndex = String(100 - Math.round(a * 10));
      el.style.opacity = a > 2.6 ? "0" : String(1 - a * 0.18);
      el.style.filter = a < 0.5 ? "none" : `brightness(${Math.max(0.45, 1 - a * 0.25)})`;
      el.style.pointerEvents = a > 2.6 ? "none" : "";
      el.classList.toggle("active", i === index && !dragOffset);
      el.setAttribute("aria-hidden", i === index ? "false" : "true");
    });
  }

  function update() {
    const g = games[index];
    root.style.setProperty("--accent", g.accent);
    title.textContent = g.title;
    tagline.textContent = g.tagline;
    chips.replaceChildren(...g.genre.map((t) => {
      const c = document.createElement("span"); c.className = "chip"; c.textContent = t; return c;
    }));
    if (g.status === "live") {
      play.textContent = `Play ${g.title}`;
      play.href = g.url;
      play.classList.remove("disabled");
      play.removeAttribute("aria-disabled");
    } else {
      play.textContent = "Coming soon";
      play.removeAttribute("href");
      play.classList.add("disabled");
      play.setAttribute("aria-disabled", "true");
    }
    [...dots.children].forEach((d, i) => d.classList.toggle("active", i === index));
    history.replaceState(null, "", "#" + g.id);
    layout();
    syncVideos();
  }

  // Only the centre card plays; its neighbours preload so swiping feels instant.
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function syncVideos() {
    cards.forEach((el, i) => {
      const v = el.querySelector("video");
      if (!v) return;
      const d = Math.abs(rel(i));
      if (d <= 1 && v.preload !== "auto") v.preload = "auto";
      if (i === index && !document.hidden && !reduceMotion.matches && !playing) {
        const p = v.play();
        if (p) p.catch(() => {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }
  document.addEventListener("visibilitychange", syncVideos);
  reduceMotion.addEventListener?.("change", syncVideos);

  function go(i) {
    index = ((i % n) + n) % n;
    update();
  }

  // Installed to the home screen, a link to another site opens in an in-app browser
  // with its own toolbars. Instead, run the game full screen inside the launcher.
  const player = document.getElementById("player");
  const frame = document.getElementById("player-frame");
  const exitBtn = document.getElementById("player-exit");
  const installed = () => matchMedia("(display-mode: standalone)").matches
    || matchMedia("(display-mode: fullscreen)").matches
    || navigator.standalone === true;
  // A game without its own return icon always runs in the frame, in a browser too,
  // so the launcher can put its home button over it.
  const framed = (g) => installed() || g.exitLink !== true;
  let playing = null;
  let backCloses = false; // a history entry was added, so the browser's Back button closes the game

  // Motion sensors. iPhone Safari only lets the top-level page ask for motion permission,
  // so a game in the frame can't. For games marked tilt: true, the launcher asks when Play
  // is tapped and forwards the readings to the game with postMessage.
  let tiltListening = false;
  function relayTilt(e) {
    if (!playing || !playing.tilt || e.beta === null || e.gamma === null) return;
    try {
      frame.contentWindow.postMessage({ type: "mikerosoft:orientation", beta: e.beta, gamma: e.gamma }, new URL(playing.url).origin);
    } catch (err) { /* frame not ready yet */ }
  }
  function startTilt() {
    const listen = () => {
      if (tiltListening) return;
      tiltListening = true;
      window.addEventListener("deviceorientation", relayTilt);
    };
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    // Must be called during the tap, before anything else is awaited.
    if (typeof DOE.requestPermission === "function") {
      DOE.requestPermission().then((r) => { if (r === "granted") listen(); }).catch(() => {});
    } else listen();
  }

  // iPhones mute web audio when the silent switch is on unless the page plays as media.
  // A game in the frame can't change that on its own, so the launcher does it on the Play tap:
  // it asks for media playback and loops a silent clip while a game is open.
  let keepAudio = null;
  function silentClip() {
    const rate = 8000, n = rate / 2, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  function startGameAudio() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    try {
      if (!keepAudio) {
        keepAudio = document.createElement("audio");
        keepAudio.src = silentClip(); keepAudio.loop = true;
        keepAudio.setAttribute("playsinline", ""); keepAudio.setAttribute("x-webkit-airplay", "deny");
      }
      const p = keepAudio.play(); if (p) p.catch(() => {});
    } catch (e) {}
  }
  function stopGameAudio() { if (keepAudio) keepAudio.pause(); }
  document.addEventListener("visibilitychange", () => { if (!keepAudio || !playing) return; if (document.hidden) keepAudio.pause(); else startGameAudio(); });

  function openGame(g) {
    startGameAudio();
    playing = g;
    if (g.tilt) startTilt();
    if (installed()) frame.src = g.url;
    else {
      // replace() keeps the game out of the history, so one Back press returns to the carousel.
      history.pushState({ game: g.id }, "");
      backCloses = true;
      frame.contentWindow.location.replace(g.url);
    }
    // Games without their own return icon get a small home button.
    exitBtn.hidden = g.exitLink === true;
    exitBtn.style.setProperty("--home-top", g.homeTop ? g.homeTop + "px" : "");
    exitBtn.style.setProperty("--home-left-wide", g.homeLeftWide ? g.homeLeftWide + "px" : "");
    exitBtn.classList.toggle("top", !!g.homeTop);
    player.hidden = false;
    document.body.classList.add("in-game");
    syncVideos();
    frame.focus();
  }

  function closeGame() {
    if (!playing) return;
    playing = null;
    player.hidden = true;
    document.body.classList.remove("in-game");
    if (backCloses) { backCloses = false; frame.contentWindow.location.replace("about:blank"); }
    else frame.src = "about:blank";
    stopGameAudio();
    syncVideos();
  }
  window.mikerosoftCloseGame = () => setTimeout(closeGame, 0);

  // Save relay. iPhones don't keep a framed game's storage between launches of the home-screen app,
  // so a game can keep its save here instead: it posts { type: "mikerosoft:save", game: <id>, data: <string> }
  // after each change, and { type: "mikerosoft:load", game: <id> } at start-up, which is answered with
  // { type: "mikerosoft:data", game, data }. Only the game that is open, from its own origin, is answered.
  window.addEventListener("message", (e) => {
    const d = e.data;
    if (!playing || !d || typeof d !== "object" || e.source !== frame.contentWindow || d.game !== playing.id) return;
    let origin;
    try { origin = new URL(playing.url).origin; } catch (err) { return; }
    if (e.origin !== origin) return;
    const key = "mikerosoft:save:" + playing.id;
    try {
      if (d.type === "mikerosoft:save" && typeof d.data === "string" && d.data.length < 2000000) localStorage.setItem(key, d.data);
      else if (d.type === "mikerosoft:load") e.source.postMessage({ type: "mikerosoft:data", game: playing.id, data: localStorage.getItem(key) }, origin);
    } catch (err) { /* storage full or blocked: the game keeps its own copy */ }
  });
  exitBtn.addEventListener("click", () => { if (backCloses) history.back(); else closeGame(); });
  window.addEventListener("popstate", () => { if (backCloses) closeGame(); });

  function launch() {
    const g = games[index];
    if (g.status !== "live") return;
    localStorage.setItem(STORE, g.id);
    if (framed(g)) openGame(g);
    else location.href = g.url;
  }

  play.addEventListener("click", (e) => {
    localStorage.setItem(STORE, games[index].id);
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open in a new tab
    if (framed(games[index]) && games[index].status === "live") { e.preventDefault(); openGame(games[index]); }
  });
  document.querySelector(".prev").addEventListener("click", () => go(index - 1));
  document.querySelector(".next").addEventListener("click", () => go(index + 1));

  document.addEventListener("keydown", (e) => {
    if (playing) return;
    if (e.key === "ArrowLeft") { go(index - 1); e.preventDefault(); }
    else if (e.key === "ArrowRight") { go(index + 1); e.preventDefault(); }
    else if (e.key === "Enter" && (e.target === document.body || e.target === stage)) launch();
  });

  // Drag / swipe.
  let startX = 0, dragging = false, moved = false, pid = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true; moved = false; startX = e.clientX; pid = e.pointerId;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) { moved = true; stage.classList.add("dragging"); }
    if (moved) { dragOffset = -dx / (cards[0].offsetWidth * 0.62); layout(); }
  });
  const end = (e) => {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    stage.classList.remove("dragging");
    if (moved) {
      const steps = Math.round(dragOffset) || (Math.abs(dragOffset) > 0.15 ? Math.sign(dragOffset) : 0);
      dragOffset = 0;
      go(index + steps);
      setTimeout(() => (moved = false), 0);
    }
  };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);

  // Mouse wheel / trackpad.
  let wheelLock = 0;
  stage.addEventListener("wheel", (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 8) return;
    e.preventDefault();
    const now = Date.now();
    if (now - wheelLock < 350) return;
    wheelLock = now;
    go(index + Math.sign(d));
  }, { passive: false });

  window.addEventListener("resize", layout);
  update();
})();
