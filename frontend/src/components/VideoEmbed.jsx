/** Plays a material's video: uploaded file / direct link via <video>, YouTube / Vimeo via iframe. */
export default function VideoEmbed({ player, title, autoPlay = false, className = '' }) {
  if (!player?.url) return <div className={`grid aspect-video place-items-center bg-black text-sm text-slate-400 ${className}`}>Video not available</div>
  if (player.type === 'youtube' || player.type === 'vimeo') {
    const src = autoPlay ? `${player.url}${player.url.includes('?') ? '&' : '?'}autoplay=1` : player.url
    return (
      <iframe
        src={src} title={title}
        className={`aspect-video w-full bg-black ${className}`}
        allow="accelerometer; autoplay; encrypted-media; fullscreen; gyroscope; picture-in-picture"
        allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  }
  return (
    <video src={player.url} controls autoPlay={autoPlay} playsInline controlsList="nodownload" className={`aspect-video w-full bg-black ${className}`}>
      Your browser cannot play this video.
    </video>
  )
}

export function sourceLabel(m) {
  if (m.kind === 'PDF') return 'PDF document'
  if (m.kind === 'IMAGE') return 'Image'
  if (m.source === 'LINK') return m.player?.type === 'youtube' ? 'YouTube video' : m.player?.type === 'vimeo' ? 'Vimeo video' : 'Video link'
  return 'Uploaded video'
}
