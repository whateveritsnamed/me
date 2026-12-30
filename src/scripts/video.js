const preview = document.querySelector(".preview");
const videos = preview.querySelectorAll("video");
const [light, dark] = videos;
const theme = document.querySelector(".video-theme");
let active = light;
let pending = null;
let resynced = false;
let preferDark = false;

function showTheme() {
  preview.classList.toggle("dark", active === dark);
  theme?.setAttribute("aria-pressed", String(active === dark));
}

function loadVideos() {
  const language = document.documentElement.lang;
  if (preview.lang === language) return;
  const autoplay = preview.lang ? !active.paused : motion.matches;
  preview.lang = language;
  preview.setAttribute("aria-label", preview.dataset[language]);
  pending = null;
  const hasDark = Boolean(dark?.dataset[language]);
  active = hasDark && preferDark ? dark : light;
  if (theme) {
    theme.hidden = !hasDark;
    theme.setAttribute("aria-label", theme.dataset[language]);
  }
  for (const video of videos) {
    video.pause();
    video.autoplay = video === active && autoplay;
    video.hidden = !video.dataset[language];
    if (video.hidden) {
      video.removeAttribute("src");
      video.load();
    } else {
      video.src = video.dataset[language];
    }
  }
  showTheme();
}

function playVideo(video) {
  video.play().catch(error => {
    if (error.name !== "AbortError") throw error;
  });
}

function pauseBackground() {
  for (const video of videos) {
    if (video !== active && video !== pending) video.pause();
  }
}

function revealVideo() {
  if (!pending || pending.seeking || pending.readyState < 2) return;
  // Correct a slow initial load once, without chasing the clock on slow decoders.
  if (!resynced && Math.abs(active.currentTime - pending.currentTime) > 0.05) {
    resynced = true;
    pending.currentTime = active.currentTime;
    return;
  }
  active = pending;
  pending = null;
  showTheme();
  if (!motion.matches) pauseBackground();
}

function switchTheme() {
  preferDark = !preferDark;
  if (pending) {
    pending.pause();
    pending = null;
    return;
  }
  pending = preferDark ? dark : light;
  resynced = false;
  pending.currentTime = active.currentTime;
  if (!active.paused) playVideo(pending);
  revealVideo();
}

preview.addEventListener("click", () => {
  if (active.paused) {
    playVideo(active);
    if (pending) playVideo(pending);
  } else {
    for (const video of videos) video.pause();
  }
});

if (theme) {
  theme.addEventListener("click", switchTheme);
  dark.addEventListener("transitionend", pauseBackground);
  for (const video of videos) {
    video.addEventListener("canplay", revealVideo);
    video.addEventListener("seeked", revealVideo);
  }
}

window.addEventListener("hashchange", loadVideos);
loadVideos();
