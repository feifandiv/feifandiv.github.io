import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = (file) => readFileSync(file, 'utf8')
const data = (file) => JSON.parse(read('content/' + file + '.json'))
const site = data('site'),
  software = data('software'),
  plugins = data('plugins'),
  posts = data('posts')
const github = 'https://github.com/' + site.github
const icon = read('src/github.svg')
const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const external = (href, label, cls = '') =>
  `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
const relative = (id) => id + '.html'
const url = (id) => new URL(id === 'index' ? '' : relative(id), site.url).href
const all = [
  ...software,
  ...plugins.map((p) => ({ ...p, id: p.en, name: p.cn, repo: github + '/' + p.en })),
]
const find = (id) => all.find((item) => item.id === id)
const postLink = (p) => relative(p.id)
const sections = new Set()
const assets = ['life-mark.svg', 'nexus-icon.png', 'share.png']
for (const s of software) for (const [shot] of s.shots) assets.push('shot-' + s.id + '-' + shot + '.jpg')
for (const item of [...all, ...posts]) if (!/^[a-z0-9-]+$/.test(item.id)) throw Error('Invalid id')
for (const s of software)
  for (const link of [s.source, s.download])
    if (link && new URL(link).protocol !== 'https:') throw Error('Invalid link')
if (site.email && !/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(site.email)) throw Error('Invalid email')
// Only clear a generated directory. Refuse to replace unrelated files.
const out = 'docs/'
if (existsSync(out) && !existsSync(out + '.nojekyll')) throw Error('Unexpected docs directory')
rmSync(out, { recursive: true, force: true })
mkdirSync(out + 'assets', { recursive: true })
writeFileSync(out + '.nojekyll', '')
const write = (file, text) => writeFileSync(out + file, text)
for (const name of assets) copyFileSync('src/assets/' + name, out + 'assets/' + name)
function bundle(file) {
  const src = read('src/' + file)
  const path =
    'assets/' + file.replace('.', '.' + createHash('sha256').update(src).digest('hex').slice(0, 10) + '.')
  write(path, src)
  return path
}
const css = bundle('site.css'),
  script = bundle('site.js')
const pageHead = (label, heading, description = '') =>
  `<header class="pagehead"><p class="eyebrow">${label}</p><h1>${heading}</h1>${description ? `<p class="lead">${description}</p>` : ''}</header>`
const blockHead = (n, title, href = '', text = '') =>
  `<div class="blockhead"><span class="idx">0${n}</span><h2>${title}</h2>${href ? `<a href="${href}">${text} →</a>` : ''}</div>`
function nav(active) {
  const on = (key) => (active === key ? ' class="on"' : '')
  const drop = (key, title, items) =>
    `<details${on(key)}><summary>${title}</summary><div class="menu"><div>${items.map(([href, name, hint]) => `<a href="${href}">${name}${hint ? `<small>${hint}</small>` : ''}</a>`).join('')}</div></div></details>`
  return `<header class="mast">
 <a class="brand" href="index.html"><img width="30" height="30" src="assets/life-mark.svg" alt="">${site.name}</a>
 <nav aria-label="主导航">
 <a${on('index')} href="index.html">首页</a>
 ${drop('products', '产品中心', [...software.map((s) => [relative(s.id), s.name, s.tagline]), ['products.html#plugins', 'DeepSeek Harness 插件', plugins.length + ' 个扩展插件'], ['products.html', '全部产品 →']])}
 ${drop('about', '关于非凡', [
   ['about.html', '我的介绍', '非凡的使用说明书'],
   ['blog.html', '非凡博客', '关于 AI 创业的一些思考'],
 ])}
 <a${on('business')} href="business.html">业务合作</a>
 </nav>
 <button hidden id="theme" type="button" aria-label="切换深浅色" title="切换深浅色"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5" fill="none"/><path fill="currentColor" d="M10 2a8 8 0 0 0 0 16z"/></svg></button>
 </header>`
}
function page(id, title, description, body, active = id, type = 'website') {
  if (sections.has(id)) throw Error('Duplicate ' + id)
  sections.add(id)
  const heading = esc(title + ' · ' + site.name)
  const base =
    id === '404'
      ? `<base href="${new URL(site.url).pathname}"><meta name="robots" content="noindex"><script>if(location.protocol==="file:")document.querySelector("base").remove()</script>`
      : `<link rel="canonical" href="${url(id)}">`
  write(
    relative(id),
    `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${base}
