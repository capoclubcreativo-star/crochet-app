export interface Stitch {
  row: number
  col: number
  type: string
  round: number
  color: string | null
}

export interface PatternData {
  title: string
  rows: number
  cols: number
  rounds: number
  stitches: Stitch[]
}

export const STITCH_INFO: Record<string, { symbol: string; name: string; desc: string }> = {
  ch:  { symbol: '○', name: 'Cadeneta',          desc: 'chain (ch)' },
  sc:  { symbol: '+', name: 'Punto bajo',         desc: 'single crochet (sc)' },
  hdc: { symbol: 'T', name: 'Medio punto alto',   desc: 'half double crochet (hdc)' },
  dc:  { symbol: '⊤', name: 'Punto alto',         desc: 'double crochet (dc)' },
  tr:  { symbol: '⋔', name: 'Punto alto doble',   desc: 'treble crochet (tr)' },
  mr:  { symbol: '⊗', name: 'Anillo mágico',      desc: 'magic ring' },
  inc: { symbol: '∧', name: 'Aumento',            desc: 'increase' },
  dec: { symbol: '▽', name: 'Disminución',        desc: 'decrease' },
  sl:  { symbol: '•', name: 'Punto deslizado',    desc: 'slip stitch (sl st)' },
  sp:  { symbol: ' ', name: 'Espacio',            desc: 'chain space' },
}

export const PALETTE = [
  { hex: '#2c2416', name: 'Marrón oscuro' },
  { hex: '#8b6914', name: 'Dorado' },
  { hex: '#c4622d', name: 'Terracota' },
  { hex: '#2d6e3e', name: 'Verde bosque' },
  { hex: '#4a90c4', name: 'Celeste' },
  { hex: '#9b59b6', name: 'Violeta' },
  { hex: '#e8c547', name: 'Amarillo' },
  { hex: '#e8856a', name: 'Salmón' },
  { hex: '#7fbbaa', name: 'Verde agua' },
  { hex: '#ffffff', name: 'Blanco' },
]

export const ROUND_DEFAULT_COLORS = ['#888888','#c4622d','#2d6e3e','#8b6914','#4a90c4','#9b59b6']
