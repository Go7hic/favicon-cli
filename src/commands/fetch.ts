import { Command } from "commander"
import ora from "ora"
import chalk from "chalk"
import { writeFile, mkdir } from "fs/promises"
import { dirname, resolve } from "path"
import {
  fetchFaviconMeta,
  fetchFaviconImage,
  guessExtFromMime,
  DEFAULT_BASE_URL,
} from "../lib/api.js"

export const fetchCommand = new Command("fetch")
  .description("Fetch favicon for a domain")
  .argument("<domain>", "Domain or URL (e.g. github.com)")
  .option("-o, --output <path>", "Output file path (default: ./<domain>-favicon.<ext>)")
  .option("--info", "Print JSON metadata instead of saving image")
  .option("--base-url <url>", "API base URL", DEFAULT_BASE_URL)
  .action(async (domain: string, opts: { output?: string; info?: boolean; baseUrl: string }) => {
    if (opts.info) {
      const spinner = ora(`Fetching metadata for ${chalk.cyan(domain)}...`).start()
      try {
        const meta = await fetchFaviconMeta(domain, opts.baseUrl)
        spinner.succeed("Done")
        console.log(JSON.stringify(meta, null, 2))
      } catch (err) {
        spinner.fail(chalk.red(String(err)))
        process.exit(1)
      }
      return
    }

    const spinner = ora(`Fetching favicon for ${chalk.cyan(domain)}...`).start()
    try {
      const { buffer, contentType } = await fetchFaviconImage(domain, opts.baseUrl)
      const ext = guessExtFromMime(contentType)

      const sanitized = domain.replace(/[^a-z0-9.-]/gi, "_")
      const outPath = opts.output ?? `./${sanitized}-favicon.${ext}`
      const resolved = resolve(outPath)

      await mkdir(dirname(resolved), { recursive: true })
      await writeFile(resolved, buffer)

      spinner.succeed(
        `Saved ${chalk.green(outPath)} ${chalk.dim(`(${contentType}, ${(buffer.length / 1024).toFixed(1)} KB)`)}`
      )
    } catch (err) {
      spinner.fail(chalk.red(String(err)))
      process.exit(1)
    }
  })
