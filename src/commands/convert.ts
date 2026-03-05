import { Command } from "commander"
import ora from "ora"
import chalk from "chalk"
import { writeFile, mkdir } from "fs/promises"
import { resolve, join } from "path"
import JSZip from "jszip"
import { convertImage, DEFAULT_BASE_URL } from "../lib/api.js"

export const convertCommand = new Command("convert")
  .description("Convert an image into a complete favicon package")
  .argument("<image>", "Image file path (PNG, JPG, WebP, GIF, BMP, TIFF, SVG)")
  .option(
    "-o, --output <dir>",
    "Extract favicon files to this directory (default: ./favicon-package/)"
  )
  .option("--zip <path>", "Save as ZIP instead of extracting (e.g. ./favicon.zip)")
  .option("--base-url <url>", "API base URL", DEFAULT_BASE_URL)
  .action(
    async (
      imagePath: string,
      opts: { output?: string; zip?: string; baseUrl: string }
    ) => {
      const spinner = ora(`Converting ${chalk.cyan(imagePath)}...`).start()

      let zipBuffer: Buffer
      try {
        zipBuffer = await convertImage(imagePath, opts.baseUrl)
        spinner.succeed("Conversion complete")
      } catch (err) {
        spinner.fail(chalk.red(String(err)))
        process.exit(1)
      }

      if (opts.zip) {
        const outPath = resolve(opts.zip)
        await mkdir(resolve(opts.zip, ".."), { recursive: true })
        await writeFile(outPath, zipBuffer)
        console.log(
          chalk.green(`✓`) +
            ` Saved ZIP: ${chalk.bold(opts.zip)} ${chalk.dim(`(${(zipBuffer.length / 1024).toFixed(1)} KB)`)}`
        )
        return
      }

      // Extract ZIP
      const outDir = resolve(opts.output ?? "./favicon-package")
      await mkdir(outDir, { recursive: true })

      const zip = await JSZip.loadAsync(zipBuffer)
      const files = Object.entries(zip.files).filter(([, f]) => !f.dir)

      const extractSpinner = ora(`Extracting ${files.length} files to ${chalk.cyan(outDir)}...`).start()
      const extracted: { name: string; size: number }[] = []
      await Promise.all(
        files.map(async ([name, file]) => {
          const content = await file.async("nodebuffer")
          const dest = join(outDir, name)
          await mkdir(resolve(dest, ".."), { recursive: true })
          await writeFile(dest, content)
          extracted.push({ name, size: content.length })
        })
      )
      extractSpinner.succeed(`Extracted to ${chalk.green(outDir)}`)

      console.log()
      console.log(chalk.dim("Files:"))
      for (const { name, size } of extracted.sort((a, b) => a.name.localeCompare(b.name))) {
        console.log(`  ${chalk.dim("·")} ${name} ${chalk.dim(`(${(size / 1024).toFixed(1)} KB)`)}`)
      }
    }
  )
