# PDF FlipBook (React)

Xem file PDF dưới dạng sách lật trang, giao diện và tính năng tương tự DearFlip.

Thư viện dùng:
- [react-pageflip](https://github.com/Nodlik/react-pageflip) (MIT): hiệu ứng lật trang
- [pdfjs-dist](https://github.com/mozilla/pdf.js) (Apache-2.0): render trang PDF

## Chạy

```bash
npm install
npm run dev
```

Mở http://localhost:5173, bấm **Chọn file PDF**, kéo thả file vào trang, hoặc bấm "xem file mẫu".
Mở file qua URL: `/?file=/sample.pdf&page=3`

## Tính năng
| Tính năng | Mô tả |
|---|---|
| Lật trang | Kéo góc trang, click, nút mũi tên hai bên, phím ← → Home End |
| Bìa cứng | Trang đầu và trang cuối lật kiểu bìa cứng |
| Danh sách trang | Sidebar thumbnail, click để nhảy trang |
| Mục lục | Đọc mục lục (bookmark) có sẵn trong PDF, dạng cây |
| Số trang | Hiển thị "2-3 / 12", gõ số trang + Enter để nhảy |
| Tự động lật | Nút Play, lật mỗi 3 giây |
| Zoom | 1x → 3x, kéo chuột để di chuyển khi phóng to |
| Toàn màn hình | Fullscreen |
| Chia sẻ | Copy link (kèm trang hiện tại), Facebook, X, Email |
| Menu "Thêm" | Tải PDF, trang đầu/cuối, chế độ 1 trang / 2 trang, bật/tắt âm thanh |
| Âm thanh | Tiếng lật trang (tạo bằng Web Audio, không cần file mp3) |
| Lazy render | Trang đang xem render trước, các trang khác render dần; ảnh nét hơn khi zoom |
| Responsive | Màn hình hẹp tự chuyển sang chế độ 1 trang |

## Cấu trúc
```
src/
  App.jsx                    chọn file, kéo thả, màn hình loading
  pdf/
    pdfjs.js                 cấu hình pdf.js (bản legacy)
    usePdfDocument.js        mở file PDF
    PageStore.js             hàng đợi render trang thành ảnh (lazy, có ưu tiên)
  flipbook/
    FlipBookViewer.jsx       component chính: sách + thanh công cụ
    Sidebar.jsx              thumbnail + mục lục
    SharePopup.jsx           popup chia sẻ
    flipSound.js             âm thanh lật trang
    icons.jsx                icon SVG
    FlipBookViewer.css
```

Dùng lại viewer ở nơi khác:
```jsx
const { doc, ratio } = usePdfDocument('/file.pdf')
{doc && <FlipBookViewer doc={doc} ratio={ratio} source="/file.pdf" fileName="file.pdf" />}
```

## Khác với DearFlip
- DearFlip có chế độ 3D (WebGL / three.js), trang cong như sách thật. Bản này dùng hiệu ứng
  lật 2D bằng CSS (giống chế độ dự phòng của DearFlip).
- File PDF mở từ máy tính thì link chia sẻ không kèm file (chỉ file có URL mới chia sẻ được).
- Mở PDF từ domain khác qua `?file=` cần server đó bật CORS.
