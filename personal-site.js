/* =========================================================
   Centus Dev · interacción
   ========================================================= */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Datos de vídeos: los genera scripts/update-videos.mjs (GitHub Actions, cada 6 h).
// Se lee primero la copia de GitHub (siempre la más reciente) y la local como respaldo.
const VIDEO_SOURCES = [
  "https://raw.githubusercontent.com/Centus34/CentusDev.Com-Pagina-web/main/data/videos.json",
  "data/videos.json"
];

// Respaldo mínimo por si no se puede cargar ningún JSON (p. ej. abriendo el archivo en local).
const FALLBACK_VIDEOS = {
  channel: { totalViews: 1540061, subscribersText: "2,75 K" },
  socials: { tiktok: { followers: 1882 }, instagram: { followers: 3500 } },
  latest: [
    { id: "vhIYaLjqqa4", title: "¿LOS COCHES DEL GTA 6 VUELCAN?", published: "2026-09-15T11:45:53+00:00", views: 20324 },
    { id: "-XdnIwE7FO4", title: "COMO FUNCIONAN LAS CÁMARAS EN VIDEOJUEGOS 📸", published: "2026-09-12T16:06:24+00:00", views: 21550 },
    { id: "_7Wrmim4T28", title: "¿POR QUÉ TE DAN SI ESTÁS OCULTO? 🧐", published: "2026-09-09T11:56:44+00:00", views: 21589 },
    { id: "M4yzi5K2rMM", title: "¿SABES EN REALIDAD QUE ES UNA HITBOX?", published: "2026-09-02T14:52:08+00:00", views: 6524 },
    { id: "aXBwQrR-WAM", title: "¿COMO SE SABE CUANDO HAS HECHO UN COMBO?", published: "2026-08-28T17:13:19+00:00", views: 5696 }
  ],
  top: [
    { id: "Jm5UDzh4qYg", title: "COMO SABEN TU POSICIÓN LOS JUEGOS DE CARRERAS", views: 562000 },
    { id: "uiSyshrIEpM", title: "¿TOMODACHI LIFE ES ALEATORIO?", views: 349000 },
    { id: "ydSJJxax8II", title: "NO SABES CÓMO SE ROMPEN LOS OBJETOS EN VIDEOJUEGOS", views: 49525 },
    { id: "SneNTNXegdU", title: "UNA PILA HA SALVADO TU PARTIDA DE POKEMON 😱", views: 46208 }
  ]
};

const compact = new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const storage = {
  get(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { window.localStorage.setItem(key, value); } catch { /* sin almacenamiento: no pasa nada */ }
  }
};

function timeAgo(dateString) {
  const days = Math.round((new Date(dateString) - Date.now()) / 86400000);
  if (Math.abs(days) < 14) return relative.format(days, "day");
  if (Math.abs(days) < 31) return relative.format(Math.round(days / 7), "week");
  return relative.format(Math.round(days / 30), "month");
}

function escapeHtml(text = "") {
  return text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char]));
}

/* ===== Avatar por capas ===== */

function setupCapas() {
  const capas = $("#capas");
  const range = $("#palanca");
  const set = (value) => capas.style.setProperty("--p", value);
  let raf = 0;

  const moveTo = (target, duration) => {
    cancelAnimationFrame(raf);
    const from = range.value / 100;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const value = from + (target - from) * (1 - (1 - t) ** 3);
      range.value = value * 100;
      set(value);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  range.addEventListener("input", () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(intro);
    set(range.value / 100);
  });
  $(".capas-3d").addEventListener("click", () => moveTo(range.value > 50 ? 0 : 1, reduceMotion ? 1 : 600));

  let intro = 0;
  if (reduceMotion) return;
  range.value = 100;
  set(1);
  intro = window.setTimeout(() => moveTo(0, 700), 900);
}

/* ===== Parallax de los juegos ===== */

function setupParallax() {
  if (reduceMotion) return;
  const shots = $$(".game-shot");
  let ticking = false;
  const update = () => {
    ticking = false;
    shots.forEach((shot) => {
      const rect = shot.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const offset = (rect.top + rect.height / 2) / window.innerHeight - 0.5;
      const y = Math.max(-5.5, Math.min(5.5, -offset * 11));
      shot.style.setProperty("--y", `${y.toFixed(2)}%`);
    });
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

/* ===== Nivel de detalle ===== */

const LODS = [
  { pixels: 640, size: 100, text: "De cerca se dibuja todo." },
  { pixels: 96, size: 78, text: "Un poco más lejos ya sobran detalles." },
  { pixels: 48, size: 56, text: "Aquí el juego ya te está colando una versión barata." },
  { pixels: 24, size: 34, text: "Con 24 píxeles de lado todavía me reconoces." },
  { pixels: 10, size: 14, text: "Y a esta distancia, ¿quién se va a fijar?" }
];

function setupLod() {
  const canvas = $("#lodCanvas");
  const range = $("#lodRange");
  const ctx = canvas.getContext("2d");
  const image = new Image();

  const draw = () => {
    const { pixels, size, text } = LODS[range.value];
    canvas.width = canvas.height = pixels;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, pixels, pixels);
    canvas.style.width = `${size}%`;
    $("#lodText").textContent = text;
  };
  image.onload = draw;
  image.src = "images/avatar/entero.webp";
  range.addEventListener("input", draw);
}

/* ===== Vídeos (se actualizan solos) ===== */

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { cache: "no-cache", signal: controller.signal });
    if (!response.ok) throw new Error(response.status);
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

