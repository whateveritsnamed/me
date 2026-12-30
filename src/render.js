const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const languages = ["en", "ru"];

function read(path) {
  return readFileSync(join(__dirname, path), "utf8").trimEnd();
}

function content(path) {
  const file = `content/${path}.json`;
  try {
    return JSON.parse(read(`../${file}`));
  } catch (error) {
    throw new Error(`${file} — ${error.message}`);
  }
}

function asset(path) {
  return readFileSync(join(__dirname, "assets", path)).toString("base64");
}

function template(name, values) {
  return read(`templates/${name}.html`).replace(/(^ *)?{{(\w+)}}/gm, (_, indent, key) => {
    const value = values[key];
    if (typeof value !== "string") throw new Error(`Missing ${key} in ${name}.html`);
    return indent ? value.replace(/^(?=.)/gm, indent) : value;
  });
}

function text(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Expected non-empty text");
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function link(value) {
  if (!/^(https:\/\/|mailto:)/.test(value) || /\s/.test(value)) throw new Error(`Invalid link ${value}`);
  return text(new URL(value).href);
}

function list(items, render) {
  if (!Array.isArray(items) || !items.length) throw new Error("Expected a non-empty list");
  return items.map(render).join("\n");
}

function paragraph(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Expected a non-empty paragraph");
  const html = value.replace(/<a href="([^"<>]+)">([^<>]+)<\/a>|[^<]+|</g, (part, url, label) => {
    if (url) return `<a href="${link(url)}">${text(label).replaceAll("&amp;nbsp;", "&nbsp;")}</a>`;
    if (part === "<") throw new Error(`Invalid markup in ${value}`);
    return part.trim() ? text(part) : part;
  });
  return `<p>${html}</p>`;
}

function font(name, weight, file, cyrillic = false) {
  const range = cyrillic ? "\n  unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;" : "";
  return `@font-face {
  font-family: ${name};
  font-weight: ${weight};
  font-display: swap;${range}
  src: url("data:font/woff2;base64,${asset(`fonts/${file}.woff2`)}") format("woff2");
}`;
}

function styles(type, hasVideo) {
  const home = type === "home";
  const rules = [read("styles/base.css")];
  if (!home) rules.push(read("styles/header.css"));
  rules.push(read(`styles/${type}.css`));
  if (hasVideo) rules.push(read("styles/video.css"));
  rules.push(font("Inter", "100 900", "inter"));
  if (!home) rules.push(font("Inter", "100 900", "inter-cyrillic", true));
  rules.push(font("Merriweather", "700", home ? "merriweather-home" : "merriweather"));
  if (!home) rules.push(font("Merriweather", "700", "merriweather-cyrillic", true));
  return rules.join("\n\n");
}

function page(type, title, meta, body, hasVideo = false) {
  const scripts = type === "home" ? [] : ["animation", "language"];
  if (hasVideo) scripts.push("video");
  const script = scripts.length ? `<script>\n${scripts.map(name => read(`scripts/${name}.js`)).join("\n\n")}\n</script>` : "";
  return template("base", {
    title, meta: text(meta), body, script, styles: styles(type, hasVideo),
    favicon: asset("favicon.png"), license: read("assets/fonts/OFL.txt")
  }) + "\n";
}

function policyContent(locale) {
  const sections = list(locale.sections, section => {
    const columns = list(section.columns, column => `<div>\n  ${list(column, paragraph).replaceAll("\n", "\n  ")}\n</div>`);
    return template("section", { title: text(section.title), columns });
  });
  return `<p class="intro">${text(locale.intro)}</p>\n${sections}`;
}

function videoLayer(slug, theme, files) {
  const sources = [];
  for (const language of languages) {
    const name = `${slug}-${theme}-${language}.mp4`;
    const path = `${slug}/${name}`;
    const source = join(__dirname, "../content", path);
    if (theme === "dark" && !existsSync(source)) continue;
    files.set(path, readFileSync(source));
    sources.push(`data-${language}="${name}"`);
  }
  return sources.length ? `<video ${sources.join(" ")} muted loop playsinline></video>` : "";
}

function gameVideo(slug, files, labels) {
  const light = videoLayer(slug, "light", files);
  const dark = videoLayer(slug, "dark", files);
  return template("video", {
    label: text(labels.en.video), ruLabel: text(labels.ru.video),
    layers: [light, dark].filter(Boolean).join("\n"),
    toggle: dark ? template("video-theme", { label: text(labels.en.darkVideo), ruLabel: text(labels.ru.darkVideo) }) : ""
  });
}

function gamePages(home, project, policy, labels, video) {
  for (const language of languages) {
    if (!project[language] || !policy[language] || !labels[language]) {
      throw new Error(`Missing ${language} content for ${project.name}`);
    }
  }
  const name = text(project.name);
  const privacy = text(labels.en.privacy);
  const ruPrivacy = text(labels.ru.privacy);
  const shared = { language: text(labels.en.language), ruLanguage: text(labels.ru.language) };
  const game = template("game", {
    name, privacy, ruPrivacy, video, arrow: read("assets/arrow.svg"),
    compact: project.compactTitle ? ' class="compact"' : "",
    header: template("header", {
      ...shared, url: link(home.url), name: text(home.name), otherPage: "",
      ruTitle: `${name} — ${text(project.ru.title)}`
    }),
    en: list(project.en.description, paragraph),
    ru: list(project.ru.description, paragraph)
  });
  const policyBody = template("privacy", {
    privacy, ruPrivacy,
    header: template("header", {
      ...shared, url: "../", name, otherPage: " data-other-page", ruTitle: `${name} — ${ruPrivacy}`
    }),
    en: policyContent(policy.en),
    ru: policyContent(policy.ru)
  });
  return {
    game: page("game", `${name} — ${text(project.en.title)}`, project.meta, game, Boolean(video)),
    policy: page("privacy", `${name} — ${privacy}`, policy.meta, policyBody)
  };
}

function renderSite() {
  const home = content("home");
  const labels = content("labels");
  const files = new Map();
  const ids = new Set();
  const cards = list(home.projects, slug => {
    if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || ids.has(slug)) {
      throw new Error(`Invalid or duplicate project ID ${slug}`);
    }
    ids.add(slug);
    const project = content(`${slug}/project`);
    if (project.type === "game") {
      const video = project.video ? gameVideo(slug, files, labels) : "";
      const result = gamePages(home, project, content(`${slug}/privacy`), labels, video);
      files.set(`${slug}/index.html`, result.game);
      files.set(`${slug}/privacy/index.html`, result.policy);
    } else if (project.type !== "app") {
      throw new Error(`Unknown project type for ${slug}`);
    }
    return template("card", {
      slug, name: text(project.name), summary: text(project.summary),
      url: link(new URL(slug, home.url).href), arrow: read("assets/arrow.svg")
    });
  });
  const contacts = list(home.contacts, contact => `<a href="${link(contact.url)}">${text(contact.name)}</a>`);
  const body = template("home", { name: text(home.name), intro: text(home.intro), contacts, cards });
  files.set("index.html", page("home", text(home.title), home.meta, body));
  return files;
}

module.exports = { renderSite };
