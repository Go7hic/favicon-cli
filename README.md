# favicon-so

CLI for [favicon.so](https://favicon.so) — fetch any website's favicon or convert an image into a complete favicon package.

## Install

```bash
npm install -g favicon-so
# or
pnpm add -g favicon-so
```

## Commands

### `fetch` — Download a website's favicon

```bash
favicon-so fetch <domain> [options]
```

| Option | Description |
|--------|-------------|
| `-o, --output <path>` | Output file path (default: `./<domain>-favicon.<ext>`) |
| `--info` | Print JSON metadata instead of saving image |
| `--base-url <url>` | Override API base URL (default: `https://favicon.so`) |

**Examples:**

```bash
# Save github.com favicon
favicon-so fetch github.com

# Custom output path
favicon-so fetch github.com -o ./assets/github.png

# Print metadata (URL, format, isDefault)
favicon-so fetch github.com --info
```

**`--info` output:**

```json
{
  "url": "https://github.githubassets.com/favicons/favicon.svg",
  "format": "image/svg+xml",
  "isDefault": false
}
```

---

### `convert` — Convert image to favicon package

```bash
favicon-so convert <image> [options]
```

| Option | Description |
|--------|-------------|
| `-o, --output <dir>` | Extract files to directory (default: `./favicon-package/`) |
| `--zip <path>` | Save as ZIP instead of extracting |
| `--base-url <url>` | Override API base URL (default: `https://favicon.so`) |

**Supported formats:** PNG, JPG, WebP, GIF, BMP, TIFF, SVG

**Examples:**

```bash
# Extract favicon package to ./favicon-package/
favicon-so convert logo.png

# Extract to custom directory
favicon-so convert logo.png -o ./public/

# Save as ZIP
favicon-so convert logo.png --zip ./favicon.zip
```

**Output files:**

```
favicon.ico                  (multi-res: 16, 32, 48, 64, 128px)
favicon-16x16.png
favicon-32x32.png
favicon-48x48.png
favicon-64x64.png
favicon-128x128.png
apple-touch-icon.png         (180×180)
android-chrome-192x192.png
android-chrome-512x512.png
site.webmanifest
```

---

## Self-hosting

Point `--base-url` at your own instance:

```bash
favicon-so fetch github.com --base-url http://localhost:3000
favicon-so convert logo.png --base-url https://my-instance.example.com
```

## Development

```bash
cd cli
pnpm install
pnpm dev fetch github.com --info
pnpm build
```
