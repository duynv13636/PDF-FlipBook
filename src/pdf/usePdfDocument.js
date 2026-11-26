import { useEffect, useState } from 'react'
import pdfjsLib from './pdfjs'

/**
 * Mở file PDF (URL hoặc ArrayBuffer), trả về document của pdf.js
 * cùng tỉ lệ cao/rộng của trang đầu tiên.
 */
export function usePdfDocument(source) {
  const [state, setState] = useState({ doc: null, ratio: 1.414, progress: 0, error: null })

  useEffect(() => {
    if (!source) return
    let cancelled = false
    setState({ doc: null, ratio: 1.414, progress: 0, error: null })

    const params = typeof source === 'string' ? { url: source } : { data: source.slice(0) }
    const task = pdfjsLib.getDocument(params)
    task.onProgress = ({ loaded, total }) => {
      if (!cancelled && total) setState((s) => ({ ...s, progress: loaded / total }))
    }

    task.promise
      .then(async (doc) => {
        const first = await doc.getPage(1)
        const vp = first.getViewport({ scale: 1 })
        if (!cancelled) setState({ doc, ratio: vp.height / vp.width, progress: 1, error: null })
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, error: err?.message || String(err) }))
      })

    return () => {
      cancelled = true
      task.destroy()
    }
  }, [source])

  return state
}
