// 站点构建脚本
// 读取 site.config.json、content/ 与 assets/，生成静态站点到 dist/
// 用法：npm run build

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');

function readJSON(rel, fallback) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback;
}

const CONFIG = readJSON('site.config.json', {});
const HOME = readJSON('content/home.json', {});
const PROJECTS = readJSON('content/projects.json', []);

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body: raw.slice(m[0].length) };
}

function formatDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return `${y} 年 ${m} 月 ${d} 日`;
}

function readingMinutes(text) {
  const cjk = (text.match(/[一-鿿]/g) || []).length;
  const words = text
    .replace(/[一-鿿]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(cjk / 400 + words / 220));
}

// ---------- 文章 ----------

const postsDir = path.join(ROOT, 'content/posts');
const posts = (fs.existsSync(postsDir) ? fs.readdirSync(postsDir) : [])
  .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
  .map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const tags = String(data.tags || '')
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      slug,
      title: data.title || slug,
      date: data.date || '1970-01-01',
      tags,
      summary: data.summary || '',
      deck: data.deck || '',
      image: data.image || '',
      minutes: readingMinutes(body),
      html: marked.parse(body),
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

// ---------- 公共片段 ----------

const initial = (CONFIG.title || 'P').slice(0, 1).toUpperCase();
const FAVICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#d95f49"/><text x="50" y="70" font-family="system-ui,sans-serif" font-size="54" font-weight="800" fill="#ffffff" text-anchor="middle">${initial}</text></svg>`
  );

function navHTML(current) {
  const links = (CONFIG.nav || [])
    .map(
      (item) =>
        `<a href="${esc(item.href)}"${item.href === current ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`
    )
    .join('');
  return `<header class="site-header"><div class="container">
      <a class="site-logo" href="/">${esc(CONFIG.title)}<span class="site-logo-secondary">${esc(CONFIG.titleSecondary)}</span></a>
      <nav class="site-nav">${links}</nav>
    </div></header>`;
}

function footerHTML() {
  return `<footer class="site-footer"><div class="container footer-inner">
      <p>© ${new Date().getFullYear()} ${esc(CONFIG.title)} · Powered by GitHub Pages</p>
      <div class="footer-links">
        <a href="${esc(CONFIG.github)}" target="_blank" rel="noreferrer">GitHub</a>
        <a href="mailto:${esc(CONFIG.email)}">Email</a>
      </div>
    </div></footer>`;
}

function layout({ title, current, content, description }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title || CONFIG.description)}</title>
  <meta name="description" content="${esc(description || CONFIG.description)}">
  <link rel="icon" href="${FAVICON}">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
