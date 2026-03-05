#!/usr/bin/env node

// src/index.ts
import { Command as Command3 } from "commander";

// src/commands/fetch.ts
import { Command } from "commander";
import ora from "ora";
import chalk from "chalk";
import { writeFile, mkdir } from "fs/promises";
import { dirname, resolve } from "path";

// src/lib/api.ts
var DEFAULT_BASE_URL = "https://favicon.so";
async function fetchFaviconMeta(domain, baseUrl) {
  const url = `${baseUrl}/api/favicon?url=${encodeURIComponent(domain)}&raw=true`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
async function fetchFaviconImage(domain, baseUrl) {
  const url = `${baseUrl}/api/favicon?url=${encodeURIComponent(domain)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  const contentType = res.headers.get("content-type") ?? "image/x-icon";
  const buffer = Buffer.from(await res.arrayBuffer());
  return { buffer, contentType };
}
async function convertImage(imagePath, baseUrl) {
  const { readFile } = await import("fs/promises");
  const { extname } = await import("path");
  const imageBuffer = await readFile(imagePath);
  const ext = extname(imagePath).toLowerCase().replace(".", "");
  const mimeMap = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    bmp: "image/bmp",
    tiff: "image/tiff",
    tif: "image/tiff",
    svg: "image/svg+xml"
  };
  const mimeType = mimeMap[ext] ?? "application/octet-stream";
  const url = `${baseUrl}/api/convert`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": mimeType },
    body: imageBuffer
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error: ${res.status} ${res.statusText} \u2014 ${text}`);
  }
  return Buffer.from(await res.arrayBuffer());
}
function guessExtFromMime(contentType) {
  const map = {
    "image/svg+xml": "svg",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico"
  };
  for (const [mime, ext] of Object.entries(map)) {
    if (contentType.includes(mime)) return ext;
  }
  return "ico";
}

// src/commands/fetch.ts
var fetchCommand = new Command("fetch").description("Fetch favicon for a domain").argument("<domain>", "Domain or URL (e.g. github.com)").option("-o, --output <path>", "Output file path (default: ./<domain>-favicon.<ext>)").option("--info", "Print JSON metadata instead of saving image").option("--base-url <url>", "API base URL", DEFAULT_BASE_URL).action(async (domain, opts) => {
  if (opts.info) {
    const spinner2 = ora(`Fetching metadata for ${chalk.cyan(domain)}...`).start();
    try {
      const meta = await fetchFaviconMeta(domain, opts.baseUrl);
      spinner2.succeed("Done");
      console.log(JSON.stringify(meta, null, 2));
    } catch (err) {
      spinner2.fail(chalk.red(String(err)));
      process.exit(1);
    }
    return;
  }
  const spinner = ora(`Fetching favicon for ${chalk.cyan(domain)}...`).start();
  try {
    const { buffer, contentType } = await fetchFaviconImage(domain, opts.baseUrl);
    const ext = guessExtFromMime(contentType);
    const sanitized = domain.replace(/[^a-z0-9.-]/gi, "_");
    const outPath = opts.output ?? `./${sanitized}-favicon.${ext}`;
    const resolved = resolve(outPath);
    await mkdir(dirname(resolved), { recursive: true });
    await writeFile(resolved, buffer);
    spinner.succeed(
      `Saved ${chalk.green(outPath)} ${chalk.dim(`(${contentType}, ${(buffer.length / 1024).toFixed(1)} KB)`)}`
    );
  } catch (err) {
    spinner.fail(chalk.red(String(err)));
    process.exit(1);
  }
});

// src/commands/convert.ts
import { Command as Command2 } from "commander";
import ora2 from "ora";
import chalk2 from "chalk";
import { writeFile as writeFile2, mkdir as mkdir2 } from "fs/promises";
import { resolve as resolve2, join } from "path";
import JSZip from "jszip";
var convertCommand = new Command2("convert").description("Convert an image into a complete favicon package").argument("<image>", "Image file path (PNG, JPG, WebP, GIF, BMP, TIFF, SVG)").option(
  "-o, --output <dir>",
  "Extract favicon files to this directory (default: ./favicon-package/)"
).option("--zip <path>", "Save as ZIP instead of extracting (e.g. ./favicon.zip)").option("--base-url <url>", "API base URL", DEFAULT_BASE_URL).action(
  async (imagePath, opts) => {
    const spinner = ora2(`Converting ${chalk2.cyan(imagePath)}...`).start();
    let zipBuffer;
    try {
      zipBuffer = await convertImage(imagePath, opts.baseUrl);
      spinner.succeed("Conversion complete");
    } catch (err) {
      spinner.fail(chalk2.red(String(err)));
      process.exit(1);
    }
    if (opts.zip) {
      const outPath = resolve2(opts.zip);
      await mkdir2(resolve2(opts.zip, ".."), { recursive: true });
      await writeFile2(outPath, zipBuffer);
      console.log(
        chalk2.green(`\u2713`) + ` Saved ZIP: ${chalk2.bold(opts.zip)} ${chalk2.dim(`(${(zipBuffer.length / 1024).toFixed(1)} KB)`)}`
      );
      return;
    }
    const outDir = resolve2(opts.output ?? "./favicon-package");
    await mkdir2(outDir, { recursive: true });
    const zip = await JSZip.loadAsync(zipBuffer);
    const files = Object.entries(zip.files).filter(([, f]) => !f.dir);
    const extractSpinner = ora2(`Extracting ${files.length} files to ${chalk2.cyan(outDir)}...`).start();
    const extracted = [];
    await Promise.all(
      files.map(async ([name, file]) => {
        const content = await file.async("nodebuffer");
        const dest = join(outDir, name);
        await mkdir2(resolve2(dest, ".."), { recursive: true });
        await writeFile2(dest, content);
        extracted.push({ name, size: content.length });
      })
    );
    extractSpinner.succeed(`Extracted to ${chalk2.green(outDir)}`);
    console.log();
    console.log(chalk2.dim("Files:"));
    for (const { name, size } of extracted.sort((a, b) => a.name.localeCompare(b.name))) {
      console.log(`  ${chalk2.dim("\xB7")} ${name} ${chalk2.dim(`(${(size / 1024).toFixed(1)} KB)`)}`);
    }
  }
);

// src/index.ts
var program = new Command3();
program.name("favicon-so").description("CLI for favicon.so \u2014 fetch favicons & convert images to favicon packages").version("0.1.0");
program.addCommand(fetchCommand);
program.addCommand(convertCommand);
program.parse();
