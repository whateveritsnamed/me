const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const { runInNewContext } = require("node:vm");

const script = readFileSync(join(__dirname, "../src/scripts/video.js"), "utf8");

function clip() {
  return Object.assign(new EventTarget(), {
    dataset: { en: "clip.mp4" }, duration: 18, currentTime: 0, playbackRate: 1, readyState: 4,
    async play() { this.paused = false; },
    pause() { this.paused = true; },
    getAnimations() { return [{}]; }
  });
}

function switchAfterSlowSeek(start) {
  const light = clip();
  const dark = clip();
  const frames = new Set();
  const theme = Object.assign(new EventTarget(), {
    dataset: {}, setAttribute(name, value) { this[name] = value; }
  });
  const preview = Object.assign(new EventTarget(), {
    dataset: {}, classList: { toggle() {} }, setAttribute() {}, querySelectorAll: () => [light, dark]
  });
  runInNewContext(script, {
    document: { documentElement: { lang: "en" }, querySelector: name => name === ".preview" ? preview : theme },
    window: new EventTarget(), motion: { matches: true },
    requestAnimationFrame(callback) {
      frames.add(callback);
      return callback;
    },
    cancelAnimationFrame: callback => frames.delete(callback)
  });
  function tick() {
    for (const video of [light, dark]) {
      if (!video.paused) video.currentTime = (video.currentTime + video.playbackRate / 60) % video.duration;
    }
    for (const callback of [...frames]) {
      frames.delete(callback);
      callback();
    }
  }
  light.play();
  light.currentTime = start;
  dark.seeking = true;
  theme.dispatchEvent(new Event("click"));
  light.currentTime = (start + 0.12) % light.duration;
  dark.seeking = false;
  dark.dispatchEvent(new Event("seeked"));
  return { light, dark, theme, tick };
}

test("the incoming theme catches up after a slow seek, including across a loop", () => {
  for (const start of [1.35, 17.95]) {
    const { light, dark, theme, tick } = switchAfterSlowSeek(start);
    assert.equal(theme["aria-pressed"], "false");
    assert.ok(dark.playbackRate > 1);
    for (let i = 0; i < 30 && theme["aria-pressed"] === "false"; i++) tick();
    assert.equal(theme["aria-pressed"], "true");
    assert.ok(Math.abs(light.currentTime - dark.currentTime) < 1 / 60);
    light.currentTime += 0.04;
    for (let i = 0; i < 24; i++) tick();
    assert.ok(Math.abs(light.currentTime - dark.currentTime) < 1 / 60);
    dark.dispatchEvent(new Event("transitionend"));
    assert.ok(light.paused && !dark.paused);
    assert.equal(dark.playbackRate, 1);
  }
});

test("cancelling a pending switch restores normal playback", () => {
  const { light, dark, theme, tick } = switchAfterSlowSeek(1.35);
  theme.dispatchEvent(new Event("click"));
  tick();
  assert.equal(theme["aria-pressed"], "false");
  assert.equal(dark.playbackRate, 1);
  assert.ok(dark.paused && !light.paused);
});