<title>${heading}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:image" content="${new URL('assets/share.png', site.url).href}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="FEIFAN LIFE · AI 时代，让自己更值钱。">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${heading}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url(id)}">
<link rel="icon" href="assets/life-mark.svg" type="image/svg+xml">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('feifan.theme')||''}catch{}</script>
<link rel="stylesheet" href="${css}">
<script defer src="${script}"></script>
</head>
<body>
<a class="skip" href="#content">跳至正文</a>
<div class="stage">
${nav(active)}
<main id="content">${body}</main>
<footer><span>© 2026 ${site.name}</span><a href="about.html">关于非凡</a><a href="blog.html">博客</a>${external(github, 'GitHub')}</footer>
</div>
<dialog id="drawer" aria-label="产品详情"><div class="panel"><button class="close" aria-label="关闭详情">×</button><div id="detail"></div></div></dialog>
<dialog id="lightbox" aria-label="查看大图"><button class="close" aria-label="关闭大图">×</button><figure><figcaption></figcaption></figure></dialog>
<div id="notice" role="status"></div>
</body>
</html>\n`,
  )
}
function contact() {
  return `<aside class="contact"><h2>联系我</h2>
 ${site.email ? `<a href="mailto:${site.email}">${site.email}<span>写邮件 ↗</span></a><button hidden data-copy="${site.email}">复制邮箱</button>` : ''}
 ${external(github, 'GitHub · ' + site.github)}</aside>`
}
function work(s) {
  return `<a class="work" data-detail="${s.id}" href="${relative(s.id)}">
 <div class="top">${s.id === 'nexus' ? '<img src="assets/nexus-icon.png" width="48" height="48" alt="">' : '<span class="mono" aria-hidden="true">A</span>'}
 <div><h3>${s.name}</h3><p>${s.tagline}</p></div></div>
 <p class="desc"><strong>${s.hook}</strong>${s.summary}</p>
 <div class="chips">${s.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>
 <div class="foot">${s.download ? '已发布' : '开发中'}<span>查看详情 →</span></div></a>`
}
const works = `<div class="works">${software.map(work).join('')}</div>`
function plugin(p) {
  return `<article class="plug"><h3><a data-detail="${p.id}" href="${relative(p.id)}">${p.cn}</a><small>${p.en}</small></h3>
 <p>${p.brief}</p><a class="git" href="${p.repo}" title="在 GitHub 上查看 ${p.en}" aria-label="在 GitHub 上查看 ${p.en}" target="_blank" rel="noopener noreferrer">${icon}</a></article>`
}
const list = (items) => `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`
const updates = (s) =>
  `<h2>更新记录</h2><dl>${s.updates.map(([version, text]) => `<div><dt>${version}</dt><dd>${text}</dd></div>`).join('')}</dl>`
function gallery(s) {
  if (!s.shots.length) return ''
  return `<h2>软件界面</h2><div class="shots">${s.shots
    .map(([key, title]) => {
      const path = 'assets/shot-' + s.id + '-' + key + '.jpg'
      return `<a href="${path}" data-zoom><img loading="lazy" src="${path}" alt="${s.name} · ${title}"><span>${title} ↗</span></a>`
    })
    .join('')}</div>`
}
function details(item, full = false) {
  const s = item,
    title = full ? 'h1' : 'h2'
  const related = posts.find((p) => p.id === s.post || p.related === s.id)
  const label = s.repo
    ? 'DEEPSEEK HARNESS · 插件'
    : '软件 · macOS · ' + (s.download ? '正式版' : '本机开发版') + ' ' + s.updates[0][0]
  const section = s.repo
    ? `
 <p class="slug">${s.en}</p><p class="lead">${s.desc}</p>
 <div class="actions">${external(s.repo, 'GitHub 项目与源码', 'btn primary')}${external(s.repo + '/issues', '反馈问题', 'btn')}</div>
 <h2>主要功能</h2>${list(s.points)}`
    : `
 <p class="lead">${s.description}</p>
 <div class="actions">${s.download ? external(s.download, '下载 Mac 版', 'btn primary') : '<span class="status">尚未开放下载</span>'}
 ${s.source ? external(s.source, 'GitHub 源码', 'btn') : ''}${site.email ? `<a class="btn" href="mailto:${site.email}?subject=${encodeURIComponent(s.name + ' 试用咨询')}">咨询试用 ↗</a>` : ''}</div>
 <h2>它能做什么</h2>
 ${list(s.features.map(([name, text]) => `<strong>${name}</strong>　${text}`))}
 ${gallery(s)}
 ${updates(s)}
 <h2>使用说明</h2><p>${s.requirements}</p><p>${s.privacy}</p>`
  return `<article class="product"><p class="eyebrow">${label}</p><${title} class="title">${s.name}</${title}>
 ${section}
 ${related ? `<a class="related" href="${postLink(related)}">相关阅读 · ${related.title} →</a>` : ''}
 </article>`
}
function templates(items) {
  return items
    .map(
      (s) =>
        `<template id="info-${s.id}"><a class="openpage" href="${relative(s.id)}">打开独立页面 ↗</a>${details(s)}</template>`,
    )
    .join('')
}
function postRow(p, feature = false) {
  return `<a href="${postLink(p)}" class="${feature ? 'featured' : 'row'}" data-category="${p.category}">
 <time datetime="${p.date}">${p.date}</time><span class="category">${p.category}</span>
 ${feature ? `<h2>${p.title}</h2><p>${p.intro}</p>` : `<span class="title">${p.title}</span>`}</a>`
}
page(
  'index',
  'AI 时代，让自己更值钱',
  '非凡的个人主页。中枢 NEXUS、Acut 和 DeepSeek Harness 插件，关于 AI 创业的文章与业务合作。',
  `
<header class="hero"><h1>AI 时代，<br>让自己<em>更值钱</em>。</h1></header>
<section class="block">${blockHead(1, '产品中心', 'products.html', '全部产品')}${works}
<a class="strip" href="products.html#plugins"><span class="pmark">P</span><span>DeepSeek Harness 插件<small>共 ${plugins.length} 个扩展插件</small></span><span>→</span></a>
</section>
<section class="block">${blockHead(2, '非凡博客', 'blog.html', '全部文章')}${posts
    .slice(0, 3)
    .map((p) => postRow(p))
    .join('')}</section>
<section class="block">${blockHead(3, '业务合作', 'business.html', '了解合作')}<a class="slogan" href="business.html">做内容，做工具，也做那些让两者都更省事的流程。</a></section>
${templates(software)}`,
)
page(
  'products',
  '产品中心',
  '了解中枢 NEXUS、Acut 和非凡开发的 DeepSeek Harness 扩展插件。',
  `
${pageHead('PRODUCTS · 产品中心', '软件与<br>DeepSeek Harness <span class="keep">扩展插件</span>', '为自己的工作而做，也为同样在路上的人。')}
<section class="group">${blockHead(1, '软件')}${works}</section>
<section class="group" id="plugins">${blockHead(2, '插件', github + '?tab=repositories&amp;q=dsh-', 'GitHub')}<div class="pluglist">${all
    .filter((p) => p.repo)
    .map(plugin)
    .join('')}</div></section>
${templates(all)}`,
)
for (const s of all)
  page(
    s.id,
    s.name + (s.repo ? ' · DeepSeek Harness 插件' : ''),
    s.brief || s.summary,
    `
<div class="standalone"><a class="back" href="products.html${s.repo ? '#plugins' : ''}">← 产品中心</a>${details(s, true)}</div>`,
    'products',
  )
page(
  'about',
  '关于非凡',
  '我是非凡。做内容，也做工具。关于我的创作、软件和一人公司。',
  `
${pageHead('ABOUT · 关于非凡', '在 AI 时代，<br>把自己当一家公司来经营。')}
<div class="split"><div class="bio">${site.bio.map((p) => `<p>${p}</p>`).join('')}<div class="actions"><a href="business.html">了解业务合作 →</a><a href="blog.html">读非凡博客 →</a></div></div>${contact()}</div>`,
)
page(
  'business',
  '业务合作',
  '创始人 IP 孵化陪跑、企业知识库搭建、个人 IP 陪跑与 OPC 个人创业指南。',
  `
${pageHead('BUSINESS · 业务合作', '让专业，成为<br>一门可持续的生意。', '面向创始人、一人公司与成长型团队，提供个人 IP、企业知识库与 AI 工作流服务。')}
<div class="services">${site.services.map(([name, desc], i) => `<section><span class="idx">0${i + 1}</span><h2>${name}</h2><p>${desc}</p></section>`).join('')}</div>
<div class="split"><section class="flow"><h2>合作流程</h2><p>需求沟通 → 方案与报价 → 项目启动 → 陪跑交付</p>
<p>第一次联系时，可以先说说你在做什么、卡在哪一步，以及希望什么时候看到什么结果。</p></section>${contact()}</div>`,
)
page(
  'blog',
  '非凡博客',
  '关于 AI 创业、软件设计和一人公司工作方法的文章。',
  `
${pageHead('BLOG · 非凡博客', '非凡博客', '关于 AI 创业的一些思考。')}
<div class="filters" hidden role="group" aria-label="筛选文章">${['全部', ...new Set(posts.map((p) => p.category))].map((f, i) => `<button aria-pressed="${i === 0}" data-filter="${f}">${f}</button>`).join('')}</div>
<div class="archive">${posts.map((p, i) => postRow(p, i === 0)).join('')}</div>`,
  'about',
)
posts.forEach((p, i) => {
  const next = posts[i + 1]
  const count = Math.ceil((p.intro + p.body.map((row) => row[1]).join('')).length / 350)
  const product = find(p.related)
  page(
    p.id,
    p.title,
    p.intro,
    `<article class="article"><a class="back" href="blog.html">← 非凡博客</a>
 <p class="meta">${p.category} · ${count} 分钟 · <time datetime="${p.date}">${p.date}</time></p>
 <h1>${p.title}</h1><p class="lead">${esc(p.intro)}</p>
 ${p.body
   .map(([tag, text]) => {
     const t = tag === 'quote' ? 'blockquote' : tag
     return `<${t}>${esc(text)}</${t}>`
   })
   .join('\n')}
 ${product ? `<a class="related" href="${relative(p.related)}">了解产品 · ${product.name} →</a>` : ''}
 <div class="end"><a href="blog.html">全部文章</a>${next ? `<a href="${postLink(next)}">${next.title} →</a>` : ''}</div></article>`,
    'about',
    'article',
  )
})
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...sections].map((id) => '<url><loc>' + url(id) + '</loc></url>').join('\n')}\n</urlset>\n`,
)
write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + site.url + 'sitemap.xml\n')

page(
  '404',
  '页面未找到',
  '返回非凡主页或浏览产品中心。',
  pageHead('404', '找不到这个页面。') +
    '<div class="actions"><a class="btn primary" href="index.html">回到首页</a><a class="btn" href="products.html">产品中心</a></div>',
)
console.log('Built', sections.size, 'pages')
