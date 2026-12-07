#!/usr/bin/env node
// Validate every recipe in this repository without any dependency.
//
// The parser below understands the small YAML subset used by recipe front
// matter: scalars, inline lists, block lists and one level of nested maps.
// It mirrors crates/homeintosh-core/src/recipe.rs closely enough to catch the
// mistakes contributors actually make.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, basename, extname } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const RECIPES = join(ROOT, "recipes");

function parseScalar(raw) {
  let value = raw.trim();
  if (!value) return "";
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseInlineList(raw) {
  const inner = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  if (!inner.trim()) return [];
  return inner.split(",").map((item) => parseScalar(item));
}

function splitFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  if (lines[0]?.trim() !== "---") return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end === -1) return null;
  return {
    frontmatter: lines.slice(1, end),
    body: lines.slice(end + 1).join("\n"),
  };
}

function parseFrontmatter(lines) {
  const meta = {};
  let i = 0;
  const indentOf = (line) => line.match(/^\s*/)[0].length;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) {
      i += 1;
      continue;
    }
    const top = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!top) {
      i += 1;
      continue;
    }
    const [, key, rest] = top;
    if (rest.trim() === "") {
      // Could be a nested map or a block list.
      const children = [];
      i += 1;
      while (i < lines.length) {
        const child = lines[i];
        if (!child.trim() || child.trim().startsWith("#")) {
          i += 1;
          continue;
        }
        if (indentOf(child) === 0) break;
        children.push(child);
        i += 1;
      }
      if (children.length && children[0].trim().startsWith("- ")) {
        meta[key] = children.map((child) => parseScalar(child.trim().slice(1)));
      } else {
        const map = {};
        let listKey = null;
        for (const child of children) {
          const item = child.match(/^\s+-\s*(.*)$/);
          if (item && listKey) {
            map[listKey].push(parseScalar(item[1]));
            continue;
          }
          const index = child.indexOf(":");
          if (index === -1) continue;
          const childKey = child.slice(0, index).trim();
          const childValue = child.slice(index + 1).trim();
          if (childValue === "") {
            map[childKey] = [];
            listKey = childKey;
            continue;
          }
          map[childKey] = parseScalar(childValue);
          listKey = null;
        }
        meta[key] = map;
      }
      continue;
    }
    if (rest.trim().startsWith("[") && rest.trim().endsWith("]")) {
      meta[key] = parseInlineList(rest);
    } else {
      meta[key] = parseScalar(rest);
    }
    i += 1;
  }
  return meta;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) out.push(...walk(path));
    else if (extname(entry) === ".md") out.push(path);
  }
  return out;
}

function isHttps(value) {
  return typeof value === "string" && /^https:\/\/\S+$/i.test(value.trim());
}

function isStringArray(value) {
  return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string");
}

const errors = [];
const warnings = [];
const ids = new Map();

function fail(file, message) {
  errors.push(`${relative(ROOT, file)}: ${message}`);
}

function warn(file, message) {
  warnings.push(`${relative(ROOT, file)}: ${message}`);
}

let files = [];
try {
  files = walk(RECIPES);
} catch {
  console.error("No recipes/ directory found.");
  process.exit(1);
}

for (const file of files.sort()) {
  const text = readFileSync(file, "utf8");
  const parts = splitFrontmatter(text);
  if (!parts) {
    fail(file, "missing `---` front matter block");
    continue;
  }
  const meta = parseFrontmatter(parts.frontmatter);
  const name = meta.name || meta.title;
  const id = meta.id || meta.package || meta.slug;

  if (!id || typeof id !== "string") {
    fail(file, "missing `id`");
    continue;
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    fail(file, `id \`${id}\` must be lowercase letters, digits and hyphens`);
  }
  if (basename(file, ".md") !== id) {
    fail(file, `file name must match the id (\`recipes/${id}.md\`)`);
  }
  if (ids.has(id)) {
    fail(file, `duplicate id \`${id}\`, also used by ${relative(ROOT, ids.get(id))}`);
  }
  ids.set(id, file);

  if (!name) fail(file, "missing `name`");
  if (!meta.version) fail(file, "missing `version`");
  if (!meta.creator) warn(file, "missing `creator`");
  if (!meta.description) warn(file, "missing `description`");

  const hasBin = meta.bin !== undefined;
  const hasApp = meta.app !== undefined;
  const hasGit = meta.git !== undefined;
  if (!hasBin && !hasApp && !hasGit) {
    fail(file, "declares none of `bin`, `app` or `git`");
  }

  if (hasBin) {
    if (typeof meta.bin !== "string" || !isHttps(meta.bin)) {
      fail(file, "`bin` must be a single https download link");
    }
    for (const legacy of ["bin_sha256", "bin_binary", "sha256", "binary"]) {
      if (meta[legacy] !== undefined) {
        warn(file, `\`${legacy}\` is not used by Homeintosh anymore; remove it`);
      }
    }
  }

  if (hasApp) {
    if (typeof meta.app !== "string" || !isHttps(meta.app)) {
      fail(file, "`app` must be a single https download link");
    } else if (!/\.(dmg|zip|tar\.gz|tgz)$/i.test(meta.app)) {
      warn(file, "`app` should point to a .dmg, .zip or .tar.gz");
    }
  }

  if (hasGit) {
    const git = meta.git;
    if (typeof git !== "object" || Array.isArray(git)) {
      fail(file, "`git` must be a map with `url` and `commands`");
    } else {
      if (!isHttps(git.url)) fail(file, "`git.url` must be an https repository URL");
      if (!isStringArray(git.commands)) {
        fail(file, "`git.commands` must be a non-empty list of commands");
      }
      if (git.rev !== undefined && typeof git.rev !== "string") {
        fail(file, "`git.rev` must be a string");
      }
    }
  }

  if (!parts.body.trim()) warn(file, "README body is empty");
}

for (const message of warnings) console.warn(`warning: ${message}`);

if (errors.length) {
  for (const message of errors) console.error(`error: ${message}`);
  console.error(`\n${errors.length} error(s) in ${files.length} recipe(s).`);
  process.exit(1);
}

console.log(`✓ ${files.length} recipe(s) valid (${warnings.length} warning(s)).`);
