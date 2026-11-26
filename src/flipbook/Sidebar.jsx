import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { StoreContext } from './StoreContext'
import { IconChevron, IconClose } from './icons'

const noopSubscribe = () => () => {}

function Thumb({ index, active, onSelect }) {
  const { thumb } = useContext(StoreContext)
  const src = useSyncExternalStore(thumb?.subscribe ?? noopSubscribe, () => thumb?.get(index))
  const ref = useRef(null)

  // Chỉ render thumbnail khi nó cuộn vào vùng nhìn thấy
  useEffect(() => {
    const el = ref.current
    if (!el || !thumb) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) thumb.request([index])
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [thumb, index])

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])

  return (
    <button ref={ref} className={`dfv-thumb ${active ? 'active' : ''}`} onClick={() => onSelect(index)}>
      <div className="dfv-thumb-img">{src ? <img src={src} alt="" /> : <span className="dfv-spinner small" />}</div>
      <span>{index + 1}</span>
    </button>
  )
}

function OutlineItem({ item, onSelect }) {
  const [open, setOpen] = useState(false)
  const hasChildren = item.items?.length > 0
  return (
    <li>
      <div className="dfv-outline-row">
        {hasChildren ? (
          <button className={`dfv-outline-toggle ${open ? 'open' : ''}`} onClick={() => setOpen(!open)}>
            <IconChevron width={14} height={14} />
          </button>
        ) : <span className="dfv-outline-toggle" />}
        <button className="dfv-outline-title" onClick={() => onSelect(item.dest)}>{item.title}</button>
      </div>
      {hasChildren && open && (
        <ul>{item.items.map((c, i) => <OutlineItem key={i} item={c} onSelect={onSelect} />)}</ul>
      )}
    </li>
  )
}

function Outline({ doc, onGoTo }) {
  const [outline, setOutline] = useState(undefined)

  useEffect(() => {
    let alive = true
    doc.getOutline().then((o) => alive && setOutline(o || []))
    return () => { alive = false }
  }, [doc])

  // Chuyển "destination" của PDF thành số trang
  const select = async (dest) => {
    try {
      const explicit = typeof dest === 'string' ? await doc.getDestination(dest) : dest
      if (!explicit) return
      const ref = explicit[0]
      const index = typeof ref === 'number' ? ref : await doc.getPageIndex(ref)
      onGoTo(index)
    } catch (err) {
      console.error('Không mở được mục lục:', err)
    }
  }

  if (outline === undefined) return <div className="dfv-sidebar-empty"><span className="dfv-spinner small" /></div>
  if (!outline.length) return <div className="dfv-sidebar-empty">File PDF này không có mục lục.</div>
  return <ul className="dfv-outline">{outline.map((item, i) => <OutlineItem key={i} item={item} onSelect={select} />)}</ul>
}

export default function Sidebar({ mode, doc, visiblePages, onGoTo, onClose }) {
  return (
    <aside className="dfv-sidebar">
      <div className="dfv-sidebar-head">
        <span>{mode === 'thumbs' ? 'Danh sách trang' : 'Mục lục'}</span>
        <button className="dfv-btn" onClick={onClose} title="Đóng"><IconClose width={16} height={16} /></button>
      </div>
      <div className="dfv-sidebar-body">
        {mode === 'thumbs' ? (
          <div className="dfv-thumbs">
            {Array.from({ length: doc.numPages }, (_, i) => (
              <Thumb key={i} index={i} active={visiblePages.includes(i)} onSelect={onGoTo} />
            ))}
          </div>
        ) : (
          <Outline doc={doc} onGoTo={onGoTo} />
        )}
      </div>
    </aside>
  )
}
