// Bộ icon SVG dạng nét, tự vẽ (không phụ thuộc thư viện icon ngoài)
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
}
const make = (paths) => function Icon(props) {
  return <svg {...base} {...props}>{paths}</svg>
}

export const IconThumbs = make(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>)
export const IconOutline = make(<><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1" /><circle cx="3.5" cy="12" r="1" /><circle cx="3.5" cy="18" r="1" /></>)
export const IconPrev = make(<path d="M15 18l-6-6 6-6" />)
export const IconNext = make(<path d="M9 18l6-6-6-6" />)
export const IconFirst = make(<><path d="M17 18l-6-6 6-6" /><path d="M7 6v12" /></>)
export const IconLast = make(<><path d="M7 18l6-6-6-6" /><path d="M17 6v12" /></>)
export const IconPlay = make(<path d="M7 4l13 8-13 8z" />)
export const IconPause = make(<><path d="M8 4v16" /><path d="M16 4v16" /></>)
export const IconZoomIn = make(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" /></>)
export const IconZoomOut = make(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M8 11h6" /></>)
export const IconFullscreen = make(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />)
export const IconExitFullscreen = make(<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />)
export const IconShare = make(<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></>)
export const IconMore = make(<><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>)
export const IconDownload = make(<><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 21h16" /></>)
export const IconSingle = make(<rect x="6" y="3" width="12" height="18" rx="1" />)
export const IconDouble = make(<><rect x="2" y="4" width="10" height="16" rx="1" /><rect x="12" y="4" width="10" height="16" rx="1" /></>)
export const IconSoundOn = make(<><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></>)
export const IconSoundOff = make(<><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l5 6M22 9l-5 6" /></>)
export const IconClose = make(<path d="M6 6l12 12M18 6L6 18" />)
export const IconChevron = make(<path d="M9 6l6 6-6 6" />)
export const IconLink = make(<><path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1" /><path d="M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1" /></>)
export const IconMail = make(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>)
