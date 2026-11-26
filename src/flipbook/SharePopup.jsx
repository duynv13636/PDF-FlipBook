import { useState } from 'react'
import { IconClose, IconLink, IconMail } from './icons'

export default function SharePopup({ url, canShareFile, onClose }) {
  const [copied, setCopied] = useState(false)
  const enc = encodeURIComponent(url)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      window.prompt('Sao chép link:', url)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="dfv-modal-backdrop" onClick={onClose}>
      <div className="dfv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dfv-modal-head">
          <span>Chia sẻ</span>
          <button className="dfv-btn" onClick={onClose} title="Đóng"><IconClose width={16} height={16} /></button>
        </div>
        {!canShareFile && (
          <p className="dfv-note">File được mở từ máy tính nên link chia sẻ sẽ không kèm file PDF.</p>
        )}
        <div className="dfv-share-url">
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
          <button onClick={copy}>{copied ? 'Đã chép!' : 'Sao chép'}</button>
        </div>
        <div className="dfv-share-list">
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`} target="_blank" rel="noreferrer" className="fb">f</a>
          <a href={`https://twitter.com/intent/tweet?url=${enc}`} target="_blank" rel="noreferrer" className="x">𝕏</a>
          <a href={`mailto:?subject=${encodeURIComponent('Mời bạn xem tài liệu')}&body=${enc}`} className="mail"><IconMail /></a>
          <button onClick={copy} className="link" title="Sao chép link"><IconLink /></button>
        </div>
      </div>
    </div>
  )
}