async function loadVideos() {
  const results = await Promise.allSettled(VIDEO_SOURCES.map(fetchJson));
  const valid = results
    .filter((result) => result.status === "fulfilled" && result.value?.latest?.length)
    .map((result) => result.value)
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  return valid[0] || FALLBACK_VIDEOS;
}

function thumb(id) {
  return `https://i.ytimg.com/vi/${id}/oardefault.jpg`;
}

// YouTube devuelve un 404 con una imagen gris de 120×90 cuando un Short no tiene
// miniatura vertical: se detecta por tamaño y se cambia por la miniatura estándar.
function setupThumbFallbacks(scope = document) {
  $$("img[data-fallback]", scope).forEach((img) => {
    const swap = () => {
      if (img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
    };
    const check = () => {
      if (img.naturalWidth && img.naturalWidth <= 120) swap();
    };
    img.addEventListener("error", swap, { once: true });
    if (img.complete) check();
    else img.addEventListener("load", check, { once: true });
  });
}

const cleanTitle = (title) => escapeHtml(title.replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").trim());

function renderVideos(data) {
  const rail = $("#videoRail");
  const latest = data.latest.slice(0, 5);

  rail.innerHTML = latest.map((video, index) => {
    const views = video.views ? `, ${compact.format(video.views)} visualizaciones` : "";
    return `
      <button class="video-card" type="button" data-video="${escapeHtml(video.id)}" data-title="${cleanTitle(video.title)}" data-hitbox="Short ${index + 1}">
        <img src="${thumb(video.id)}" alt="" loading="${index < 3 ? "eager" : "lazy"}" data-fallback="https://i.ytimg.com/vi/${escapeHtml(video.id)}/hqdefault.jpg">
        <span class="video-card-title">${cleanTitle(video.title)}</span>
        <span class="video-card-meta">${timeAgo(video.published)}${views}</span>
      </button>`;
  }).join("");

  setupThumbFallbacks(rail);

  const top = (data.top || []).slice(0, 4);
  $("#recordsList").innerHTML = top.map((video) => `
    <li>
      <button class="record" type="button" data-video="${escapeHtml(video.id)}" data-title="${cleanTitle(video.title)}">
        <span class="record-title">${cleanTitle(video.title)}</span>
        <span class="record-bar" style="--w:${(video.views / top[0].views * 100).toFixed(1)}%"><b>${compact.format(video.views)}</b></span>
      </button>
    </li>`).join("");

  renderStats(data);

  const last = $("#lastVideo");
  last.innerHTML = cleanTitle(latest[0].title);
  last.href = `https://www.youtube.com/shorts/${latest[0].id}`;
}

// "1,59 K" (texto de YouTube) -> 1590
function parseCompact(text = "") {
  const match = text.replace(/\s/g, "").match(/([\d.,]+)(K|M|mil)?/i);
  if (!match) return 0;
  const number = Number(match[1].replace(/\./g, "").replace(",", "."));
  const unit = (match[2] || "").toLowerCase();
  return Math.round(number * (unit === "m" ? 1e6 : unit ? 1e3 : 1));
}

function renderStats(data) {
  const setText = (selector, value) => {
    const element = $(selector);
    if (element && value) element.textContent = value;
  };

  if (data.channel?.totalViews) setText("#statViews", compact.format(data.channel.totalViews));

  const followers = {
    youtube: parseCompact(data.channel?.subscribersText),
    tiktok: data.socials?.tiktok?.followers || 0,
    instagram: data.socials?.instagram?.followers || 0
  };
  if (followers.youtube) setText("#ytFollowers", compact.format(followers.youtube));
  if (followers.tiktok) setText("#ttFollowers", compact.format(followers.tiktok));
  if (followers.instagram) setText("#igFollowers", compact.format(followers.instagram));

  const total = followers.youtube + followers.tiktok + followers.instagram;
  if (followers.youtube && followers.tiktok && followers.instagram) setText("#statFollowers", compact.format(total));
}

/* ===== Reproductor ===== */

function setupVideoModal() {
  const modal = $("#videoModal");
  const frame = $("#videoFrame");
  const link = $("#videoModalLink");

  const open = (id, title) => {
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1" title="${escapeHtml(title || "Vídeo de Centus Dev")}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    link.href = `https://www.youtube.com/shorts/${encodeURIComponent(id)}`;
    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      window.open(link.href, "_blank", "noopener");
    }
  };

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-video]");
    if (!trigger) return;
    event.preventDefault();
    open(trigger.dataset.video, trigger.dataset.title);
  });

  setupModalClose(modal, () => { frame.innerHTML = ""; });
}

