const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const script = readFileSync(join(__dirname, "../src/scripts/video.js"), "utf8");

function player(language, reducedMotion = false) {
  const window = new EventTarget();
  const documentElement = { lang: language };
  const sources = [];
  const video = {
    dataset: { en: "oddot-en.mp4", ru: "oddot-ru.mp4" },
    set src(value) {
      sources.push(value);
      this.paused = !this.autoplay;
    },
    async play() { this.paused = false; },
    pause() { this.paused = true; }
  };
  const preview = Object.assign(new EventTarget(), {
    dataset: { en: "Play", ru: "Играть" },
    setAttribute(name, value) { this[name] = value; },
    querySelector: () => video
  });
  runInNewContext(script, {
    document: { documentElement, querySelector: () => preview },
    window, motion: { matches: !reducedMotion }
  });
  function select(lang) {
    documentElement.lang = lang;
    window.dispatchEvent(new Event("hashchange"));
  }
  return { preview, video, sources, select };
}

test("only the selected language loads and switching languages preserves pause", () => {
  const { preview, video, sources, select } = player("ru");
  assert.deepEqual(sources, ["oddot-ru.mp4"]);
  assert.equal(preview["aria-label"], "Играть");
  assert.equal(video.paused, false);
  preview.dispatchEvent(new Event("click"));
  select("en");
  select("en");
  assert.deepEqual(sources, ["oddot-ru.mp4", "oddot-en.mp4"]);
  assert.equal(preview["aria-label"], "Play");
  assert.equal(video.paused, true);
});

test("reduced motion waits for a click before playing", () => {
  const { preview, video } = player("en", true);
  assert.equal(video.paused, true);
  preview.dispatchEvent(new Event("click"));
  assert.equal(video.paused, false);
});
