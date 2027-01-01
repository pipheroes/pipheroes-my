import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "dist");
const SITE_URL = "https://myy.pipheroes.com";

function parseFrontMatter(source, filePath) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(filePath + ": missing YAML front matter.");
  const metadata = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([a-zA-Z_][\w-]*):\s*(.*)$/);
    if (!field) continue;
    let value = field[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    metadata[field[1]] = value;
  }
  return { metadata, body: match[2].trim() };
}

async function collectMarkdown(directory) {
  let entries;
  try { entries = await fs.readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectMarkdown(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(fullPath);
  }
  return files.sort();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function resolvePublicPath(metadata, filePath) {
  const sourceUrl = metadata.source_url;
  if (!sourceUrl || !sourceUrl.startsWith("/") || sourceUrl.startsWith("//") || sourceUrl.includes("..")) {
    throw new Error(filePath + ": source_url must be a safe root-relative URL.");
  }
  if (metadata.layout === "post" && !/^\/\d{4}\/\d{2}\/[a-z0-9-]+\.html$/.test(sourceUrl)) {
    throw new Error(filePath + ": post source_url must use /YYYY/MM/slug.html.");
  }
  if (metadata.layout === "page" && !/^\/p\/[a-z0-9-]+\.html$/.test(sourceUrl)) {
    throw new Error(filePath + ": page source_url must use /p/slug.html.");
  }
  if (!["post", "page"].includes(metadata.layout)) throw new Error(filePath + ': layout must be "post" or "page".');
  return sourceUrl;
}

function renderDocument(metadata, body, publicPath) {
  const title = escapeHtml(metadata.title);
  const description = escapeHtml(metadata.description || metadata.excerpt || metadata.title);
  const published = escapeHtml(metadata.published || "");
  const isPost = metadata.layout === "post";
  const dateMarkup = isPost && published ? '<time datetime="' + published + '">' + published.slice(0, 10) + "</time>" : "";
  return '<!doctype html>\n<html lang="ms">\n<head>\n' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta name="description" content="' + description + '">\n' +
    '<link rel="canonical" href="' + SITE_URL + publicPath + '">\n' +
    '<meta property="og:type" content="' + (isPost ? "article" : "website") + '">\n' +
    '<meta property="og:title" content="' + title + '"><meta property="og:description" content="' + description + '">\n' +
    '<meta property="og:url" content="' + SITE_URL + publicPath + '"><title>' + title + ' | Pipheroes</title>\n' +
    '<style>:root{color-scheme:dark;--bg:#0d1522;--text:#f3f6fb;--muted:#a5b2c5;--accent:#8bd3c7;--line:#2a3a50}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.75 system-ui,sans-serif}header,main,footer{width:min(820px,calc(100% - 36px));margin:0 auto}header{padding:28px 0;border-bottom:1px solid var(--line)}a{color:var(--accent)}header a,footer a{text-decoration:none;font-weight:700}main{padding:48px 0 72px}h1{font-size:clamp(2rem,6vw,3.2rem);line-height:1.15}time{color:var(--muted);font-size:.9rem}.article-content{margin-top:32px;overflow-wrap:anywhere}.article-content img{max-width:100%;height:auto}footer{padding:24px 0 36px;border-top:1px solid var(--line);color:var(--muted)}</style>\n' +
    '</head><body><header><a href="/">Pipheroes</a></header><main><article><h1>' + title + '</h1>' +
    dateMarkup + '<div class="article-content">' + body + '</div></article></main>' +
    '<footer><a href="/">Utama</a> · Pipheroes</footer></body></html>\n';
}

async function main() {
  const files = [...await collectMarkdown(path.join(ROOT, "posts")), ...await collectMarkdown(path.join(ROOT, "pages"))];
  const entries = [];
  for (const filePath of files) {
    const source = await fs.readFile(filePath, "utf8");
    const parsed = parseFrontMatter(source, path.relative(ROOT, filePath));
    if (!parsed.metadata.title) throw new Error(filePath + ": missing title.");
    const publicPath = resolvePublicPath(parsed.metadata, filePath);
    const outputPath = path.join(OUTPUT, publicPath.replace(/^\/+/, ""));
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, renderDocument(parsed.metadata, parsed.body, publicPath), "utf8");
    entries.push({ ...parsed.metadata, publicPath });
  }

  const posts = entries.filter((entry) => entry.layout === "post")
    .sort((a, b) => String(b.published || "").localeCompare(String(a.published || "")));
  const pages = entries.filter((entry) => entry.layout === "page")
    .sort((a, b) => a.title.localeCompare(b.title, "ms"));
  const cards = posts.map((post) => '<article class="card"><time>' + escapeHtml(String(post.published || "").slice(0, 10)) +
    '</time><h2><a href="' + escapeHtml(post.publicPath) + '">' + escapeHtml(post.title) +
    '</a></h2><p>' + escapeHtml(post.excerpt || post.description || "") + '</p></article>').join("\n");
  const pageLinks = pages.map((page) => '<a href="' + escapeHtml(page.publicPath) + '">' + escapeHtml(page.title) + "</a>").join(" · ");
  const homepage = '<!doctype html><html lang="ms"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Artikel, panduan dan idea daripada Pipheroes.">' +
    '<link rel="canonical" href="' + SITE_URL + '/"><title>Pipheroes | Artikel terkini</title>' +
    '<style>:root{color-scheme:dark;--bg:#0d1522;--surface:#141f30;--text:#f3f6fb;--muted:#a5b2c5;--accent:#8bd3c7;--line:#2a3a50}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.7 system-ui,sans-serif}header,main,footer{width:min(900px,calc(100% - 36px));margin:0 auto}header{padding:28px 0;border-bottom:1px solid var(--line)}a{color:var(--accent)}main{padding:48px 0 72px}h1{font-size:clamp(2rem,6vw,3.2rem)}.list{display:grid;gap:16px}.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:22px}.card h2{margin:8px 0}.card h2 a{color:var(--text);text-decoration:none}time{color:var(--muted);font-size:.9rem}footer{padding:24px 0 36px;border-top:1px solid var(--line);color:var(--muted)}</style></head>' +
    '<body><header><a href="/">Pipheroes</a></header><main><h1>Artikel terkini</h1><p>Artikel, panduan dan idea daripada Pipheroes.</p>' +
    '<section class="list">' + (cards || "<p>Belum ada artikel yang diterbitkan.</p>") + '</section></main><footer>' + pageLinks +
    '</footer></body></html>';
  await fs.writeFile(path.join(OUTPUT, "index.html"), homepage, "utf8");
  const urls = ['  <url><loc>' + SITE_URL + '/</loc></url>',
    ...entries.map((entry) => '  <url><loc>' + SITE_URL + escapeHtml(entry.publicPath) + '</loc></url>')];
  await fs.writeFile(path.join(OUTPUT, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join("\n") + "\n</urlset>\n", "utf8");
  process.stdout.write("Built " + posts.length + " posts and " + pages.length + " pages.\n");
}

main().catch((error) => { process.stderr.write(error.message + "\n"); process.exitCode = 1; });
