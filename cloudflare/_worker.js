const source = 'https://jokacro22.github.io/Skener/'
const files = new Set(['/', '/index.html', '/static.js', '/scanner.js', '/catalog-worker.js', '/locations.json', '/ZXING-LICENSE.txt', '/WASM-LICENSE.txt'])

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (!files.has(path)) return new Response('Nije pronađeno', {status: 404})
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status: 405})
    const page = path === '/' || path === '/index.html'
    const upstream = await fetch(source + (page ? '' : path.slice(1)), {redirect:'error'})
    if (!upstream.ok) return new Response('Pokušaj ponovno za nekoliko minuta.', {status: 503})
    const headers = new Headers({
      'Content-Type': upstream.headers.get('Content-Type'),
      'Cache-Control': page ? 'no-cache' : 'public, max-age=300',
      'Referrer-Policy': 'no-referrer'
    })
    // Fetch catalog shards directly so a full search does not use 128 Worker calls.
    const body = page ? (await upstream.text()).replace('const priceRoot="./', 'const priceRoot="'+source) : upstream.body
    return new Response(request.method === 'HEAD' ? null : body, {headers})
  }
}