function setupModalClose(modal, onClose) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target.closest("[data-close]")) modal.close();
  });
  modal.addEventListener("close", () => onClose?.());
}

/* ===== Copiar email ===== */

function setupCopy() {
  $$("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = "¡Copiado!";
      } catch {
        button.textContent = "Selecciónalo y copia";
      }
      button.classList.add("is-done");
      window.setTimeout(() => {
        button.textContent = "Copiar";
        button.classList.remove("is-done");
      }, 2000);
    });
  });
}

/* ===== Modo debug (recompensa del minijuego) ===== */

const DEBUG_KEY = "centus-debug-unlocked";

function setupDebug() {
  const toggle = $(".debug-toggle");
  const fps = $("#debugFps");
  const pos = $("#debugPos");
  const colliders = $("#debugColliders");

  // Cuenta las hitboxes que están ahora mismo dentro de la pantalla
  const countColliders = () => $$("[data-hitbox]").filter((element) => {
    const rect = element.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0;
  }).length;
  let raf = 0;
  let frames = 0;
  let last = performance.now();

  const loop = (now) => {
    frames += 1;
    if (now - last > 500) {
      fps.textContent = `${Math.round((frames * 1000) / (now - last))} fps`;
      const count = countColliders();
      colliders.textContent = `${count} ${count === 1 ? "collider" : "colliders"} en pantalla`;
      frames = 0;
      last = now;
    }
    raf = requestAnimationFrame(loop);
  };

  const set = (on) => {
    document.body.classList.toggle("is-debug", on);
    toggle.setAttribute("aria-pressed", String(on));
    cancelAnimationFrame(raf);
    if (on) raf = requestAnimationFrame(loop);
  };

  const unlock = () => {
    storage.set(DEBUG_KEY, "1");
    toggle.hidden = false;
  };

  if (storage.get(DEBUG_KEY) === "1") toggle.hidden = false;

  toggle.addEventListener("click", () => set(!document.body.classList.contains("is-debug")));

  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() !== "d" || toggle.hidden) return;
    if (event.target.closest("input, textarea, [contenteditable]") || event.metaKey || event.ctrlKey || event.altKey) return;
    if ($("dialog[open]")) return;
    set(!document.body.classList.contains("is-debug"));
  });

  document.addEventListener("pointermove", (event) => {
    if (document.body.classList.contains("is-debug")) {
      pos.textContent = `x ${event.pageX} · y ${event.pageY}`;
    }
  }, { passive: true });

  return { unlock, enable: () => set(true) };
}

/* ===== Minijuego secreto ===== */

function setupSecretGame(debug) {
  const car = $("#secretCar");
  const modal = $("#gameModal");
  const canvas = $("#gameCanvas");
  let game = null;
  let loading = null;

  const loadGame = () => {
    if (window.CentusGame) return Promise.resolve(window.CentusGame);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "centus-game.js?v=14";
        script.onload = () => resolve(window.CentusGame);
        script.onerror = reject;
        document.head.append(script);
      });
    }
    return loading;
  };

  car.addEventListener("click", async () => {
    modal.showModal();
    const CentusGame = await loadGame();
    game = CentusGame.create(canvas, {
      touchButtons: $$(".game-touch button", modal),
      onWin: () => debug.unlock(),
      onDebug: () => {
        modal.close();
        debug.enable();
      }
    });
  });

  setupModalClose(modal, () => {
    game?.destroy();
    game = null;
  });
}

/* ===== Inicio ===== */

function init() {
  $("#year").textContent = new Date().getFullYear();
  setupCapas();
  setupParallax();
  setupLod();
  setupThumbFallbacks();
  setupVideoModal();
  setupCopy();
  const debug = setupDebug();
  setupSecretGame(debug);

  // Esqueletos mientras llegan los datos
  $("#videoRail").innerHTML = '<div class="video-skeleton"></div>'.repeat(5);
  loadVideos().then(renderVideos).catch(() => renderVideos(FALLBACK_VIDEOS));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
