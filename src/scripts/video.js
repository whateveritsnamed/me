const preview = document.querySelector(".preview");
const video = preview.querySelector("video");

function loadVideo() {
  const language = document.documentElement.lang;
  if (preview.lang === language) return;
  video.autoplay = preview.lang ? !video.paused : motion.matches;
  preview.lang = language;
  preview.setAttribute("aria-label", preview.dataset[language]);
  video.src = video.dataset[language];
}

preview.addEventListener("click", () => {
  if (!video.paused) return video.pause();
  video.play().catch(error => {
    if (error.name !== "AbortError") throw error;
  });
});

window.addEventListener("hashchange", loadVideo);
loadVideo();
