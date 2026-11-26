import {
  forwardRef, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react'
import HTMLFlipBook from 'react-pageflip'
import { PageStore } from '../pdf/PageStore'
import { StoreContext } from './StoreContext'
import Sidebar from './Sidebar'
import SharePopup from './SharePopup'
import { playFlipSound } from './flipSound'
import {
  IconDouble, IconDownload, IconExitFullscreen, IconFirst, IconFullscreen, IconLast, IconMore,
  IconNext, IconOutline, IconPause, IconPlay, IconPrev, IconShare, IconSingle, IconSoundOff,
  IconSoundOn, IconThumbs, IconZoomIn, IconZoomOut,
} from './icons'
import './FlipBookViewer.css'

const ZOOM_STEPS = [1, 1.5, 2, 2.5, 3]
const AUTOPLAY_MS = 3000
const ARROW_SPACE = 64 // chỗ cho nút mũi tên hai bên sách
const noopSubscribe = () => () => {}

/** Một trang sách: lấy ảnh từ PageStore, hiện spinner khi chưa render xong. */
const Page = forwardRef(function Page({ index, hard }, ref) {
  const { main } = useContext(StoreContext)
  const src = useSyncExternalStore(main?.subscribe ?? noopSubscribe, () => main?.get(index))
  return (
    <div className="dfv-page" ref={ref} data-density={hard ? 'hard' : 'soft'}>
      {src ? <img src={src} alt={`Trang ${index + 1}`} draggable={false} /> : <span className="dfv-spinner" />}
    </div>
  )
})

/** Một dòng trong menu "Thêm" (link hoặc nút). */
function MoreItem({ icon: Icon, label, onClick, disabled, href, download, onDone }) {
  const content = <><Icon width={18} height={18} /> {label}</>
  return href ? (
    <a className="dfv-menu-item" href={href} download={download} onClick={onDone}>{content}</a>
  ) : (
    <button className="dfv-menu-item" disabled={disabled} onClick={() => { onClick(); onDone() }}>{content}</button>
  )
}

/** Các trang đang hiển thị (1 hoặc 2 trang) ứng với index hiện tại. */
function getVisiblePages(current, single, total) {
  if (single || current === 0) return [current]
  const left = current % 2 === 1 ? current : current - 1
  return [left, left + 1].filter((i) => i < total)
}

export default function FlipBookViewer({ doc, ratio, source, fileName, initialPage = 0 }) {
  const total = doc.numPages
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const scrollRef = useRef(null)
  const bookRef = useRef(null)

  const [current, setCurrent] = useState(Math.min(Math.max(initialPage, 0), total - 1))
  const [avail, setAvail] = useState({ w: 800, h: 600 })
  const [pageMode, setPageMode] = useState('auto') // auto | single | double
  const [zoom, setZoom] = useState(1)
  const [sidebar, setSidebar] = useState(null) // null | thumbs | outline
  const [playing, setPlaying] = useState(false)
  const [sound, setSound] = useState(true)
  const [shareOpen, setShareOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [pageInput, setPageInput] = useState(null) // null = không đang gõ
  const [stores, setStores] = useState({ main: null, thumb: null })

  // ---------- Kích thước sách ----------
  useEffect(() => {
    const el = stageRef.current
    let timer
    const measure = () => setAvail({
      w: Math.max(200, el.clientWidth - ARROW_SPACE * 2),
      h: Math.max(200, el.clientHeight - 32),
    })
    measure()
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(measure, 120)
    })
    ro.observe(el)
    return () => { ro.disconnect(); clearTimeout(timer) }
  }, [])

  const single = pageMode === 'single' || (pageMode === 'auto' && avail.w < 700)
  const basePageW = Math.floor(Math.min(single ? avail.w : avail.w / 2, avail.h / ratio))
  const pageW = Math.floor(basePageW * zoom)
  const pageH = Math.floor(pageW * ratio)
  const bookW = single ? pageW : pageW * 2

  // ---------- Bộ render trang (ảnh lớn + thumbnail) ----------
  useEffect(() => {
    const main = new PageStore(doc, 800)
    const thumb = new PageStore(doc, 180)
    setStores({ main, thumb })
    return () => { main.destroy(); thumb.destroy() }
  }, [doc])

  useEffect(() => {
    const { main } = stores
    if (!main) return
    main.setWidth(pageW * Math.min(window.devicePixelRatio || 1, 2))
    // Ưu tiên trang đang xem và vài trang kế bên, sau đó render dần phần còn lại
    const near = []
    for (let d = -2; d <= 4; d++) near.push(current + d)
    main.request(near, { front: true })
    if (zoom === 1) main.request(Array.from({ length: total }, (_, i) => i))
  }, [stores, current, pageW, zoom, total])

  // ---------- Điều hướng ----------
  const api = () => bookRef.current?.pageFlip()
  const prev = useCallback(() => api()?.flipPrev(), [])
  const next = useCallback(() => api()?.flipNext(), [])
  const goTo = useCallback((i) => {
    const target = Math.min(Math.max(i, 0), total - 1)
    const pf = api()
    if (!pf) return
    if (Math.abs(target - pf.getCurrentPageIndex()) <= 2) pf.flip(target)
    else pf.turnToPage(target)
    setCurrent(target)
  }, [total])

  // Callback cho react-pageflip chỉ được đăng ký 1 lần -> dùng ref để luôn đọc state mới
  const soundRef = useRef(sound)
  useEffect(() => { soundRef.current = sound }, [sound])
  // ---------- Âm thanh lật trang ----------
  // page-flip có 2 kiểu lật:
  //  - Bấm nút / click trang: state chuyển sang 'flipping'
  //  - Kéo bằng chuột / tay: state là 'user_fold', buông ra thì chạy nốt animation rồi về 'read'
  //    (không qua 'flipping') -> phát tiếng lúc buông chuột/tay.
  const flipStateRef = useRef('read')
  const soundPlayedRef = useRef(false) // tránh phát 2 lần cho cùng một lần lật
  const playSoundOnce = useCallback(() => {
    if (soundPlayedRef.current) return
    soundPlayedRef.current = true
    if (soundRef.current) playFlipSound()
  }, [])

  const onFlip = useCallback((e) => {
    setCurrent(e.data)
    playSoundOnce() // dự phòng cho trường hợp lật mà không bắt được 2 kiểu trên
  }, [playSoundOnce])

  const onChangeState = useCallback((e) => {
    flipStateRef.current = e.data
    if (e.data === 'flipping') playSoundOnce()
    else if (e.data === 'read') soundPlayedRef.current = false
  }, [playSoundOnce])

  useEffect(() => {
    // pointerup chạy trước mouseup/touchend mà page-flip dùng, nên state vẫn còn là 'user_fold'
    const onRelease = () => {
      if (flipStateRef.current !== 'user_fold') return
      // Trang chỉ lật qua khi đã kéo vượt gáy sách (x <= 0), nếu không trang sẽ bật về chỗ cũ
      const pos = api()?.getFlipController()?.getCalculation()?.getPosition()
      if (pos && pos.x <= 0) playSoundOnce()
    }
    window.addEventListener('pointerup', onRelease)
    window.addEventListener('touchend', onRelease)
    return () => {
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('touchend', onRelease)
    }
  }, [playSoundOnce])

  // Phím tắt
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'Home') goTo(0)
      else if (e.key === 'End') goTo(total - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, goTo, total])

  // Tự động lật trang
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const pf = api()
      if (!pf) return
      const visible = getVisiblePages(pf.getCurrentPageIndex(), single, total)
      if (visible[visible.length - 1] >= total - 1) setPlaying(false)
      else pf.flipNext()
    }, AUTOPLAY_MS)
    return () => clearInterval(id)
  }, [playing, single, total])

  // ---------- Toàn màn hình ----------
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else rootRef.current?.requestFullscreen?.()
  }

  // ---------- Zoom + kéo để di chuyển khi phóng to ----------
  const zoomIdx = ZOOM_STEPS.indexOf(zoom)
  const zoomIn = () => setZoom(ZOOM_STEPS[Math.min(zoomIdx + 1, ZOOM_STEPS.length - 1)])
  const zoomOut = () => setZoom(ZOOM_STEPS[Math.max(zoomIdx - 1, 0)])
  const drag = useRef(null)
  const onPointerDown = (e) => {
    if (zoom === 1) return
    const el = scrollRef.current
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop }
    el.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    const el = scrollRef.current
    el.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
    el.scrollTop = drag.current.top - (e.clientY - drag.current.y)
  }
  const onPointerUp = () => { drag.current = null }

  // Giữ tâm khi zoom
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2
  }, [zoom])

  // ---------- Tải về + chia sẻ ----------
  const downloadUrl = useMemo(() => {
    if (typeof source === 'string') return source
    return URL.createObjectURL(new Blob([source], { type: 'application/pdf' }))
  }, [source])
  useEffect(() => () => {
    if (typeof source !== 'string') URL.revokeObjectURL(downloadUrl)
  }, [downloadUrl, source])

  const shareUrl = useMemo(() => {
    const u = new URL(window.location.href)
    u.search = ''
    if (typeof source === 'string') u.searchParams.set('file', source)
    u.searchParams.set('page', current + 1)
    return u.toString()
  }, [source, current])

  // ---------- Danh sách trang (memo để react-pageflip không reload trang) ----------
  const pageElements = useMemo(
    () => Array.from({ length: total }, (_, i) => (
      <Page key={i} index={i} hard={i === 0 || i === total - 1} />
    )),
    [total],
  )

  const visible = getVisiblePages(current, single, total)
  const pageLabel = visible.map((i) => i + 1).join('-')
  const atStart = current === 0
  const atEnd = visible[visible.length - 1] >= total - 1
  // react-pageflip chỉ đọc cấu hình lúc khởi tạo -> đổi key để tạo lại khi kích thước/chế độ đổi
  const bookKey = `${pageW}x${pageH}-${single ? 's' : 'd'}-${zoom > 1 ? 'z' : 'n'}`

  const submitPage = () => {
    const n = parseInt(pageInput, 10)
    if (!Number.isNaN(n)) goTo(n - 1)
    setPageInput(null)
  }

  const closeMenu = () => setMoreOpen(false)

  return (
    <StoreContext.Provider value={stores}>
      <div className="dfv" ref={rootRef}>
        <div className="dfv-body">
          {sidebar && (
            <Sidebar
              mode={sidebar}
              doc={doc}
              visiblePages={visible}
              onGoTo={(i) => {
                goTo(i)
                if (window.innerWidth <= 640) setSidebar(null) // màn nhỏ: chọn xong thì đóng
              }}
              onClose={() => setSidebar(null)}
            />
          )}

          <div className="dfv-stage" ref={stageRef}>
            <div
              ref={scrollRef}
              className={`dfv-scroll ${zoom > 1 ? 'zoomed' : ''}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <div className="dfv-book-wrap" style={{ width: bookW, height: pageH }}>
                {stores.main && (
                  <HTMLFlipBook
                    key={bookKey}
                    ref={bookRef}
                    className="dfv-book"
                    width={pageW}
                    height={pageH}
                    size="fixed"
                    autoSize
                    usePortrait
                    showCover
                    startPage={current}
                    drawShadow
                    maxShadowOpacity={0.6}
                    flippingTime={800}
                    showPageCorners={zoom === 1}
                    useMouseEvents={zoom === 1}
                    mobileScrollSupport
                    onFlip={onFlip}
                    onChangeState={onChangeState}
                  >
                    {pageElements}
                  </HTMLFlipBook>
                )}
              </div>
            </div>

            <button className="dfv-arrow left" onClick={prev} disabled={atStart} title="Trang trước">
              <IconPrev width={28} height={28} />
            </button>
            <button className="dfv-arrow right" onClick={next} disabled={atEnd} title="Trang sau">
              <IconNext width={28} height={28} />
            </button>
          </div>
        </div>

        <div className="dfv-toolbar">
          <div className="dfv-group">
            <button className={`dfv-btn ${sidebar === 'thumbs' ? 'active' : ''}`} title="Danh sách trang"
              onClick={() => setSidebar(sidebar === 'thumbs' ? null : 'thumbs')}><IconThumbs /></button>
            <button className={`dfv-btn ${sidebar === 'outline' ? 'active' : ''}`} title="Mục lục"
              onClick={() => setSidebar(sidebar === 'outline' ? null : 'outline')}><IconOutline /></button>
          </div>

          <div className="dfv-group center">
            <button className="dfv-btn" onClick={prev} disabled={atStart} title="Trang trước"><IconPrev /></button>
            <div className="dfv-page-input">
              <input
                value={pageInput ?? pageLabel}
                onFocus={(e) => { setPageInput(String(current + 1)); requestAnimationFrame(() => e.target.select()) }}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => setPageInput(null)}
                onKeyDown={(e) => { if (e.key === 'Enter') { submitPage(); e.target.blur() } }}
                aria-label="Số trang"
              />
              <span>/ {total}</span>
            </div>
            <button className="dfv-btn" onClick={next} disabled={atEnd} title="Trang sau"><IconNext /></button>
          </div>

          <div className="dfv-group">
            <button className={`dfv-btn ${playing ? 'active' : ''}`} title={playing ? 'Dừng tự lật' : 'Tự động lật trang'}
              onClick={() => setPlaying(!playing)}>{playing ? <IconPause /> : <IconPlay />}</button>
            <button className="dfv-btn hide-sm" onClick={zoomIn} disabled={zoomIdx === ZOOM_STEPS.length - 1} title="Phóng to"><IconZoomIn /></button>
            <button className="dfv-btn hide-sm" onClick={zoomOut} disabled={zoomIdx === 0} title="Thu nhỏ"><IconZoomOut /></button>
            <button className="dfv-btn" onClick={toggleFullscreen} title="Toàn màn hình">
              {fullscreen ? <IconExitFullscreen /> : <IconFullscreen />}
            </button>
            <button className="dfv-btn hide-sm" onClick={() => setShareOpen(true)} title="Chia sẻ"><IconShare /></button>
            <div className="dfv-more">
              <button className={`dfv-btn ${moreOpen ? 'active' : ''}`} onClick={() => setMoreOpen(!moreOpen)} title="Thêm"><IconMore /></button>
              {moreOpen && (
                <>
                  <div className="dfv-menu-backdrop" onClick={() => setMoreOpen(false)} />
                  <div className="dfv-menu">
                    <MoreItem onDone={closeMenu} icon={IconDownload} label="Tải file PDF" href={downloadUrl} download={fileName || 'document.pdf'} />
                    <MoreItem onDone={closeMenu} icon={IconFirst} label="Trang đầu" onClick={() => goTo(0)} disabled={atStart} />
                    <MoreItem onDone={closeMenu} icon={IconLast} label="Trang cuối" onClick={() => goTo(total - 1)} disabled={atEnd} />
                    {single
                      ? <MoreItem onDone={closeMenu} icon={IconDouble} label="Chế độ 2 trang" onClick={() => setPageMode('double')} />
                      : <MoreItem onDone={closeMenu} icon={IconSingle} label="Chế độ 1 trang" onClick={() => setPageMode('single')} />}
                    <MoreItem onDone={closeMenu} icon={sound ? IconSoundOff : IconSoundOn} label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'} onClick={() => setSound(!sound)} />
                    <div className="show-sm">
                      <MoreItem onDone={closeMenu} icon={IconZoomIn} label="Phóng to" onClick={zoomIn} disabled={zoomIdx === ZOOM_STEPS.length - 1} />
                      <MoreItem onDone={closeMenu} icon={IconZoomOut} label="Thu nhỏ" onClick={zoomOut} disabled={zoomIdx === 0} />
                      <MoreItem onDone={closeMenu} icon={IconShare} label="Chia sẻ" onClick={() => setShareOpen(true)} />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {shareOpen && (
          <SharePopup url={shareUrl} canShareFile={typeof source === 'string'} onClose={() => setShareOpen(false)} />
        )}
      </div>
    </StoreContext.Provider>
  )
}
