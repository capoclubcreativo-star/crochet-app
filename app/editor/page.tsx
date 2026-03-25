'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { PatternData, Stitch } from '@/lib/types'
import { STITCH_INFO, PALETTE, ROUND_DEFAULT_COLORS } from '@/lib/types'

type Tab = 'canvas' | 'colors' | 'rounds' | 'legend'

export default function EditorPage() {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pattern, setPattern] = useState<PatternData | null>(null)
  const [activeColor, setActiveColor] = useState('#8b6914')
  const [customColor, setCustomColor] = useState('#8b6914')
  const [tab, setTab] = useState<Tab>('canvas')
  const [zoom, setZoom] = useState(1)
  const [toast, setToast] = useState('')
  const [selectedStitch, setSelectedStitch] = useState<Stitch | null>(null)

  useEffect(() => {
    const raw = sessionStorage.getItem('patternData')
    if (!raw) { router.push('/'); return }
    setPattern(JSON.parse(raw))
  }, [router])

  const CELL = Math.round(40 * zoom)
  const PAD = 16

  const drawPattern = useCallback((p: PatternData) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = p.cols * CELL + PAD * 2
    canvas.height = p.rows * CELL + PAD * 2

    ctx.fillStyle = '#fdfaf4'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#e8e0d0'
    ctx.lineWidth = 0.5
    for (let r = 0; r <= p.rows; r++) {
      ctx.beginPath()
      ctx.moveTo(PAD, PAD + r * CELL)
      ctx.lineTo(PAD + p.cols * CELL, PAD + r * CELL)
      ctx.stroke()
    }
    for (let c = 0; c <= p.cols; c++) {
      ctx.beginPath()
      ctx.moveTo(PAD + c * CELL, PAD)
      ctx.lineTo(PAD + c * CELL, PAD + p.rows * CELL)
      ctx.stroke()
    }

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    for (const s of p.stitches) {
      if (s.type === 'sp') continue
      const x = PAD + s.col * CELL + CELL / 2
      const y = PAD + s.row * CELL + CELL / 2
      const info = STITCH_INFO[s.type] || STITCH_INFO.dc
      const color = s.color || '#2c2416'

      if (s.color) {
        ctx.fillStyle = s.color + '33'
        ctx.beginPath()
        ctx.roundRect(PAD + s.col * CELL + 2, PAD + s.row * CELL + 2, CELL - 4, CELL - 4, 4)
        ctx.fill()
      }

      ctx.fillStyle = color
      ctx.font = `bold ${Math.round(CELL * 0.52)}px serif`
      ctx.fillText(info.symbol, x, y)
    }
  }, [CELL, PAD])

  useEffect(() => {
    if (pattern) drawPattern(pattern)
  }, [pattern, zoom, drawPattern])

  const getStitchAt = useCallback((canvasX: number, canvasY: number, p: PatternData) => {
    const col = Math.floor((canvasX - PAD) / CELL)
    const row = Math.floor((canvasY - PAD) / CELL)
    if (row < 0 || col < 0 || row >= p.rows || col >= p.cols) return null
    return p.stitches.find(s => s.row === row && s.col === col) ?? null
  }, [CELL, PAD])

  const applyColor = useCallback((stitch: Stitch, color: string, p: PatternData) => {
    const newStitches = p.stitches.map(s =>
      s.row === stitch.row && s.col === stitch.col ? { ...s, color } : s
    )
    const newPattern = { ...p, stitches: newStitches }
    setPattern(newPattern)
    setSelectedStitch({ ...stitch, color })
    sessionStorage.setItem('patternData', JSON.stringify(newPattern))
    return newPattern
  }, [])

  const handleCanvasTouch = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas || !pattern) return
    const rect = canvas.getBoundingClientRect()
    const touch = e.changedTouches[0]
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const cx = (touch.clientX - rect.left) * scaleX
    const cy = (touch.clientY - rect.top) * scaleY
    const stitch = getStitchAt(cx, cy, pattern)
    if (!stitch || stitch.type === 'sp') return
    applyColor(stitch, activeColor, pattern)
    showToast(`${STITCH_INFO[stitch.type]?.name || stitch.type} coloreado`)
  }, [pattern, activeColor, getStitchAt, applyColor])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !pattern) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const cx = (e.clientX - rect.left) * scaleX
    const cy = (e.clientY - rect.top) * scaleY
    const stitch = getStitchAt(cx, cy, pattern)
    if (!stitch || stitch.type === 'sp') return
    applyColor(stitch, activeColor, pattern)
  }, [pattern, activeColor, getStitchAt, applyColor])

  function colorRound(round: number, color: string) {
    if (!pattern) return
    const newStitches = pattern.stitches.map(s =>
      s.round === round && s.type !== 'sp' ? { ...s, color } : s
    )
    const newPattern = { ...pattern, stitches: newStitches }
    setPattern(newPattern)
    sessionStorage.setItem('patternData', JSON.stringify(newPattern))
    showToast(`Vuelta ${round + 1} coloreada`)
  }

  function clearColors() {
    if (!pattern) return
    const newStitches = pattern.stitches.map(s => ({ ...s, color: null }))
    const newPattern = { ...pattern, stitches: newStitches }
    setPattern(newPattern)
    sessionStorage.setItem('patternData', JSON.stringify(newPattern))
    showToast('Colores eliminados')
  }

  function exportPNG() {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `${pattern?.title || 'patron'}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    showToast('PNG descargado ✓')
  }

  function exportJSON() {
    if (!pattern) return
    const blob = new Blob([JSON.stringify(pattern, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.download = `${pattern.title}.json`
    link.href = URL.createObjectURL(blob)
    link.click()
    showToast('JSON descargado ✓')
  }

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 2200)
  }

  if (!pattern) {
    return (
      <div style={s.centered}>
        <div style={s.spinner} />
        <p style={{ fontSize: '0.8rem', color: '#a89880', marginTop: 14 }}>Cargando patrón...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  return (
    <div style={s.page}>
      {/* Top bar */}
      <div style={s.topBar}>
        <button style={s.iconBtn} onClick={() => router.push('/')}>←</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={s.patternTitle}>{pattern.title}</p>
          <p style={s.patternMeta}>{pattern.rows}×{pattern.cols} · {pattern.rounds} vueltas</p>
        </div>
        <button style={s.exportTopBtn} onClick={exportPNG}>⬇ PNG</button>
      </div>

      {/* Tab content area */}
      <div style={s.tabContent}>

        {/* ── DIAGRAMA ── */}
        {tab === 'canvas' && (
          <div style={s.canvasTab}>
            <div style={s.canvasToolbar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                <div style={{ ...s.colorDot, background: activeColor, border: activeColor === '#ffffff' ? '2px solid #ccc' : 'none' }} />
                <span style={s.toolbarLabel}>
                  Color activo · toca un punto
                </span>
              </div>
              <div style={s.zoomRow}>
                <button style={s.zoomBtn} onClick={() => setZoom(z => Math.max(0.4, +(z - 0.2).toFixed(1)))}>−</button>
                <span style={s.zoomText}>{Math.round(zoom * 100)}%</span>
                <button style={s.zoomBtn} onClick={() => setZoom(z => Math.min(3, +(z + 0.2).toFixed(1)))}>+</button>
              </div>
            </div>

            <div style={s.canvasScroll}>
              <canvas
                ref={canvasRef}
                style={{ touchAction: 'none', cursor: 'crosshair', display: 'block' }}
                onClick={handleCanvasClick}
                onTouchEnd={handleCanvasTouch}
              />
            </div>

            {selectedStitch && (
              <div style={s.stitchInfoBar}>
                <span style={s.stitchSymbol}>{STITCH_INFO[selectedStitch.type]?.symbol ?? '?'}</span>
                <div>
                  <p style={s.stitchName}>{STITCH_INFO[selectedStitch.type]?.name ?? selectedStitch.type}</p>
                  <p style={s.stitchMeta}>{STITCH_INFO[selectedStitch.type]?.desc} · vuelta {selectedStitch.round + 1}</p>
                </div>
                {selectedStitch.color && (
                  <div style={{ ...s.stitchColorDot, background: selectedStitch.color }} />
                )}
              </div>
            )}
          </div>
        )}

        {/* ── COLORES ── */}
        {tab === 'colors' && (
          <div style={s.scrollPane}>
            <Label>COLOR ACTIVO</Label>
            <div style={s.activePill}>
              <div style={{ ...s.bigDot, background: activeColor, border: activeColor === '#ffffff' ? '3px solid #ccc' : 'none' }} />
              <div>
                <p style={s.hexLabel}>{activeColor}</p>
                <p style={s.subNote}>Tocá un punto en el diagrama para aplicarlo</p>
              </div>
            </div>

            <Label>PALETA RÁPIDA</Label>
            <div style={s.paletteGrid}>
              {PALETTE.map(c => (
                <button
                  key={c.hex}
                  title={c.name}
                  style={{
                    ...s.swatch,
                    background: c.hex,
                    border: activeColor === c.hex
                      ? '3px solid #2c2416'
                      : c.hex === '#ffffff' ? '2px solid #ccc' : '2px solid transparent',
                    transform: activeColor === c.hex ? 'scale(1.18)' : 'scale(1)',
                  }}
                  onClick={() => { setActiveColor(c.hex); setCustomColor(c.hex) }}
                />
              ))}
            </div>

            <Label>COLOR PERSONALIZADO</Label>
            <div style={s.customRow}>
              <input
                type="color"
                value={customColor}
                style={s.colorPicker}
                onChange={e => { setCustomColor(e.target.value); setActiveColor(e.target.value) }}
              />
              <div>
                <p style={{ fontSize: '0.82rem', color: '#2c2416' }}>Elegir color libre</p>
                <p style={{ fontSize: '0.7rem', color: '#a89880', fontFamily: 'monospace' }}>{customColor}</p>
              </div>
            </div>

            <Label>HERRAMIENTAS</Label>
            <button style={s.dangerBtn} onClick={clearColors}>🗑 Borrar todos los colores</button>
          </div>
        )}

        {/* ── VUELTAS ── */}
        {tab === 'rounds' && (
          <div style={s.scrollPane}>
            <Label>COLOREAR POR VUELTA</Label>
            <p style={s.roundsHint}>
              Aplicá un color a toda una vuelta de una sola vez. Después podés editar puntos individuales en el diagrama.
            </p>

            {Array.from({ length: pattern.rounds }, (_, i) => {
              const defColor = ROUND_DEFAULT_COLORS[i] || '#8b6914'
              const count = pattern.stitches.filter(s => s.round === i && s.type !== 'sp').length
              return (
                <div key={i} style={s.roundCard}>
                  <div style={{ ...s.roundDot, background: defColor }} />
                  <div style={{ flex: 1 }}>
                    <p style={s.roundName}>Vuelta {i + 1}</p>
                    <p style={s.roundSub}>{count} puntos</p>
                  </div>
                  <button
                    style={{ ...s.roundApplyBtn, background: defColor }}
                    onClick={() => { setActiveColor(defColor); colorRound(i, defColor) }}
                  >
                    Aplicar
                  </button>
                </div>
              )
            })}

            <div style={s.roundCard}>
              <div style={{ ...s.roundDot, background: activeColor, border: activeColor === '#ffffff' ? '2px solid #ccc' : 'none' }} />
              <div style={{ flex: 1 }}>
                <p style={s.roundName}>Con color activo</p>
                <p style={s.roundSub} >{activeColor}</p>
              </div>
              <select
                style={s.roundSelect}
                value=""
                onChange={e => {
                  if (e.target.value !== '') colorRound(Number(e.target.value), activeColor)
                }}
              >
                <option value="">Elegir vuelta</option>
                {Array.from({ length: pattern.rounds }, (_, i) => (
                  <option key={i} value={i}>Vuelta {i + 1}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* ── LEYENDA ── */}
        {tab === 'legend' && (
          <div style={s.scrollPane}>
            <Label>SÍMBOLOS DE CROCHET</Label>
            {Object.entries(STITCH_INFO)
              .filter(([k]) => k !== 'sp')
              .map(([key, info]) => (
                <div key={key} style={s.legendItem}>
                  <span style={s.legendSymbol}>{info.symbol}</span>
                  <div style={{ flex: 1 }}>
                    <p style={s.legendName}>{info.name}</p>
                    <p style={s.legendDesc}>{info.desc}</p>
                  </div>
                  <span style={s.legendTag}>{key}</span>
                </div>
              ))}

            <Label>EXPORTAR</Label>
            <button style={s.exportBtn} onClick={exportPNG}>📷 Descargar PNG</button>
            <button style={{ ...s.exportBtn, ...s.exportBtnSecondary }} onClick={exportJSON}>
              📋 Exportar JSON
            </button>
          </div>
        )}
      </div>

      {/* Bottom tab bar */}
      <nav style={s.tabBar}>
        {([ 
          { id: 'canvas', icon: '🖼', label: 'Diagrama' },
          { id: 'colors', icon: '🎨', label: 'Colores' },
          { id: 'rounds', icon: '🔄', label: 'Vueltas' },
          { id: 'legend', icon: '📖', label: 'Leyenda' },
        ] as const).map(t => (
          <button
            key={t.id}
            style={{ ...s.tabBtn, ...(tab === t.id ? s.tabBtnActive : {}) }}
            onClick={() => setTab(t.id)}
          >
            <span style={s.tabIcon}>{t.icon}</span>
            <span style={s.tabLabel}>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Toast */}
      {toast && <div style={s.toast}>{toast}</div>}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes toastIn { from { opacity:0; transform:translateX(-50%) translateY(8px) } to { opacity:1; transform:translateX(-50%) translateY(0) } }
      `}</style>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: '0.6rem', letterSpacing: '2.5px', color: '#a89880', marginBottom: 10, marginTop: 22 }}>{children}</p>
}