${navHTML(current)}
<main class="content">
${content}
</main>
${footerHTML()}
</body>
</html>
`;
}

// ---------- 卡片 ----------

function postCard(p) {
  const media = p.image
    ? `<img src="${esc(p.image)}" alt="" loading="lazy">`
    : `<div class="post-card-placeholder"><span>${esc(p.tags[0] || 'note')}</span></div>`;
  return `<a class="post-card" href="/blog/${esc(p.slug)}/">
        ${media}
        <div class="card-body">
          <p class="eyebrow">${p.tags.map(esc).join(' / ') || 'note'}</p>
          <h3>${esc(p.title)}</h3>
          <p class="card-meta">${formatDate(p.date)} · ${p.minutes} 分钟阅读</p>
        </div>
      </a>`;
}

function writingCard(p) {
  return `<article class="writing-card">
        <div class="writing-card-meta">
          <time datetime="${esc(p.date)}">${formatDate(p.date)}</time>
          ${p.tags.length ? `<span class="writing-tags">${p.tags.map(esc).join(' · ')}</span>` : ''}
          <span>${p.minutes} 分钟阅读</span>
        </div>
        <h2><a href="/blog/${esc(p.slug)}/">${esc(p.title)}</a></h2>
        ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
      </article>`;
}

function projectCard(pr) {
  const media = pr.image
    ? `<img src="${esc(pr.image)}" alt="" loading="lazy">`
    : `<div class="project-placeholder"><span>${esc(pr.letter || pr.title.slice(0, 1))}</span></div>`;
  const attrs = pr.external ? ' target="_blank" rel="noreferrer"' : '';
  return `<a class="project-card" href="${esc(pr.link || '#')}"${attrs}>
        ${media}
        <div class="card-content">
          ${pr.status ? `<p class="eyebrow">${esc(pr.status)}</p>` : ''}
          <h3>${esc(pr.title)}</h3>
          <span>${esc(pr.description || '')}</span>
        </div>
      </a>`;
}

// ---------- 页面 ----------

function heroHTML() {
  const candidates = ['hero.jpg', 'hero.jpeg', 'hero.png', 'hero.webp'];
  const found = candidates
    .map((f) => path.join(ROOT, 'assets/images', f))
    .find((p) => fs.existsSync(p));
  const media = found
    ? `<img src="/assets/images/${path.basename(found)}" alt="${esc(CONFIG.title)}">`
    : `<div class="hero-placeholder">
          <span class="hero-monogram">${esc(initial)}</span>
          <span class="hero-hint">把一张竖向照片放到 assets/images/hero.jpg 即可替换这里</span>
        </div>`;
  return `<section class="hero"><div class="container hero-inner">
      <div class="hero-image">${media}</div>
      <div class="hero-copy">
        <p class="eyebrow">${esc(HOME.eyebrow || '你好')}</p>
        <h1>${esc(HOME.heroTitle || CONFIG.description)}</h1>
        ${HOME.heroText ? `<p class="hero-lede">${esc(HOME.heroText)}</p>` : ''}
        <div class="hero-links">
          <a href="${esc(CONFIG.github)}" target="_blank" rel="noreferrer">GitHub ↗</a>
          <a href="/blog/">文章 →</a>
        </div>
      </div>
    </div></section>`;
}

function researchHTML() {
  const directions = Array.isArray(HOME.directions) ? HOME.directions : [];
  if (!directions.length) return '';
  return `<section class="section research-intro"><div class="container">
      <h2>${esc(HOME.researchTitle || '我在做什么')}</h2>
      ${HOME.researchSummary ? `<p class="research-summary">${esc(HOME.researchSummary)}</p>` : ''}
      <div class="research-directions">
        ${directions
          .map(
            (d) => `<div><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></div>`
          )
          .join('')}
      </div>
    </div></section>`;
}

function homePage() {
  const latestPosts = posts.slice(0, 3);
  const latestProjects = PROJECTS.slice(0, 3);
  const projectsSection = latestProjects.length
    ? `<section class="section"><div class="container">
        <div class="section-head"><h2>项目</h2><a href="/projects/">全部项目 →</a></div>
        <div class="project-grid">${latestProjects.map(projectCard).join('')}</div>
      </div></section>`
    : '';
  const postsSection = latestPosts.length
    ? `<section class="section"><div class="container">
        <div class="section-head"><h2>最新文章</h2><a href="/blog/">全部文章 →</a></div>
        <div class="writing-preview">${latestPosts.map(writingCard).join('')}</div>
      </div></section>`
    : '';
  return layout({
    title: CONFIG.siteTitle || `${CONFIG.title} · ${CONFIG.description}`,
    current: '/',
    content: `${heroHTML()}\n${researchHTML()}\n${projectsSection}\n${postsSection}`,
  });
}

function blogPage() {
  const body = posts.length
    ? posts.map(writingCard).join('')
    : '<p class="muted">还没有文章。在 content/posts/ 下新建一个 .md 文件之后推送，就会自动出现在这里。</p>';
  const content = `<div class="writing-index"><div class="container">
      <div class="page-head"><h1>文章</h1><p>关于工程、工具与日常的记录，按时间倒序排列。</p></div>
      <div class="writing-list">${body}</div>
    </div></div>`;
  return layout({
    title: `文章 · ${CONFIG.title}`,
    current: '/blog/',
    content,
    description: `${CONFIG.title} 的全部文章`,
  });
}

function postPage(p) {
  const content = `<article class="writing-article"><div class="container">
      <div class="writing-head">
        <a class="back-link" href="/blog/">← 所有文章</a>
        <h1>${esc(p.title)}</h1>
        <div class="writing-meta">
          <time datetime="${esc(p.date)}">${formatDate(p.date)}</time>
          <span>${p.minutes} 分钟阅读</span>
        </div>
        ${p.tags.length ? `<p class="writing-tags">${p.tags.map(esc).join(' · ')}</p>` : ''}
        ${p.deck ? `<p class="writing-deck">${esc(p.deck)}</p>` : ''}
      </div>
      <div class="writing-content">${p.html}</div>
      <p class="writing-back"><a href="/blog/">← 返回文章列表</a></p>
    </div></article>`;
  return layout({
    title: `${p.title} · ${CONFIG.title}`,
    current: '/blog/',
    content,
    description: p.summary,
  });
}

function projectsPage() {
  const grid = PROJECTS.length
    ? PROJECTS.map(projectCard).join('')
    : '<p class="muted">还没有项目。在 content/projects.json 里添加即可。</p>';
  const content = `<div class="page-section"><div class="container">
      <div class="page-head"><h1>项目</h1><p>在做和做过的事。卡片会按这里的顺序展示，改 content/projects.json 即可维护。</p></div>
      <div class="project-grid all-projects">${grid}</div>
    </div></div>`;
  return layout({
    title: `项目 · ${CONFIG.title}`,
    current: '/projects/',
    content,
  });
}

function aboutPage() {
  const mdPath = path.join(ROOT, 'content/about.md');
  const html = fs.existsSync(mdPath)
    ? marked.parse(fs.readFileSync(mdPath, 'utf8'))
    : '<p class="muted">在 content/about.md 里写自我介绍。</p>';
  const content = `<div class="page-section"><div class="container about-wrap">
      <div class="page-head"><h1>关于</h1></div>
      <div class="writing-content">${html}</div>
      <div class="about-contact">
        <span>GitHub：<a href="${esc(CONFIG.github)}" target="_blank" rel="noreferrer">${esc(CONFIG.github.replace(/^https?:\/\//, ''))}</a></span>
        <span>邮箱：<a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></span>
        <span>站点：<a href="${esc(CONFIG.url)}">${esc(CONFIG.domain)}</a></span>
      </div>
    </div></div>`;
  return layout({
    title: `关于 · ${CONFIG.title}`,
    current: '/about/',
    content,
  });
}

function notFoundPage() {
  return layout({
    title: `页面不存在 · ${CONFIG.title}`,
    current: '',
    content: `<div class="page-head"><div class="container">
        <h1>404</h1>
        <p>这个页面不存在，或者已经被移走了。<a class="back-link" href="/">回到首页 →</a></p>
      </div></div>`,
  });
}

// ---------- 输出 ----------

function writePage(rel, html) {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

copyDir(path.join(ROOT, 'assets'), path.join(DIST, 'assets'));

if (CONFIG.domain) {
  fs.writeFileSync(path.join(DIST, 'CNAME'), CONFIG.domain + '\n');
}

writePage('index.html', homePage());
writePage('blog/index.html', blogPage());
for (const p of posts) writePage(`blog/${p.slug}/index.html`, postPage(p));
writePage('projects/index.html', projectsPage());
writePage('about/index.html', aboutPage());
writePage('404.html', notFoundPage());

console.log(`✓ 构建完成：${posts.length} 篇文章 → dist/`);
