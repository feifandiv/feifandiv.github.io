import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const read = (name) => readFileSync(join('docs', name), 'utf8')
const pages = readdirSync('docs').filter((name) => name.endsWith('.html'))
const sitemap = read('sitemap.xml')
const seen = new Set(['index.html'])
const titles = new Set()
const graph = new Map()
let links = 0
for (const page of pages) {
  const html = read(page)
  assert(
    !/\/Users\/|file:\/\/|localhost|127\.0\.0\.1|设计标注|占位文字|示例好评|个人网站设计 Demo|undefined|\[object Object\]/.test(
      html,
    ),
    page,
  )
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, page)
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(ids.length, new Set(ids).size, page)
  const title = html.match(/<title>([^<]+)<\/title>/)[1]
  assert(!titles.has(title), title)
  titles.add(title)
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  if (page !== '404.html') assert(canonical && sitemap.includes('<loc>' + canonical + '</loc>'), page)
  graph.set(page, new Set())
  for (const match of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    const link = match[1]
    if (page === '404.html' && link === '/') continue
    assert(link && link !== '#' && !link.startsWith('/'), page + ' ' + link)
    if (link.startsWith('https://') || link.startsWith('mailto:')) continue
    links++
    const [file, fragment] = link.split('#')
    const target = file || page
    assert(statSync(join('docs', target)).isFile(), target)
    if (fragment) assert(read(target).includes('id="' + fragment + '"'), page + ' ' + link)
    if (target.endsWith('.html')) graph.get(page).add(target)
  }
  for (const [, key] of html.matchAll(/data-detail="([^"]+)"/g)) assert(ids.includes('info-' + key))
}
for (const file of seen) for (const child of graph.get(file)) seen.add(child)
assert.deepEqual([...seen].sort(), pages.filter((file) => file !== '404.html').sort())
console.log('Verified', titles.size, 'unique pages and', links, 'internal references')

const content = (name) => JSON.parse(readFileSync('content/' + name + '.json', 'utf8'))
const site = content('site')
for (const file of pages) {
  const html = read(file)
  const footer = html.match(/<footer>(.*?)<\/footer>/s)[1]
  for (const dest of ['products', 'business', 'about', 'blog'])
    assert(footer.includes('href="' + dest + '.html"'))
  assert(!html.includes('dsh-queue-status') && !html.includes('队列状态'))
  for (const value of [site.email, site.wechat].filter(Boolean)) {
    assert.equal(html.includes('data-copy="' + value + '"'), ['about.html', 'business.html'].includes(file))
  }
}
for (const post of content('posts')) {
  const html = read(post.id + '.html')
  assert.equal(html.includes('公众号原文'), Boolean(post.wechatUrl))
  assert(html.includes('datetime="' + post.date + '"'))
}
for (const plugin of content('plugins')) {
  const page = read(plugin.en + '.html')
  const story = page.match(/<div class="story">(.*?)<\/div>/s)[1]
  assert.equal((story.match(/<p>/g) || []).length, 2)
  assert(!page.includes('<ul>'))
}
for (const sheet of readdirSync('docs/assets').filter((f) => f.endsWith('.css'))) {
  for (const [, asset] of read('assets/' + sheet).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
    assert(statSync(join('docs/assets', asset)).isFile(), asset)
  }
}
console.log('Footer, contact actions, article links, plugin text and CSS assets verified')
