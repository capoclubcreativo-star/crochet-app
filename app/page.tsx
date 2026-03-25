'use client'
import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) { setError('Seleccioná una imagen (JPG, PNG, HEIC)'); return }
    setFile(f); setError('')
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target?.result as string)
    reader.readAsDataURL(f)
  }, [])

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0])
  }

  const analyze = async () => {
    if (!file || !preview) return
    setLoading(true); setError(''); setStatus('Analizando tu patrón con IA...')
    try {
      const base64 = preview.split(',')[1]
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64, mediaType: file.type || 'image/jpeg' }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      sessionStorage.setItem('patternData', JSON.stringify(data))
      setStatus('✓ Listo!')
      setTimeout(() => router.push('/editor'), 300)
    } catch (e) {
      console.error(e)
      setError('Algo salió mal. Intentá de nuevo.')
      setLoading(false); setStatus('')
    }
  }

  const S = styles
  return (
    <div style={S.page}>
      <div style={S.header}>
        <span style={S.yarn}>🧶</span>
        <div>
          <h1 style={S.title}>Crochet Editor</h1>
          <p style={S.subtitle}>PATRÓN · DIGITAL · EDITABLE</p>
        </div>
      </div>

      <div style={S.content}>
        <p style={S.heroText}>
          Fotografiá tu patrón dibujado a mano y la IA lo convierte en un diagrama prolijo y coloreable.
        </p>

        {!preview ? (
          <div
            style={{ ...S.dropzone, ...(dragging ? S.dropActive : {}) }}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
          >
            <input ref={fileRef} type="file" accept="image/*" capture="environment"
              style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <div style={S.dropIcon}>📷</div>
            <p style={S.dropTitle}>Tocá para subir tu patrón</p>
            <p style={S.dropHint}>Foto con la cámara o imagen guardada</p>
          </div>
        ) : (
          <div style={S.previewCard}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Vista previa" style={S.previewImg} />
            <button style={S.changeBtn} onClick={() => { setPreview(null); setFile(null); setStatus('') }}>
              ✕ Cambiar imagen
            </button>
          </div>
        )}

        {error && <p style={S.errorMsg}>{error}</p>}

        {preview && !loading && (
          <button style={S.analyzeBtn} onClick={analyze}>✨ Convertir a diagrama</button>
        )}

        {loading && (
          <div style={S.loadingCard}>
            <div style={S.spinner} />
            <p style={S.loadingText}>{status}</p>
            <p style={S.loadingHint}>Puede tardar 10–20 segundos</p>
          </div>
        )}

        {!preview && (
          <div style={S.steps}>
            {[
              { n: '1', t: 'Fotografiá', d: 'Tu patrón a mano, impreso o fotocopiado' },
              { n: '2', t: 'La IA analiza', d: 'Detecta puntos, vueltas y colores' },
              { n: '3', t: 'Editá y colorea', d: 'Tocá cada punto para cambiar colores' },
            ].map(s => (
              <div key={s.n} style={S.step}>
                <span style={S.stepNum}>{s.n}</span>
                <div>
                  <p style={S.stepTitle}>{s.t}</p>
                  <p style={S.stepDesc}>{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={S.footer}>
        <p style={S.footerLabel}>SÍMBOLOS SOPORTADOS</p>
        <div style={S.chips}>
          {['○ ch', '+ sc', 'T hdc', '⊤ dc', '⊗ mr', '∧ inc', '▽ dec'].map(s => (
            <span key={s} style={S.chip}>{s}</span>
          ))}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100dvh', background: '#f5f0e8', display: 'flex', flexDirection: 'column', maxWidth: 480, margin: '0 auto' },
  header: { display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px 16px', background: '#fdfaf4', borderBottom: '2px solid #d4c4a8', flexShrink: 0 },
  yarn: { fontSize: 34 },
  title: { fontFamily: "'Playfair Display', serif", fontSize: '1.45rem', color: '#2c2416', lineHeight: 1.1 },
  subtitle: { fontSize: '0.58rem', letterSpacing: '3px', color: '#a89880', marginTop: 3 },
  content: { flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 },
  heroText: { fontSize: '0.84rem', color: '#5c4a30', lineHeight: 1.6, background: '#fdf5e4', border: '1.5px solid #d4c4a8', borderRadius: 10, padding: '14px 16px' },
  dropzone: { border: '2.5px dashed #d4c4a8', borderRadius: 16, padding: '40px 20px', textAlign: 'center', cursor: 'pointer', background: '#fdfaf4', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, transition: 'all 0.2s' },
  dropActive: { borderColor: '#8b6914', background: '#fdf5e4', transform: 'scale(0.98)' },
  dropIcon: { fontSize: '3.2rem' },
  dropTitle: { fontSize: '1rem', fontWeight: 500, color: '#2c2416' },
  dropHint: { fontSize: '0.74rem', color: '#a89880' },
  previewCard: { borderRadius: 16, overflow: 'hidden', border: '2px solid #d4c4a8', background: '#fdfaf4' },
  previewImg: { width: '100%', maxHeight: 280, objectFit: 'contain', display: 'block', background: '#f5f0e8' },
  changeBtn: { width: '100%', padding: '12px', border: 'none', borderTop: '1px solid #d4c4a8', background: '#fdfaf4', color: '#a89880', fontSize: '0.8rem', cursor: 'pointer' },
  analyzeBtn: { width: '100%', padding: '16px', background: '#8b6914', color: 'white', border: 'none', borderRadius: 14, fontSize: '1rem', fontFamily: "'DM Mono',monospace", fontWeight: 500, letterSpacing: '0.5px', cursor: 'pointer', boxShadow: '0 4px 20px rgba(139,105,20,0.3)' },
  loadingCard: { background: '#fdfaf4', border: '2px solid #d4c4a8', borderRadius: 16, padding: '28px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
  spinner: { width: 36, height: 36, border: '3px solid #d4c4a8', borderTop: '3px solid #8b6914', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
  loadingText: { fontSize: '0.85rem', color: '#2c2416', fontWeight: 500 },
  loadingHint: { fontSize: '0.72rem', color: '#a89880' },
  errorMsg: { fontSize: '0.8rem', color: '#c4622d', background: '#fdf0eb', border: '1px solid #e4b8a8', borderRadius: 8, padding: '10px 14px', textAlign: 'center' },
  steps: { display: 'flex', flexDirection: 'column', gap: 10 },
  step: { display: 'flex', alignItems: 'flex-start', gap: 14, background: '#fdfaf4', border: '1.5px solid #d4c4a8', borderRadius: 12, padding: '14px 16px' },
  stepNum: { width: 28, height: 28, minWidth: 28, background: '#8b6914', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700 } as React.CSSProperties,
  stepTitle: { fontSize: '0.82rem', fontWeight: 500, color: '#2c2416', marginBottom: 2 },
  stepDesc: { fontSize: '0.72rem', color: '#a89880', lineHeight: 1.4 },
  footer: { padding: '14px 20px 24px', borderTop: '1.5px solid #d4c4a8' },
  footerLabel: { fontSize: '0.58rem', letterSpacing: '2px', color: '#a89880', marginBottom: 10 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { fontSize: '0.72rem', background: '#fdfaf4', border: '1.5px solid #d4c4a8', borderRadius: 20, padding: '4px 12px', color: '#2c2416', fontFamily: 'serif' },
}
