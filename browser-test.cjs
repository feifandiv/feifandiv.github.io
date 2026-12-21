const { chromium } = require('playwright')
const { readdirSync, mkdirSync } = require('fs')
mkdirSync('qa', { recursive: true })
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const base = 'http://127.0.0.1:5173/'
const content = (file) => JSON.parse(require('fs').readFileSync('content/' + file + '.json', 'utf8'))
const articles = content('posts')
const files = readdirSync('docs').filter((f) => f.endsWith('.html'))
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  try {
    for (const [width, height, touch] of [
      [1440, 920, false],
      [390, 844, true],
      [320, 680, true],
      [768, 980, true],
      [900, 650, false],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
      page.on('requestfailed', (r) => errors.push([r.url(), r.failure()]))
      page.on('console', (c) => console.log(c.text()))
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url())
      })
      page.setDefaultTimeout(3200)
      for (const f of files) {
        await page.goto(base + f)
        const fail = await page.evaluate(async () => {
          await document.fonts.ready
          const imgs = Array.from(document.querySelectorAll('img[src]'))
          await Promise.all(
            imgs.map((img) => {
              img.loading = 'eager'
              return img.decode()
            }),
          )
          return [
            document.documentElement.scrollWidth - innerWidth,
            ...imgs.filter((img) => !img.naturalWidth),
          ]
        })
        assert.deepEqual(fail, [0], f + ' ' + width + ' ' + fail)
      }
      console.log(width, 'all pages OK')
      if (![1440, 390].includes(width)) {
        await page.close()
        continue
      }
      const hit = async (q) => (touch ? page.tap(q) : page.click(q))
      await page.goto(base)
      await hit('summary')
      await page.locator('details[open] a[href="acut.html"]').waitFor()
      await hit('details[open] a[href="acut.html"]')
      await page.waitForURL('**/acut.html')
      await hit('#theme')
      await page.goto(base + 'products.html')
      assert.equal(await page.getAttribute('html', 'data-theme'), 'dark')
      const cards = await page.locator('a[data-detail]').evaluateAll((a) => a.map((n) => n.dataset.detail))
      assert.equal(cards.length, content('plugins').length + content('software').length)
      for (const id of cards) {
        const selector = 'a[data-detail="' + id + '"]'
        await hit(selector)
        await page.waitForSelector('#drawer[open]')
        assert.equal(await page.getAttribute('.openpage', 'href'), id + '.html')
        assert(await page.evaluate(() => document.querySelector('#drawer').scrollWidth <= innerWidth))
        if (['nexus', 'acut'].includes(id)) {
          await page.waitForTimeout(270)
          await page.screenshot({ path: 'qa/dialog' + width + id + '.png' })
          await hit('#drawer [data-zoom]')
          await page.locator('#lightbox img').evaluate((img) => img.decode())
          await hit('#lightbox .close')
          assert(await page.isVisible('#drawer'))
        }
        if (touch) await hit('#drawer .close')
        else await page.keyboard.press('Escape')
        assert(!(await page.isVisible('#drawer')))
      }
      await page.goto(base + 'blog.html')
      await hit('[data-filter="AI"]')
      assert.equal(await page.locator('.archive a:visible').count(), 1)
      assert.equal(await page.getAttribute('.archive a:visible', 'href'), 'editing-with-ai.html')
      await page.reload()
      assert.equal(await page.locator('.archive a:visible').count(), 1)
      await hit('[data-filter="全部"]')
      assert.equal(await page.locator('.archive a:visible').count(), articles.length)
      await page.goBack()
      assert.equal(await page.locator('.archive a:visible').count(), 1)
      await page.goForward()
      assert.equal(await page.locator('.archive a:visible').count(), articles.length)
      await hit('#theme')
      await page.goto(base + 'products.html#plugins')
      await page.waitForTimeout(100)
      assert(
        await page
          .locator('#plugins')
          .evaluate(
            (el) =>
              el.getBoundingClientRect().top >=
              document.querySelector('.mast').getBoundingClientRect().bottom - 1,
          ),
      )
      await page.evaluate(() => scrollTo(0, 0))
      await page.screenshot({ path: 'qa/products' + width + '.png', fullPage: true })
      await page.goto(pathToFileURL(process.cwd() + '/docs/blog.html').href)
      await hit('[data-filter="方法"]')
      assert.equal(await page.locator('.archive a:visible').count(), 1)
      await page.waitForLoadState('networkidle')
      await page.goto(pathToFileURL(process.cwd() + '/docs/index.html').href)
      await page.focus('a[data-detail="nexus"]')
      await page.keyboard.press('Enter')
      assert(await page.isVisible('#drawer'))
      await page.keyboard.press('Escape')
      assert(await page.locator('a[data-detail="nexus"]').evaluate((el) => el === document.activeElement))
      await page.focus('nav details summary')
      await page.keyboard.press('Enter')
      assert(await page.isVisible('nav details .menu'))
      await page.keyboard.press('Escape')
      assert(!(await page.isVisible('nav details .menu')))
      await hit('a[data-detail="acut"]')
      await hit('#drawer .openpage')
      await page.waitForURL('**/acut.html')
      await page.waitForLoadState('networkidle')
      await page.goBack()
      await page.waitForURL('**/index.html')
      await page.waitForLoadState('networkidle')
      for (const link of ['about', 'business']) {
        await page.goto(base + link + '.html')
        assert.equal(await page.locator('.contact a[href^="https://github.com/"]').count(), 1)
        assert.equal(await page.locator('a[href^="mailto:"]').count(), content('site').email ? 1 : 0)
      }
      await page.close()
      console.log(width, 'interactive OK')
    }
    const plain = await browser.newPage({ javaScriptEnabled: false })
    await plain.goto(base)
    await plain.click('a.work')
    await plain.waitForURL('**/nexus.html')
    await plain.click('summary')
    await plain.click('details a[href="products.html"]')
    await plain.waitForURL('**/products.html')
    await plain.click('.plug h3 a')
    await plain.waitForURL('**/dsh-unread-badge.html')
    assert.deepEqual(errors, [])
    console.log('JS disabled fallback and console OK')
  } finally {
    await browser.close()
  }
})()