const s: Record<string, React.CSSProperties> = {
  page: {
    height: '100dvh',
    background: '#f5f0e8',
    display: 'flex',
    flexDirection: 'column',
    maxWidth: 480,
    margin: '0 auto',
    overflow: 'hidden',
  },
  centered: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    height: '100dvh',
  },
  spinner: {
    width: 36, height: 36,
    border: '3px solid #d4c4a8',
    borderTop: '3px solid #8b6914',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },

  // Top bar
  topBar: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '12px 16px',
    background: '#fdfaf4',
    borderBottom: '2px solid #d4c4a8',
    flexShrink: 0,
  },
  iconBtn: {
    width: 36, height: 36,
    border: '1.5px solid #d4c4a8', borderRadius: 10,
    background: 'transparent', fontSize: '1.1rem',
    cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
  },
  patternTitle: {
    fontSize: '0.92rem', fontWeight: 600, color: '#2c2416',
    fontFamily: "'Playfair Display', serif",
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  patternMeta: { fontSize: '0.62rem', color: '#a89880', marginTop: 1 },
  exportTopBtn: {
    padding: '8px 12px',
    background: '#8b6914', color: 'white',
    border: 'none', borderRadius: 8,
    fontSize: '0.72rem', fontFamily: "'DM Mono', monospace",
    cursor: 'pointer', flexShrink: 0,
  },

  // Tab content
  tabContent: { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' },

  // Canvas tab
  canvasTab: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  canvasToolbar: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 14px',
    background: '#fdfaf4', borderBottom: '1px solid #d4c4a8',
    flexShrink: 0,
  },
  colorDot: { width: 20, height: 20, borderRadius: '50%', flexShrink: 0 },
  toolbarLabel: { fontSize: '0.7rem', color: '#a89880' },
  zoomRow: { display: 'flex', alignItems: 'center', gap: 6 },
  zoomBtn: {
    width: 28, height: 28,
    border: '1.5px solid #d4c4a8', borderRadius: 6,
    background: '#fdfaf4', fontSize: '1rem',
    cursor: 'pointer', lineHeight: 1,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  zoomText: { fontSize: '0.68rem', color: '#a89880', minWidth: 34, textAlign: 'center' },
  canvasScroll: {
    flex: 1, overflow: 'auto',
    padding: 12,
    background: 'repeating-linear-gradient(0deg,transparent,transparent 19px,#e8e0d0 19px,#e8e0d0 20px),repeating-linear-gradient(90deg,transparent,transparent 19px,#e8e0d0 19px,#e8e0d0 20px)',
  },
  stitchInfoBar: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '10px 16px',
    background: '#fdfaf4', borderTop: '1px solid #d4c4a8',
    flexShrink: 0,
  },
  stitchSymbol: { fontSize: '1.5rem', color: '#8b6914', fontFamily: 'serif', width: 30, textAlign: 'center' },
  stitchName: { fontSize: '0.8rem', color: '#2c2416', fontWeight: 500 },
  stitchMeta: { fontSize: '0.66rem', color: '#a89880', marginTop: 2 },
  stitchColorDot: { width: 16, height: 16, borderRadius: '50%', marginLeft: 'auto', flexShrink: 0 },

  // Scroll pane (colors / rounds / legend)
  scrollPane: {
    flex: 1, overflowY: 'auto',
    padding: '4px 16px 24px',
  },

  // Colors
  activePill: {
    display: 'flex', alignItems: 'center', gap: 14,
    background: '#fdfaf4', border: '1.5px solid #d4c4a8',
    borderRadius: 12, padding: '14px 16px',
  },
  bigDot: { width: 42, height: 42, borderRadius: '50%', flexShrink: 0 },
  hexLabel: { fontSize: '0.9rem', fontWeight: 500, color: '#2c2416', fontFamily: 'monospace' },
  subNote: { fontSize: '0.68rem', color: '#a89880', marginTop: 3, lineHeight: 1.4 },
  paletteGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)',
    gap: 12, padding: '4px 0',
  },
  swatch: {
    aspectRatio: '1', borderRadius: '50%',
    cursor: 'pointer', transition: 'all 0.12s',
    minHeight: 44,
  },
  customRow: {
    display: 'flex', alignItems: 'center', gap: 14,
    background: '#fdfaf4', border: '1.5px solid #d4c4a8',
    borderRadius: 12, padding: '12px 16px',
  },
  colorPicker: {
    width: 50, height: 50,
    border: 'none', borderRadius: '50%',
    cursor: 'pointer', padding: 0, background: 'none',
  },
  dangerBtn: {
    width: '100%', padding: '14px',
    background: '#fdf0eb', border: '1.5px solid #e4b8a8',
    borderRadius: 12, color: '#c4622d',
    fontSize: '0.82rem', fontFamily: "'DM Mono', monospace",
    cursor: 'pointer', marginTop: 4,
  },

  // Rounds
  roundsHint: { fontSize: '0.75rem', color: '#a89880', lineHeight: 1.6, marginBottom: 8 },
  roundCard: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: '#fdfaf4', border: '1.5px solid #d4c4a8',
    borderRadius: 12, padding: '14px 16px', marginBottom: 10,
  },
  roundDot: { width: 18, height: 18, borderRadius: '50%', flexShrink: 0 },
  roundName: { fontSize: '0.82rem', fontWeight: 500, color: '#2c2416' },
  roundSub: { fontSize: '0.66rem', color: '#a89880', marginTop: 2, fontFamily: 'monospace' },
  roundApplyBtn: {
    padding: '8px 14px', border: 'none', borderRadius: 8,
    color: 'white', fontSize: '0.72rem',
    fontFamily: "'DM Mono', monospace", cursor: 'pointer', flexShrink: 0,
  },
  roundSelect: {
    padding: '8px 10px',
    border: '1.5px solid #d4c4a8', borderRadius: 8,
    background: '#fdfaf4', fontSize: '0.72rem',
    fontFamily: "'DM Mono', monospace", cursor: 'pointer',
    color: '#2c2416',
  },

  // Legend
  legendItem: {
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '12px 0', borderBottom: '1px solid #ede8de',
  },
  legendSymbol: {
    fontSize: '1.4rem', color: '#8b6914',
    fontFamily: 'serif', width: 32, textAlign: 'center',
  },
  legendName: { fontSize: '0.8rem', color: '#2c2416', fontWeight: 500 },
  legendDesc: { fontSize: '0.66rem', color: '#a89880', marginTop: 2 },
  legendTag: {
    fontSize: '0.62rem', color: '#a89880',
    background: '#f0ece4', borderRadius: 6,
    padding: '3px 8px', fontFamily: 'monospace',
  },
  exportBtn: {
    width: '100%', padding: '14px',
    background: '#8b6914', color: 'white',
    border: 'none', borderRadius: 12,
    fontSize: '0.85rem', fontFamily: "'DM Mono', monospace",
    cursor: 'pointer', marginTop: 4,
    boxShadow: '0 4px 16px rgba(139,105,20,0.25)',
  },
  exportBtnSecondary: {
    background: '#fdfaf4', color: '#2c2416',
    border: '1.5px solid #d4c4a8',
    boxShadow: 'none', marginTop: 10,
  },

  // Tab bar
  tabBar: {
    display: 'flex',
    borderTop: '2px solid #d4c4a8',
    background: '#fdfaf4',
    flexShrink: 0,
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  tabBtn: {
    flex: 1, padding: '10px 4px 8px',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 3,
    border: 'none', background: 'transparent',
    cursor: 'pointer', transition: 'all 0.12s',
  },
  tabBtnActive: { background: '#f5f0e8' },
  tabIcon: { fontSize: '1.2rem' },
  tabLabel: { fontSize: '0.6rem', color: '#a89880', letterSpacing: '0.5px' },

  // Toast
  toast: {
    position: 'fixed', bottom: 80, left: '50%',
    transform: 'translateX(-50%)',
    background: '#2c2416', color: 'white',
    padding: '10px 20px', borderRadius: 20,
    fontSize: '0.78rem', whiteSpace: 'nowrap',
    animation: 'toastIn 0.2s ease',
    zIndex: 100, boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
  },
}
