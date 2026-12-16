import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const index = new URL("index.html", root);
const html = readFileSync(index, "utf8");
const versionPattern = /const APP_VERSION\s*=\s*"(\d+\.\d+\.\d+)"/;
const patchListPattern = /(<div class="patch-releases">)([\s\S]*?)(    <\/div>)/;
const patchList = html.match(patchListPattern);
if (!patchList) throw new Error("Could not find the patch notes in index.html.");

const releasePattern = /<section class="patch-release">\s*<h3><span>(\d+\.\d+\.\d+)<\/span>[\s\S]*?<\/section>/g;
const releases = new Map(Array.from(patchList[2].matchAll(releasePattern), ([section, version]) => [version, section]));
const firstVersion = [...releases.keys()].at(-1);
if (!firstVersion) throw new Error("Patch notes need a starting release in index.html.");

function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

function commitChanges(message) {
  const [subject, ...body] = message.trim().split(/\r?\n\r?\n+/);
  const details = body.flatMap(paragraph => paragraph.split(/\r?\n(?=[*-] )/))
    .map(detail => detail.replace(/^[*-]\s+/, "").replace(/\s+/g, " ").trim())
    .filter(detail => detail && !/^(Co-authored-by|Signed-off-by):/i.test(detail));
  if (details.length) return details;
  const justVersion = /^(?:(?:bump|update|change[ds]?)\s+)?(?:(?:game|app)\s+)?version(?: number)?(?: (?:to )?v?\d+\.\d+\.\d+)?$/i;
  return subject && !justVersion.test(subject) ? [subject.replace(/\s+/g, " ")] : [];
}

function escapeHtml(text) {
  return text.replace(/\[([^\]]+)\]\([^\n)]+\)/g, "$1")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// First-parent history gives the versions that actually reached the release branch.
const versionCommits = git("log", "--reverse", "--first-parent", "--diff-merges=first-parent", "--no-patch", "--format=%H",
  "-G", "const APP_VERSION", "HEAD", "--", "index.html").trim().split(/\s+/).filter(Boolean);
let previous;
let started = false;
const publishedVersions = [];
let generated = 0;
for (const commit of versionCommits) {
  const version = git("show", `${commit}:index.html`).match(versionPattern)?.[1];
  if (!version || version === previous?.version) continue;
  if (version === firstVersion) started = true;
  if (started) publishedVersions.unshift(version);
  if (started && previous && !releases.has(version)) {
    const changes = git("log", "--reverse", "--topo-order", "--no-merges", "--format=%B%x00",
      `${previous.commit}..${commit}`).split("\0").flatMap(commitChanges);
    const entries = changes.length ? [...new Set(changes)] : ["Updated the game version."];
    const items = entries.map(change => `          <li>${escapeHtml(change)}</li>`);
    releases.set(version, [
      '<section class="patch-release">',
      `        <h3><span>${version}</span></h3>`,
      "        <ul>",
      ...items,
      "        </ul>",
      "      </section>"
    ].join("\n"));
    generated++;
  }
  previous = { version, commit };
}

if (generated) {
  const newline = html.includes("\r\n") ? "\r\n" : "\n";
  const draftVersions = [...releases.keys()].filter(version => !publishedVersions.includes(version));
  const ordered = new Set([...draftVersions, ...publishedVersions]);
  const sections = [...ordered].map(version => `      ${releases.get(version).replace(/\r?\n/g, newline)}`);
  writeFileSync(index, html.replace(patchListPattern, (_, opening, _content, closing) =>
    [opening, ...sections, closing].join(newline)));
}
console.log(`Generated ${generated} patch note entries.`);
