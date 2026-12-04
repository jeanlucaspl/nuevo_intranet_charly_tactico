import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const dni = req.nextUrl.searchParams.get('dni')

  if (!dni || !/^\d{8}$/.test(dni)) {
    return NextResponse.json({ error: 'DNI inválido' }, { status: 400 })
  }

  // ── Cloudflare Worker (principal) ─────────────────────────────────────────
  const cfWorkerUrl = process.env.CF_DNI_WORKER_URL ?? 'https://madera-labrada-dni.jeanlucaspl-2015.workers.dev'
  try {
    const r = await fetch(`${cfWorkerUrl}?dni=${dni}`, { signal: AbortSignal.timeout(8000) })
    const data = await r.json()
    if (r.ok) return NextResponse.json(data, { status: 200 })
  } catch { /* worker no disponible */ }

  // ── apis.net.pe (secundario) ──────────────────────────────────────────────
  const apiToken = process.env.APIS_NET_PE_TOKEN
  if (apiToken) {
    try {
      const r = await fetch(`https://api.apis.net.pe/v2/reniec/dni?numero=${dni}`, {
        headers: { Authorization: `Bearer ${apiToken}` },
        signal: AbortSignal.timeout(8000),
      })
      if (r.ok) {
        const data = await r.json() as { nombres?: string; apellidoPaterno?: string; apellidoMaterno?: string }
        return NextResponse.json({
          dni,
          nombres:          data.nombres ?? '',
          apellido_paterno: data.apellidoPaterno ?? '',
          apellido_materno: data.apellidoMaterno ?? '',
        })
      }
    } catch { /* caer al fallback */ }
  }

  // ── Fallback: eldni.com ────────────────────────────────────────────────────
  const headers: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'es-PE,es;q=0.9',
  }

  try {
    const r1 = await fetch('https://eldni.com/pe/buscar-datos-por-dni', { headers, redirect: 'follow' })
    if (!r1.ok) return NextResponse.json({ error: 'DNI no encontrado' }, { status: 404 })

    const html1 = await r1.text()
    const tokenMatch = html1.match(/name="_token"\s+value="([^"]+)"/)
    if (!tokenMatch) return NextResponse.json({ error: 'Error consultando DNI' }, { status: 502 })

    const token = tokenMatch[1]
    let cookieStr = ''
    if (typeof r1.headers.getSetCookie === 'function') {
      cookieStr = r1.headers.getSetCookie().map((c: string) => c.split(';')[0]).join('; ')
    } else {
      cookieStr = (r1.headers.get('set-cookie') ?? '').split(',').map(c => c.trim().split(';')[0]).join('; ')
    }

    const r2 = await fetch('https://eldni.com/pe/buscar-datos-por-dni', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', 'Cookie': cookieStr, 'Referer': 'https://eldni.com/pe/buscar-datos-por-dni', 'Origin': 'https://eldni.com' },
      body: new URLSearchParams({ _token: token, dni }).toString(),
      redirect: 'follow',
    })

    const html2 = await r2.text()
    const tds = [...html2.matchAll(/<td[^>]*>\s*([\s\S]*?)\s*<\/td>/gi)]
    if (tds.length < 4) return NextResponse.json({ error: 'DNI no encontrado' }, { status: 404 })

    const strip = (s: string) => s.replace(/<[^>]+>/g, '').trim()
    return NextResponse.json({
      dni,
      nombres:          strip(tds[1][1]),
      apellido_paterno: strip(tds[2][1]),
      apellido_materno: strip(tds[3][1]),
    })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
