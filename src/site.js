const $ = (selector) => document.querySelector(selector)
const root = document.documentElement
const theme = $('#theme')
function updateTheme() {
  theme.setAttribute('aria-pressed', root.dataset.theme === 'dark')
}
theme.hidden = false
updateTheme()
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  updateTheme()
  try {
    localStorage.setItem('feifan.theme', root.dataset.theme)
  } catch {}
}

const menus = [...document.querySelectorAll('nav details')]
function closeMenus(except) {
  for (const m of menus) if (m !== except) m.open = false
}
for (const m of menus) {
  let hovered = false
  m.onpointerenter = (e) => {
    if (e.pointerType !== 'mouse' || !matchMedia('(hover:hover)').matches) return
    closeMenus(m)
    hovered = !m.open
    m.open = true
  }
  m.onpointerleave = () => {
    if (hovered && !m.contains(document.activeElement)) m.open = false
    hovered = false
  }
  m.querySelector('summary').onclick = (e) => {
    if (hovered && m.open) {
      e.preventDefault()
      hovered = false
    }
    closeMenus(m)
  }
  m.addEventListener('toggle', () => {
    if (m.open) closeMenus(m)
  })
}
for (const type of ['click', 'focusin'])
  document.addEventListener(type, (e) => {
    if (e.target.closest('nav a') && type === 'click') closeMenus()
    else closeMenus(e.target.closest('details'))
  })
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    menus
      .find((m) => m.open)
      ?.querySelector('summary')
      .focus()
    closeMenus()
  }
})
window.addEventListener('pageshow', () => closeMenus())

const drawer = $('#drawer'),
  lightbox = $('#lightbox')
for (const dialog of [drawer, lightbox]) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a')
  if (
    !a ||
    e.defaultPrevented ||
    e.button !== 0 ||
    e.ctrlKey ||
    e.altKey ||
    e.shiftKey ||
    e.metaKey ||
    !drawer.showModal
  )
    return
  if (a.dataset.detail) {
    const template = document.getElementById('info-' + a.dataset.detail)
    if (!template) return
    e.preventDefault()
    $('#detail').replaceChildren(template.content.cloneNode(true))
    drawer.setAttribute('aria-label', $('#detail .title').textContent)
    drawer.showModal()
    drawer.scrollTop = 0
  }
  if (a.hasAttribute('data-zoom')) {
    e.preventDefault()
    const img = $('#lightbox img') || new Image()
    if (!img.isConnected) $('#lightbox figure').prepend(img)
    img.src = a.href
    img.alt = a.querySelector('img').alt
    $('#lightbox figcaption').textContent = img.alt
    lightbox.showModal()
  }
})

const filters = $('.filters')
if (filters) {
  filters.hidden = false
  function filterPosts() {
    const buttons = [...filters.querySelectorAll('button')]
    const selected =
      buttons.find((b) => b.dataset.filter === new URL(location.href).searchParams.get('category')) ||
      buttons[0]
    buttons.forEach((b) => b.setAttribute('aria-pressed', b === selected))
    document.querySelectorAll('.archive > a').forEach((a) => {
      a.hidden = selected !== buttons[0] && a.dataset.category !== selected.dataset.filter
    })
  }
  filters.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b || b.getAttribute('aria-pressed') === 'true') return
    const url = new URL(location.href)
    if (b === filters.firstElementChild) url.searchParams.delete('category')
    else url.searchParams.set('category', b.dataset.filter)
    history.pushState(null, '', url)
    filterPosts()
  }
  window.addEventListener('popstate', filterPosts)
  filterPosts()
}
const copy = $('[data-copy]')
if (copy && navigator.clipboard) {
  copy.hidden = false
  let timer
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy)
      $('#notice').textContent = '邮箱已复制'
    } catch {
      $('#notice').textContent = '复制未成功，请长按或选中邮箱手动复制'
    }
    clearTimeout(timer)
    timer = setTimeout(() => {
      $('#notice').textContent = ''
    }, 3500)
  }
}
