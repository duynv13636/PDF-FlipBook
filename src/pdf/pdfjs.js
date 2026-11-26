// Dùng bản legacy để tương thích cả trình duyệt cũ hơn (bản thường cần Chrome/Safari rất mới)
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.min.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

export default pdfjsLib
