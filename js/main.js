const intro = document.querySelector("#intro");
const skipIntroButton = document.querySelector("#skip-intro");
const introDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1450;
let introTimer;

function finishIntro() {
  window.clearTimeout(introTimer);
  intro.classList.add("is-done");
  intro.setAttribute("aria-hidden", "true");
  document.body.classList.add("intro-finished");
}

introTimer = window.setTimeout(finishIntro, introDelay);
skipIntroButton.addEventListener("click", finishIntro);

const portrait = document.querySelector("#portrait");
const portraitSlides = portrait.querySelector(".portrait__slides");
const portraitImage = portraitSlides.querySelector(".cover__photo");
const portraitSources = [portraitImage.getAttribute("src")];
const optionalPortraitSources = [
  "assets/images/naomi-02.jpg",
  "assets/images/naomi-03.jpg",
  "assets/images/naomi-04.jpg"
];
const loadedPortraits = new Map([[portraitSources[0], portraitImage]]);
const pendingPortraits = new Map();
const failedPortraits = new Set();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activePortraitIndex = 0;
let portraitTimer;
let pointerStart;

portraitImage.setAttribute("aria-hidden", "false");
portraitImage.addEventListener("load", () => portrait.classList.add("has-photo"));
portraitImage.addEventListener("error", () => failedPortraits.add(portraitSources[0]));
if (portraitImage.complete && portraitImage.naturalWidth > 0) {
  portrait.classList.add("has-photo");
}

async function discoverOptionalPortraits() {
  if (window.location.protocol === "file:") return;

  const availableSources = await Promise.all(optionalPortraitSources.map(async (source) => {
    try {
      const response = await fetch(source, { method: "HEAD", cache: "no-store" });
      if (response.status === 404) return null;
      if (!response.ok) {
        console.error(`No se pudo comprobar la fotografía ${source}: respuesta ${response.status}.`);
        return null;
      }
      return source;
    } catch (error) {
      console.error(`No se pudo comprobar la fotografía ${source}.`, error);
      return null;
    }
  }));

  portraitSources.push(...availableSources.filter(Boolean));
  portrait.dataset.carouselReady = String(portraitSources.length > 1);
  schedulePortraitAdvance();
}

function loadPortrait(source) {
  if (failedPortraits.has(source)) return Promise.resolve(null);
  if (loadedPortraits.has(source)) return Promise.resolve(loadedPortraits.get(source));
  if (pendingPortraits.has(source)) return pendingPortraits.get(source);

  const image = new Image();
  image.className = "cover__photo";
  image.alt = portraitImage.alt;
  image.draggable = false;
  image.decoding = "async";
  image.fetchPriority = "low";

  const loading = (async () => {
    try {
      if (typeof image.decode === "function") {
        image.src = source;
        await image.decode();
      } else {
        await new Promise((resolve, reject) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", () => reject(new Error(`No se pudo cargar ${source}.`)), { once: true });
          image.src = source;
        });
      }
    } catch (error) {
      failedPortraits.add(source);
      console.error(`No se pudo cargar la fotografía ${source}.`, error);
      return null;
    }

    image.setAttribute("aria-hidden", "true");
    loadedPortraits.set(source, image);
    portraitSlides.append(image);
    return image;
  })();
  pendingPortraits.set(source, loading);
  loading.then(
    () => pendingPortraits.delete(source),
    () => pendingPortraits.delete(source)
  );
  return loading;
}

async function advancePortrait(direction) {
  if (portraitSources.length < 2) return;

  for (let offset = 1; offset < portraitSources.length; offset += 1) {
    const nextIndex = (activePortraitIndex + direction * offset + portraitSources.length) % portraitSources.length;
    const nextSource = portraitSources[nextIndex];
    const nextImage = await loadPortrait(nextSource);
    if (!nextImage) continue;

    const currentImage = loadedPortraits.get(portraitSources[activePortraitIndex]);
    currentImage.classList.remove("is-active");
    currentImage.setAttribute("aria-hidden", "true");
    nextImage.classList.add("is-active");
    nextImage.setAttribute("aria-hidden", "false");
    activePortraitIndex = nextIndex;
    portrait.classList.add("has-photo");
    return;
  }
}

function schedulePortraitAdvance() {
  window.clearTimeout(portraitTimer);
  if (
    portraitSources.length < 2 ||
    portraitSources.filter((source) => !failedPortraits.has(source)).length < 2 ||
    reducedMotion.matches ||
    document.visibilityState === "hidden"
  ) return;

  portraitTimer = window.setTimeout(() => {
    advancePortrait(1).finally(schedulePortraitAdvance);
  }, 4000);
}

