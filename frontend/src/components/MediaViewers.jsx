import { ChevronLeft, ChevronRight, Download, FileText, Image as ImageIcon, Maximize2, Minus, PlayCircle, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Document, Page, pdfjs } from 'react-pdf'
import { Spinner } from './ui'
import VideoEmbed, { sourceLabel } from './VideoEmbed'

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

const toolBtn = 'grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent'

/**
 * In-app viewer window: centered over the dimmed page on tablet/desktop,
 * full screen on phones. Shared by the PDF and video viewers.
 */
function ViewerShell({ title, subtitle, icon: Icon, onClose, toolbar, children, size = 'max-w-5xl', height = 'sm:h-[min(92dvh,1000px)]', body = 'bg-slate-100' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="viewer-fade absolute inset-0 bg-navy-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`viewer-pop relative flex h-full w-full flex-col overflow-hidden bg-surface shadow-2xl ring-1 ring-black/5 sm:max-h-[92dvh] sm:rounded-2xl ${height} ${size}`}>
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-surface px-3 py-2.5 sm:px-4">
          <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 sm:grid">
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">{title}</div>
            {subtitle && <div className="truncate text-xs text-slate-500">{subtitle}</div>}
          </div>
          {toolbar}
          <span className="mx-0.5 h-6 w-px bg-slate-200" />
          <button onClick={onClose} className={toolBtn} aria-label="Close viewer" title="Close (Esc)">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className={`relative min-h-0 flex-1 ${body}`}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}

const ZOOM_MIN = 0.5
const ZOOM_MAX = 2.5

/** Shared PDF reader: returns its toolbar and its scrolling page area. */
function usePdfReader(material) {
  const scroller = useRef(null)
  const pageRefs = useRef([])
  const [width, setWidth] = useState(0)
  const [pages, setPages] = useState(0)
  const [current, setCurrent] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)
  const url = material.player.url

  // Page width follows the reader width (fit to width at 100%).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.min(entry.contentRect.width - 48, 780)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Track which page is in the middle of the reader.
  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el || !pages) return
    const mid = el.scrollTop + el.clientHeight / 2
    let n = 1
    pageRefs.current.forEach((p, i) => { if (p && p.offsetTop <= mid) n = i + 1 })
    setCurrent(n)
  }, [pages])

  const goTo = (n) => {
    const p = pageRefs.current[Math.min(Math.max(n, 1), pages) - 1]
    if (p) scroller.current.scrollTo({ top: p.offsetTop - 16, behavior: 'smooth' })
  }
  const step = (d) => setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +(z + d).toFixed(1))))

  const toolbar = (
    <div className="flex items-center gap-0.5">
      {!failed && pages > 0 && (
        <div className="mr-1 hidden items-center gap-0.5 rounded-lg bg-slate-100 px-1 py-0.5 md:flex">
          <button className={toolBtn} onClick={() => goTo(current - 1)} disabled={current <= 1} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[4.5rem] text-center text-xs font-medium tabular-nums text-slate-600">{current} / {pages}</span>
          <button className={toolBtn} onClick={() => goTo(current + 1)} disabled={current >= pages} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
      {!failed && (
        <>
          <button className={toolBtn} onClick={() => step(-0.1)} disabled={zoom <= ZOOM_MIN} aria-label="Zoom out" title="Zoom out"><Minus className="h-4 w-4" /></button>
          <span className="hidden w-11 text-center text-xs font-medium tabular-nums text-slate-600 sm:inline">{Math.round(zoom * 100)}%</span>
          <button className={toolBtn} onClick={() => step(0.1)} disabled={zoom >= ZOOM_MAX} aria-label="Zoom in" title="Zoom in"><Plus className="h-4 w-4" /></button>
          <button className={`${toolBtn} hidden sm:grid`} onClick={() => setZoom(1)} disabled={zoom === 1} aria-label="Fit to width" title="Fit to width"><Maximize2 className="h-4 w-4" /></button>
        </>
      )}
      <a href={url} download className={toolBtn} aria-label="Download PDF" title="Download PDF"><Download className="h-4 w-4" /></a>
    </div>
  )

  const body = (
    <div ref={scroller} onScroll={onScroll} className="absolute inset-0 overflow-auto">
      {failed ? (
        // pdf.js couldn't draw this file: show the browser's own PDF viewer in the same place.
        <iframe src={url} title={material.title} className="h-full w-full bg-surface" />
      ) : (
        <Document
          file={url}
          onLoadSuccess={({ numPages }) => { setPages(numPages); setCurrent(1) }}
          onLoadError={(e) => { console.warn('PDF render fallback:', e?.message); setFailed(true) }}
          onSourceError={() => setFailed(true)}
          loading={
            <div className="flex h-full flex-col items-center justify-center gap-3 py-24 text-sm text-slate-500">
              <Spinner className="h-8 w-8 text-brand-600" /> Loading document…
            </div>
          }
          className="flex min-w-fit flex-col items-center gap-5 px-6 py-4"
        >
          {width > 0 && Array.from({ length: pages }, (_, i) => (
            <div key={i} ref={(el) => { pageRefs.current[i] = el }} className="relative">
              <div className="overflow-hidden rounded-sm bg-white shadow-[0_1px_3px_rgba(15,23,42,.12),0_8px_24px_rgba(15,23,42,.08)] ring-1 ring-slate-900/5">
                <Page pageNumber={i + 1} width={width * zoom} renderTextLayer={false} renderAnnotationLayer={false}
                  loading={<div style={{ width: width * zoom, height: width * zoom * 1.294 }} className="bg-white" />} />
              </div>
              <div className="mt-1.5 text-center text-[11px] font-medium text-slate-400">Page {i + 1}</div>
            </div>
          ))}
        </Document>
      )}
    </div>
  )

  const subtitle = pages ? `PDF document · ${pages} page${pages === 1 ? '' : 's'}` : 'PDF document'
  return { toolbar, body, subtitle }
}

/** PDF reader as a popup window (supervisor review page). */
export function PdfViewer({ material, onClose }) {
  const { toolbar, body, subtitle } = usePdfReader(material)
  return (
    <ViewerShell icon={FileText} title={material.title} subtitle={subtitle} onClose={onClose} toolbar={toolbar}>
      {body}
    </ViewerShell>
  )
}

/** PDF reader inside the page content (employee material page). */
export function PdfPanel({ material, eyebrow }) {
  const { toolbar, body, subtitle } = usePdfReader(material)
  return (
    <section className="card flex flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-slate-200 px-3 py-2.5 sm:px-4">
        <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 sm:grid">
          <FileText className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{material.title}</h1>
          <div className="truncate text-xs text-slate-500">{eyebrow ? `${eyebrow} · ${subtitle.replace('PDF document · ', '')}` : subtitle}</div>
        </div>
        {toolbar}
      </header>
      <div className="relative h-[calc(100dvh-11.5rem)] min-h-[440px] bg-slate-100">{body}</div>
    </section>
  )
}

/** Video inside the page content (employee material page). */
export function VideoPanel({ material, eyebrow }) {
  return (
    <section className="card overflow-hidden">
      <header className="flex items-center gap-3 border-b border-slate-200 px-3 py-2.5 sm:px-4">
        <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 sm:grid">
          <PlayCircle className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{material.title}</h1>
          <div className="truncate text-xs text-slate-500">{eyebrow ? `${eyebrow} · ${sourceLabel(material)}` : sourceLabel(material)}</div>
        </div>
      </header>
      <div className="bg-navy-950">
        <VideoEmbed player={material.player} title={material.title} />
      </div>
    </section>
  )
}

/** Image: fits the reader; click (or the button) to see it at full size. */
function useImageReader(material) {
  const [full, setFull] = useState(false)
  const url = material.player.url
  const toolbar = (
    <div className="flex items-center gap-0.5">
      <button className={toolBtn} onClick={() => setFull((f) => !f)} aria-label={full ? 'Fit to screen' : 'Actual size'}
        title={full ? 'Fit to screen' : 'Actual size'}>
        {full ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
      <a href={url} download className={toolBtn} aria-label="Download image" title="Download image"><Download className="h-4 w-4" /></a>
    </div>
  )
  const body = (
    <div className={`absolute inset-0 overflow-auto ${full ? '' : 'grid place-items-center'} p-4`}>
      <img src={url} alt={material.title} onClick={() => setFull((f) => !f)}
        className={`mx-auto rounded-sm bg-white shadow-[0_1px_3px_rgba(15,23,42,.12),0_8px_24px_rgba(15,23,42,.08)] ${
          full ? 'max-w-none cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in object-contain'}`} />
    </div>
  )
  return { toolbar, body }
}

/** Image inside the page content (employee material page). */
export function ImagePanel({ material, eyebrow }) {
  const { toolbar, body } = useImageReader(material)
  return (
    <section className="card flex flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-slate-200 px-3 py-2.5 sm:px-4">
        <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 sm:grid">
          <ImageIcon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{material.title}</h1>
          <div className="truncate text-xs text-slate-500">{eyebrow ? `${eyebrow} · Image` : 'Image'}</div>
        </div>
        {toolbar}
      </header>
      <div className="relative h-[calc(100dvh-11.5rem)] min-h-[440px] bg-slate-100">{body}</div>
    </section>
  )
}

/** Image as a popup window (supervisor review page). */
export function ImageViewer({ material, onClose }) {
  const { toolbar, body } = useImageReader(material)
  return (
    <ViewerShell icon={ImageIcon} title={material.title} subtitle="Image" onClose={onClose} toolbar={toolbar}>
      {body}
    </ViewerShell>
  )
}

export function VideoViewer({ material, onClose }) {
  return (
    <ViewerShell icon={PlayCircle} title={material.title} subtitle={sourceLabel(material)} onClose={onClose}
      size="max-w-4xl" height="sm:h-auto" body="bg-navy-950">
      <div className="flex h-full items-center justify-center overflow-auto sm:h-auto">
        <div className="w-full">
          <VideoEmbed player={material.player} title={material.title} autoPlay />
        </div>
      </div>
    </ViewerShell>
  )
}
