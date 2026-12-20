import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import brand from "../src/config/brand.json";
import previewConfig from "../src/config/link-previews.json";

export type LinkPreview = {
  path: string;
  title: string;
  description: string;
  image: string;
};

const MARKER_START = "<!-- link-preview:start -->";
const MARKER_END = "<!-- link-preview:end -->";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function normalizePath(path: string): string {
  if (!path.startsWith("/")) throw new Error(`Link preview path must start with /: ${path}`);
  if (path !== "/" && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

function absoluteUrl(origin: string, path: string): string {
  return `${origin.replace(/\/$/, "")}${path === "/" ? "/" : path}`;
}

function imageUrl(origin: string, image: string): string {
  if (/^https:\/\//.test(image)) return image;
  if (!image.startsWith("/")) throw new Error(`Link preview image must be a site path or https URL: ${image}`);
  return `${origin.replace(/\/$/, "")}${image}`;
}

export function previewTags(preview: LinkPreview, origin: string): string {
  const path = normalizePath(preview.path);
  const title = escapeHtml(preview.title);
  const description = escapeHtml(preview.description);
  const url = escapeHtml(absoluteUrl(origin, path));
  const image = escapeHtml(imageUrl(origin, preview.image));
  return [
    MARKER_START,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="ar_AR" />`,
    `<meta property="og:site_name" content="${escapeHtml(brand.name)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    MARKER_END,
  ].join("\n    ");
}

export function applyPreview(html: string, preview: LinkPreview, origin: string): string {
  const block = previewTags(preview, origin);
  const marked = new RegExp(`${MARKER_START}[\\s\\S]*?${MARKER_END}`);
  const withTitle = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(preview.title)}</title>`);
  if (marked.test(withTitle)) return withTitle.replace(marked, block);
  return withTitle.replace("</head>", `    ${block}\n  </head>`);
}

function siteOrigin(command: "serve" | "build", siteUrl?: string): string {
  if (command === "serve") return "http://127.0.0.1:5173";
  const configured = siteUrl || (JSON.parse(readFileSync(new URL("../../backend/brand.json", import.meta.url), "utf8")) as { frontend_origin?: string }).frontend_origin;
  if (!configured?.startsWith("https://")) throw new Error("Link previews need an https siteUrl.");
  return configured.replace(/\/$/, "");
}

function defaultPreview(entries: LinkPreview[]): LinkPreview {
  const preview = entries.find((entry) => normalizePath(entry.path) === "/");
  if (!preview) throw new Error("link-previews.json needs a default preview with path \"/\".");
  return preview;
}

export function linkPreviews(config: { siteUrl?: string; pages: LinkPreview[] } = previewConfig): Plugin {
  let origin = "http://127.0.0.1:5173";
  const entries = config.pages;
  return {
    name: "link-previews",
    configResolved(resolved) {
      origin = siteOrigin(resolved.command, config.siteUrl);
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        return applyPreview(html, defaultPreview(entries), origin);
      },
    },
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") return;
      const html = String(index.source);
      for (const preview of entries) {
        const path = normalizePath(preview.path);
        if (path === "/") continue;
        this.emitFile({
          type: "asset",
          fileName: `${path.slice(1)}/index.html`,
          source: applyPreview(html, preview, origin),
        });
      }
    },
  };
}
