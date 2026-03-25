import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { image, mediaType } = await req.json()
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'API key no configurada' }, { status: 500 })

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
            {
              type: 'text',
              text: `Analizá este patrón de crochet. Respondé ÚNICAMENTE con un objeto JSON válido, sin texto extra, sin backticks.

Formato exacto requerido:
{"title":"nombre","rows":9,"cols":9,"rounds":4,"stitches":[{"row":0,"col":0,"type":"dc","round":0,"color":null}]}

Tipos válidos: ch, sc, hdc, dc, tr, mr, inc, dec, sl, sp
Colores: hex string si hay color detectado, null si no.
round: 0=centro, 1=primera vuelta, etc.
Si es ilegible, generá un granny square clásico 9x9 con 4 vueltas.`
            }
          ]
        }]
      })
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('Anthropic error:', response.status, err)
      return NextResponse.json(fallback())
    }

    const data = await response.json()
    const text = (data.content ?? []).map((b: {type:string;text?:string}) => b.text ?? '').join('')
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return NextResponse.json(fallback())

    try {
      return NextResponse.json(JSON.parse(match[0]))
    } catch {
      return NextResponse.json(fallback())
    }
  } catch (err) {
    console.error('Route error:', err)
    return NextResponse.json(fallback())
  }
}

function fallback() {
  const size = 9
  const layout = [
    ['ch','dc','dc','ch','dc','dc','ch','dc','ch'],
    ['dc','sp','sp','sp','sp','sp','sp','sp','dc'],
    ['dc','sp','dc','dc','ch','dc','dc','sp','dc'],
    ['ch','sp','dc','sp','sp','sp','dc','sp','ch'],
    ['dc','sp','ch','sp','mr','sp','ch','sp','dc'],
    ['ch','sp','dc','sp','sp','sp','dc','sp','ch'],
    ['dc','sp','dc','dc','ch','dc','dc','sp','dc'],
    ['dc','sp','sp','sp','sp','sp','sp','sp','dc'],
    ['ch','dc','dc','ch','dc','dc','ch','dc','ch'],
  ]
  const colors: Record<number, string|null> = { 0: null, 1: '#c4622d', 2: '#2d6e3e', 3: '#8b6914' }
  const stitches = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const t = layout[r]?.[c] || 'sp'
      const dist = Math.max(Math.abs(r-4), Math.abs(c-4))
      const round = t === 'mr' ? 0 : dist <= 1 ? 1 : dist <= 2 ? 2 : 3
      stitches.push({ row: r, col: c, type: t, round, color: colors[round] ?? null })
    }
  }
  return { title: 'Granny Square', rows: size, cols: size, rounds: 4, stitches }
}
