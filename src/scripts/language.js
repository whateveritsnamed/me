const englishTitle = document.title;
const navigation = document.querySelector(".navigation");
const englishLabel = navigation.getAttribute("aria-label");
const content = document.querySelectorAll("[data-lang]");
const otherPage = document.querySelector("[data-other-page]");
const description = document.querySelector(".description");
const preview = document.querySelector(".preview");
const video = preview?.querySelector("video");
const year = document.getElementById("year");

if (location.protocol === "file:") otherPage.href += "index.html";
if (year) year.textContent = new Date().getFullYear();
if (preview) {
  preview.addEventListener("click", () => {
    if (video.paused) video.play();
    else video.pause();
  });
}

function showLanguage(event) {
  const russian = location.hash === "#ru";
  const language = russian ? "ru" : "en";
  if (event && document.documentElement.lang === language) return;
  document.documentElement.lang = language;
  document.title = russian ? navigation.dataset.ruTitle : englishTitle;
  for (const element of content) {
    element.hidden = element.dataset.lang !== language;
  }
  if (video) {
    preview.setAttribute("aria-label", preview.dataset[language]);
    video.autoplay = motion.matches;
    video.src = video.dataset[language];
  }
  navigation.setAttribute("aria-label", russian ? navigation.dataset.ruLabel : englishLabel);
  for (const link of navigation.querySelectorAll("a")) {
    link.setAttribute("aria-current", String(link.lang === language));
  }
  otherPage.hash = russian ? "ru" : "";
  if (!description) enter(document.querySelector("h1:not([hidden])"), 100);
  enter(description || document.querySelector("main > div:not([hidden])"), event ? 100 : 500);
}

window.addEventListener("hashchange", showLanguage);
enter(document.querySelector(".header-links"), 0);
if (description) enter(document.getElementById("title"), 100);
showLanguage();
