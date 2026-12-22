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
const portraitImage = portrait.querySelector(".cover__photo");
portraitImage.addEventListener("load", () => portrait.classList.add("has-photo"));
if (portraitImage.complete && portraitImage.naturalWidth > 0) {
  portrait.classList.add("has-photo");
}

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
