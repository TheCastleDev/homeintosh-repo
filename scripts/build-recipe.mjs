#!/usr/bin/env node
// Build a single recipe into a portable Intel macOS archive.
//
//   node scripts/build-recipe.mjs <id> [outdir]
//
// - `git` recipes are cloned, their commands are run in order and the binary is
//   packed as <id>-<version>-x86_64-apple-darwin.tar.gz.
// - `bin` recipes are simply downloaded under the same name.
// - `app` recipes are downloaded untouched (already a .dmg/.zip).
//
// The output can be attached to a GitHub release and referenced as the `bin:`
// link of the recipe, so users never have to compile it themselves.

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { tmpdir } from "node:os";

const ROOT = resolve(new URL("..", import.meta.url).pathname);

const id = process.argv[2];
const outdir = resolve(process.argv[3] || "dist");
if (!id) {
  console.error("usage: node scripts/build-recipe.mjs <id> [outdir]");
  process.exit(1);
}

const recipePath = join(ROOT, "recipes", `${id}.md`);
if (!existsSync(recipePath)) {
  console.error(`recipe not found: recipes/${id}.md`);
  process.exit(1);
}

// ---- tiny front matter parser (same subset as validate.mjs) ----------------

function parseScalar(raw) {
  let value = raw.trim();
  if (!value) return "";
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function frontmatter(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") throw new Error("missing front matter");
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end === -1) throw new Error("unterminated front matter");
  const meta = {};
  let i = 1;
  while (i < end) {
    const line = lines[i];
    const top = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!top) {
      i += 1;
      continue;
    }
    const [, key, rest] = top;
    if (rest.trim() === "") {
      const children = [];
      i += 1;
      while (i < end && (lines[i].trim() === "" || /^\s/.test(lines[i]))) {
        if (lines[i].trim()) children.push(lines[i]);
        i += 1;
      }
      if (children.length && children[0].trim().startsWith("- ")) {
        meta[key] = children.map((child) => parseScalar(child.trim().slice(1)));
      } else {
        const map = {};
        let lastListKey = null;
        for (const child of children) {
          const listItem = child.match(/^\s+-\s*(.*)$/);
          if (listItem && lastListKey) {
            map[lastListKey].push(parseScalar(listItem[1]));
            continue;
          }
          if (!/^\s{0,2}[A-Za-z0-9_-]+\s*:/.test(child)) continue;
          const index = child.indexOf(":");
          const childKey = child.slice(0, index).trim();
          const childValue = child.slice(index + 1).trim();
          if (childValue === "") {
            map[childKey] = [];
            lastListKey = childKey;
          } else {
            map[childKey] = parseScalar(childValue);
            lastListKey = null;
          }
        }
        meta[key] = map;
      }
      continue;
    }
    meta[key] = parseScalar(rest);
    i += 1;
  }
  return meta;
}

const meta = frontmatter(readFileSync(recipePath, "utf8"));
const version = meta.version || "0.0.0";
const name = `${id}-${version}-x86_64-apple-darwin`;
const archive = join(outdir, `${name}.tar.gz`);
mkdirSync(outdir, { recursive: true });

function run(command, cwd, env = {}) {
  console.log(`→ ${command}`);
  const result = spawnSync(command, {
    cwd,
    shell: "/bin/bash",
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(`command failed (${result.status}): ${command}`);
  }
}

if (meta.bin) {
  console.log(`bin recipe: downloading ${meta.bin}`);
  const ext = meta.bin.match(/\.(tar\.gz|tgz|zip)$/i)?.[0] || ".tar.gz";
  execFileSync("curl", ["-fL", "--retry", "3", "-o", join(outdir, `${name}${ext}`), meta.bin], {
    stdio: "inherit",
  });
  console.log(`✓ ${join(outdir, `${name}${ext}`)}`);
  process.exit(0);
}

if (meta.app) {
  console.log(`app recipe: downloading ${meta.app}`);
  const ext = meta.app.match(/\.(dmg|zip|tar\.gz|tgz)$/i)?.[0] || ".zip";
  execFileSync("curl", ["-fL", "--retry", "3", "-o", join(outdir, `${name}${ext}`), meta.app], {
    stdio: "inherit",
  });
  console.log(`✓ ${join(outdir, `${name}${ext}`)}`);
  process.exit(0);
}

if (!meta.git) {
  console.error("recipe has no bin, app or git variant");
  process.exit(1);
}

const git = meta.git;
if (!Array.isArray(git.commands) || git.commands.length === 0) {
  console.error("git recipe has no commands");
  process.exit(1);
}

const work = join(tmpdir(), `homeintosh-build-${id}-${Date.now()}`);
const src = join(work, "src");
const prefix = join(work, "prefix");
mkdirSync(src, { recursive: true });
mkdirSync(prefix, { recursive: true });

try {
  console.log(`git recipe: cloning ${git.url}`);
  const cloneArgs = ["clone", "--depth", "1"];
  if (git.rev) cloneArgs.push("--branch", git.rev);
  cloneArgs.push(git.url, src);
  const clone = spawnSync("git", cloneArgs, { stdio: "inherit" });
  if (clone.status !== 0 && git.rev) {
    console.log(`branch ${git.rev} not found, cloning the default branch and checking out`);
    execFileSync("git", ["clone", git.url, src], { stdio: "inherit" });
    run(`git checkout ${JSON.stringify(git.rev)}`, src);
  } else if (clone.status !== 0) {
    throw new Error("git clone failed");
  }

  const env = {
    PREFIX: prefix,
    HOMEINTOSH_PREFIX: prefix,
    HOMEINTOSH_ID: id,
    HOMEBREW_PREFIX: process.env.HOMEBREW_PREFIX || "/usr/local",
  };
  for (const command of git.commands) {
    run(command, src, env);
  }

  const candidates = [join(src, "target/release", id), join(src, "target/debug", id), join(prefix, "bin", id)];
  let binary = candidates.find((path) => existsSync(path) && statSync(path).isFile());
  if (!binary) {
    const found = [];
    const walk = (dir, depth) => {
      if (depth > 5) return;
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        const stat = statSync(path);
        if (stat.isDirectory()) {
          if (entry === ".git") continue;
          walk(path, depth + 1);
        } else if (entry === id || entry === `${id}.exe`) {
          found.push(path);
        }
      }
    };
    walk(src, 0);
    walk(prefix, 0);
    binary = found[0];
  }
  if (!binary) {
    throw new Error(`no binary named \`${id}\` was produced by the commands`);
  }

  console.log(`packing ${binary}`);
  const staging = join(work, "stage");
  mkdirSync(staging, { recursive: true });
  cpSync(binary, join(staging, id));
  execFileSync("chmod", ["+x", join(staging, id)]);
  const license = ["LICENSE", "LICENSE.md", "COPYING", "LICENSE-MIT"].map((file) => join(src, file)).find(existsSync);
  if (license) cpSync(license, join(staging, basename(license)));
  writeFileSync(
    join(staging, "BUILD.txt"),
    `recipe: ${id}\nversion: ${version}\nbuilt: ${new Date().toISOString()}\nsource: ${git.url}\nrev: ${git.rev || "default"}\n`,
  );
  execFileSync("tar", ["-czf", archive, "-C", staging, "."], { stdio: "inherit" });
  console.log(`✓ ${archive}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
