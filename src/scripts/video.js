const preview = document.querySelector(".preview");
const videos = preview.querySelectorAll("video");
const [light, dark] = videos;
const theme = document.querySelector(".video-theme");
const syncTolerance = 1 / 120; // Half a frame at 60 fps.
let active = light;
let pending = null;
let syncFrame;
let preferDark = false;

function showTheme() {
  preview.classList.toggle("dark", active === dark);
  theme?.setAttribute("aria-pressed", String(active === dark));
}

function stopSync() {
  cancelAnimationFrame(syncFrame);
  for (const video of videos) video.playbackRate = 1;
  pending = null;
}

function loadVideos() {
  const language = document.documentElement.lang;
  if (preview.lang === language) return;
  const autoplay = preview.lang ? !active.paused : motion.matches;
  preview.lang = language;
  preview.setAttribute("aria-label", preview.dataset[language]);
  stopSync();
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

function backgroundVideo() {
  return active === light ? dark : light;
}

function pauseBackground() {
  if (pending) return;
  stopSync();
  backgroundVideo().pause();
}

function videoDrift(video) {
  // Use the shorter distance when one clip has just looped.
  const difference = active.currentTime - video.currentTime;
  return difference - Math.round(difference / video.duration) * video.duration;
}

function syncVideo() {
  cancelAnimationFrame(syncFrame);
  const other = backgroundVideo();
  if (other.seeking || other.readyState < 2) return;
  if (!pending && (active.paused || other.paused)) return;
  if (!pending && !dark.getAnimations().length) return pauseBackground();
  const drift = videoDrift(other);
  if (pending && Math.abs(drift) <= syncTolerance) {
    active = pending;
    stopSync();
    showTheme();
    if (!motion.matches) return pauseBackground();
  } else if (pending && (active.paused || Math.abs(drift) > 0.5)) {
    other.currentTime = active.currentTime;
    return;
  } else {
    // Correct only the background layer, gently while both layers are visible.
    const correction = pending ? 1 : 0.15;
    const rate = 1 + Math.max(-correction / 2, Math.min(correction, drift * 30));
    other.playbackRate = Math.abs(drift) < 0.001 ? 1 : rate;
  }
  syncFrame = requestAnimationFrame(syncVideo);
}

function switchTheme() {
  preferDark = !preferDark;
  if (pending) {
    pending.pause();
    stopSync();
    return;
  }
  pending = backgroundVideo();
  if (pending.paused) {
    pending.currentTime = active.currentTime;
    if (!active.paused) playVideo(pending);
  }
  syncVideo();
}

preview.addEventListener("click", () => {
  if (active.paused) {
    playVideo(active);
    if (pending) playVideo(pending);
  } else {
    for (const video of videos) {
      video.pause();
      video.playbackRate = 1;
    }
  }
});

if (theme) {
  theme.addEventListener("click", switchTheme);
  dark.addEventListener("transitionend", pauseBackground);
  for (const video of videos) {
    video.addEventListener("canplay", syncVideo);
    video.addEventListener("seeked", syncVideo);
  }
}

window.addEventListener("hashchange", loadVideos);
loadVideos();
