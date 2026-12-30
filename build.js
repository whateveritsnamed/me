const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");
const { renderSite } = require("./src/render");

const output = join(__dirname, "public");
const archive = join(__dirname, "public.zip");
const maxBuffer = 64 * 1024 * 1024;

function isCurrent(file, data) {
  return existsSync(file) && readFileSync(file).equals(data);
}

function archiveMatches(files) {
  if (!existsSync(archive)) return false;
  try {
    const names = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" }).trimEnd().split("\n");
    if (names.length !== files.size || new Set(names).size !== files.size) return false;
    return names.every(name => files.has(name) &&
      execFileSync("unzip", ["-p", archive, name], { maxBuffer }).equals(files.get(name)));
  } catch (error) {
    if (error.code === "ENOENT") throw error;
    return false;
  }
}

function update(name, current, check, write) {
  if (current) {
    console.log("unchanged", name);
  } else if (check) {
    console.error("outdated ", name);
    process.exitCode = 1;
  } else {
    write();
    console.log("updated  ", name);
  }
}

function build(args) {
  if (args.some(arg => !["--zip", "--check"].includes(arg))) throw new Error("Usage: node build.js [--zip] [--check]");
  const check = args.includes("--check");
  const files = new Map();
  for (const [name, data] of renderSite()) files.set(name, Buffer.isBuffer(data) ? data : Buffer.from(data));
  files.set("app-ads.txt", readFileSync(join(__dirname, "content/app-ads.txt")));
  for (const [name, data] of files) {
    const file = join(output, name);
    update(`public/${name}`, isCurrent(file, data), check, () => {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, data);
    });
  }
  update("public.zip", archiveMatches(files), check, () => {
    const zip = execFileSync("zip", ["-Xq", "-", ...files.keys()], { cwd: output, maxBuffer });
    writeFileSync(archive, zip);
  });
}

build(process.argv.slice(2));
