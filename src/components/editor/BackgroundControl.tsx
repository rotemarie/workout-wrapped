'use client'

import { useRef } from 'react'
import { Label } from './ui'

interface Props {
  backgroundImage?: string
  onChange: (backgroundImage: string | undefined) => void
}

export default function BackgroundControl({ backgroundImage, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onChange(ev.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  return (
    <section>
      <Label>Background</Label>
      <div className="flex gap-2 mt-2">
        <button
          onClick={() => fileRef.current?.click()}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
            backgroundImage
              ? 'bg-orange-500 border-orange-500 text-white'
              : 'border-white/10 text-white/60 hover:border-white/30'
          }`}
        >
          {backgroundImage ? 'Change Photo' : 'Upload Photo'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
      {backgroundImage ? (
        <button
          onClick={() => onChange(undefined)}
          className="mt-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
        >
          Remove photo (back to transparent)
        </button>
      ) : (
        <p className="mt-1.5 text-xs text-white/30">
          Transparent by default — upload a photo to preview it composited.
        </p>
      )}
    </section>
  )
}
