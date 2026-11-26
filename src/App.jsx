import { useState } from 'react'
import FlipBookViewer from './flipbook/FlipBookViewer'
import { usePdfDocument } from './pdf/usePdfDocument'
import './App.css'

// Mở sẵn file qua URL: /?file=/sample.pdf&page=3
const params = new URLSearchParams(window.location.search)
const initialFile = params.get('file')
const initialPage = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1)

export default function App() {
  const [source, setSource] = useState(initialFile)
  const [fileName, setFileName] = useState(initialFile ? initialFile.split('/').pop() : '')
  const [dragging, setDragging] = useState(false)
  const { doc, ratio, progress, error } = usePdfDocument(source)

  const openFile = async (file) => {
    if (!file) return
    if (file.type !== 'application/pdf') {
      alert('Vui lòng chọn file PDF')
      return
    }
    setFileName(file.name)
    setSource(await file.arrayBuffer())
  }

  const openSample = () => {
    setFileName('sample.pdf')
    setSource('/sample.pdf')
  }

  return (
    <div
      className={`app ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); openFile(e.dataTransfer.files?.[0]) }}
    >
      <header>
        <h1>PDF FlipBook</h1>
        {fileName && <span className="file-name">{fileName}</span>}
        <label className="upload-btn">
          Chọn file PDF
          <input type="file" accept="application/pdf" hidden onChange={(e) => openFile(e.target.files?.[0])} />
        </label>
      </header>

      <main>
        {!source && (
          <div className="center-box">
            <p>Kéo thả file PDF vào đây hoặc bấm <b>Chọn file PDF</b></p>
            <button className="link-btn" onClick={openSample}>Hoặc xem file mẫu</button>
          </div>
        )}

        {source && !doc && !error && (
          <div className="center-box">
            <p>Đang mở tài liệu... {Math.round(progress * 100)}%</p>
            <div className="progress"><div style={{ width: `${Math.max(progress, 0.05) * 100}%` }} /></div>
          </div>
        )}

        {error && <div className="center-box error">Không đọc được PDF: {error}</div>}

        {doc && (
          <FlipBookViewer
            key={fileName + doc.fingerprints?.[0]}
            doc={doc}
            ratio={ratio}
            source={source}
            fileName={fileName}
            initialPage={source === initialFile ? initialPage : 0}
          />
        )}
      </main>
    </div>
  )
}