portrait.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || portraitSources.length < 2 || (event.pointerType === "mouse" && event.button !== 0)) return;
  window.clearTimeout(portraitTimer);
  pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  portrait.classList.add("is-dragging");
  portrait.setPointerCapture(event.pointerId);
});

portrait.addEventListener("pointerup", (event) => {
  if (!pointerStart || pointerStart.id !== event.pointerId) return;
  const deltaX = event.clientX - pointerStart.x;
  const deltaY = event.clientY - pointerStart.y;
  pointerStart = null;
  portrait.classList.remove("is-dragging");

  if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) {
    schedulePortraitAdvance();
    return;
  }
  advancePortrait(deltaX < 0 ? 1 : -1).finally(schedulePortraitAdvance);
});

function cancelPortraitGesture() {
  pointerStart = null;
  portrait.classList.remove("is-dragging");
  schedulePortraitAdvance();
}

portrait.addEventListener("pointercancel", cancelPortraitGesture);
document.addEventListener("visibilitychange", schedulePortraitAdvance);
if (typeof reducedMotion.addEventListener === "function") {
  reducedMotion.addEventListener("change", schedulePortraitAdvance);
} else {
  reducedMotion.addListener(schedulePortraitAdvance);
}
discoverOptionalPortraits();

const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

const audio = document.querySelector("#birthday-audio");
const player = document.querySelector(".player");
const playButton = document.querySelector("#play-button");
const playButtonIcon = playButton.querySelector(".play-button__icon");
const playButtonText = playButton.querySelector(".play-button__text");
const audioStatus = document.querySelector("#audio-status");
const progress = document.querySelector("#track-progress");
const currentTime = document.querySelector("#current-time");
const duration = document.querySelector("#duration");
let audioSourceAssigned = false;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "--:--";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

playButton.addEventListener("click", async () => {
  if (!audioSourceAssigned) {
    audio.src = "assets/audio/birthday-track.mp3";
    audioSourceAssigned = true;
    audio.load();
    audioStatus.textContent = "BUSCANDO LA CANCIÓN OPCIONAL…";
  }

  if (!audio.paused) {
    audio.pause();
    return;
  }

  try {
    await audio.play();
    audioStatus.textContent = "REPRODUCIENDO · DE EUROPA A JAPÓN";
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      audioStatus.textContent = "TOCA REPRODUCIR OTRA VEZ PARA INICIAR LA CANCIÓN";
      return;
    }
    audioStatus.textContent = "CANCIÓN NO DISPONIBLE · AÑADE BIRTHDAY-TRACK.MP3 EN ASSETS/AUDIO/";
  }
});

audio.addEventListener("play", () => {
  player.classList.add("is-playing");
  playButton.setAttribute("aria-label", "Pausar canción de cumpleaños");
  playButtonIcon.textContent = "Ⅱ";
  playButtonText.textContent = "PAUSAR";
});

audio.addEventListener("pause", () => {
  player.classList.remove("is-playing");
  playButton.setAttribute("aria-label", "Reproducir canción de cumpleaños");
  playButtonIcon.textContent = "▶";
  playButtonText.textContent = "REPRODUCIR";
});

audio.addEventListener("loadedmetadata", () => {
  duration.textContent = formatTime(audio.duration);
  progress.disabled = false;
  progress.max = String(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  currentTime.textContent = formatTime(audio.currentTime);
  progress.value = String(audio.currentTime);
});

audio.addEventListener("ended", () => {
  audioStatus.textContent = "CANCIÓN FINALIZADA · ¿REPRODUCIR OTRA VEZ?";
});

audio.addEventListener("error", () => {
  audioStatus.textContent = "CANCIÓN NO DISPONIBLE · AÑADE BIRTHDAY-TRACK.MP3 EN ASSETS/AUDIO/";
});

progress.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = Number(progress.value);
});

const revealButton = document.querySelector("#reveal-button");
const surpriseCard = document.querySelector("#surprise-card");
revealButton.addEventListener("click", () => {
  const isExpanded = revealButton.getAttribute("aria-expanded") === "true";
  revealButton.setAttribute("aria-expanded", String(!isExpanded));
  surpriseCard.hidden = isExpanded;
  if (!isExpanded) {
    surpriseCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
});
