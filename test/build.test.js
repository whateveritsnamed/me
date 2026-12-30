const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "portfolio-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ["build.js", "src", "content"]) {
    cpSync(join(__dirname, "..", name), join(dir, name), { recursive: true });
  }
  return dir;
}

function build(cwd, ...flags) {
  return spawnSync(process.execPath, ["build.js", ...flags], { cwd, encoding: "utf8" });
}

test("a clean build packages only site files at their published paths", t => {
  const dir = fixture(t);
  const result = build(dir, "--zip");
  assert.equal(result.status, 0, result.stderr);
  const archive = join(dir, "public.zip");
  const names = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" }).trim().split("\n");
  const home = JSON.parse(readFileSync(join(dir, "content/home.json")));
  const expected = ["index.html", "app-ads.txt"];
  for (const slug of home.projects) {
    const project = JSON.parse(readFileSync(join(dir, "content", slug, "project.json")));
    if (project.type === "game") expected.push(`${slug}/index.html`, `${slug}/privacy/index.html`);
  }
  assert.deepEqual(names.sort(), expected.sort());
  for (const name of names) {
    const file = readFileSync(join(dir, "public", name));
    assert.deepEqual(execFileSync("unzip", ["-p", archive, name]), file);
    if (name.endsWith(".html")) {
      assert.match(file.toString(), /data:font\/woff2;base64,/);
      assert.match(file.toString(), /SIL OPEN FONT LICENSE/);
      assert.match(file.toString(), /^\s*a\s*\{[^}]*-webkit-tap-highlight-color:\s*transparent;/m, name);
      assert.doesNotMatch(file.toString(), /{{\w+}}/);
    }
  }
  assert.deepEqual(readFileSync(join(dir, "public/app-ads.txt")), readFileSync(join(dir, "content/app-ads.txt")));
});

test("check detects stale output without writing and a rebuild keeps the ZIP in sync", t => {
  const dir = fixture(t);
  assert.equal(build(dir).status, 0);
  const original = readFileSync(join(dir, "public.zip"));
  const home = join(dir, "content/home.json");
  const data = JSON.parse(readFileSync(home));
  data.intro = "Testing <text> & links";
  writeFileSync(home, JSON.stringify(data));
  writeFileSync(join(dir, "public/.DS_Store"), "ignored");
  const check = build(dir, "--check");
  assert.equal(check.status, 1);
  assert.match(check.stderr, /public\/index.html/);
  assert.match(check.stderr, /public.zip/);
  assert.deepEqual(readFileSync(join(dir, "public.zip")), original);
  assert.doesNotMatch(readFileSync(join(dir, "public/index.html"), "utf8"), /Testing/);
  assert.equal(build(dir).status, 0);
  assert.match(readFileSync(join(dir, "public/index.html"), "utf8"), /Testing &lt;text&gt; &amp; links/);
  assert.equal(build(dir, "--check").status, 0);
});

test("missing translations and invalid paragraph links fail before publication", t => {
  const dir = fixture(t);
  const file = join(dir, "content/oddot/privacy.json");
  const policy = JSON.parse(readFileSync(file));
  writeFileSync(file, JSON.stringify({ en: policy.en, meta: policy.meta }));
  assert.match(build(dir).stderr, /Missing ru content/);
  policy.ru.sections[0].columns[0][0] = '<a href="invalid">Link</a>';
  writeFileSync(file, JSON.stringify(policy));
  assert.match(build(dir).stderr, /Invalid link/);
});
