const MAX_WIDTH = 2400

/**
 * Render các trang PDF thành ảnh theo yêu cầu (lazy), có hàng đợi ưu tiên.
 * Trang đang xem được render trước, các trang còn lại render dần phía sau.
 * Dùng với useSyncExternalStore: subscribe() + get(index).
 */
export class PageStore {
  constructor(doc, width) {
    this.doc = doc
    this.width = Math.min(Math.round(width), MAX_WIDTH)
    this.cache = new Map() // index -> { url, width }
    this.listeners = new Set()
    this.queue = []
    this.busy = false
    this.destroyed = false
  }

  subscribe = (cb) => {
    this.listeners.add(cb)
    return () => this.listeners.delete(cb)
  }

  get = (index) => this.cache.get(index)?.url

  setWidth(width) {
    this.width = Math.min(Math.round(width), MAX_WIDTH)
  }

  needs(index) {
    const entry = this.cache.get(index)
    return !entry || entry.width < this.width * 0.9
  }

  /** Thêm trang vào hàng đợi. front = true để render ngay. */
  request(indices, { front = false } = {}) {
    const list = indices.filter((i) => i >= 0 && i < this.doc.numPages && this.needs(i))
    if (!list.length) return
    this.queue = this.queue.filter((i) => !list.includes(i))
    this.queue = front ? [...list, ...this.queue] : [...this.queue, ...list]
    this.process()
  }

  async process() {
    if (this.busy) return
    this.busy = true
    while (this.queue.length && !this.destroyed) {
      const index = this.queue.shift()
      if (!this.needs(index)) continue
      try {
        await this.renderPage(index)
      } catch (err) {
        if (!this.destroyed) console.error(`Render trang ${index + 1} lỗi:`, err)
      }
    }
    this.busy = false
  }

  async renderPage(index) {
    const width = this.width
    const page = await this.doc.getPage(index + 1)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: width / base.width })

    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    await page.render({ canvas, viewport }).promise
    page.cleanup()

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
    if (this.destroyed || !blob) return

    const old = this.cache.get(index)
    if (old) URL.revokeObjectURL(old.url)
    this.cache.set(index, { url: URL.createObjectURL(blob), width })
    this.listeners.forEach((l) => l())
  }

  destroy() {
    this.destroyed = true
    this.queue = []
    this.cache.forEach(({ url }) => URL.revokeObjectURL(url))
    this.cache.clear()
  }
}
