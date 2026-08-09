'use client'

interface Props {
  onExport: (transparent: boolean) => void
  exporting: boolean
  hasBackgroundImage: boolean
}

export default function ExportControls({ onExport, exporting, hasBackgroundImage }: Props) {
  return (
    <section className="flex flex-col gap-2 pt-2 border-t border-white/10">
      <button
        onClick={() => onExport(false)}
        disabled={exporting || !hasBackgroundImage}
        title={!hasBackgroundImage ? 'Upload a photo first to export a composited JPG' : undefined}
        className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {exporting ? 'Exporting…' : 'Download JPG (with your photo)'}
      </button>
      <button
        onClick={() => onExport(true)}
        disabled={exporting}
        className="w-full py-2.5 rounded-xl border border-white/20 hover:border-white/40 text-white/80 hover:text-white font-semibold text-sm transition-all disabled:opacity-50"
      >
        Download Transparent PNG
      </button>
      <p className="text-xs text-white/30 text-center leading-relaxed">
        Transparent PNG = overlay on your own content in TikTok / Instagram
      </p>
    </section>
  )
}
