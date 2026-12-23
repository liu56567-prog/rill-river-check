const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const pad = n => String(n).padStart(2,'0')

function diagram(board) {
  if (board.wet > 400) return '<p>Large board. See the route list below.</p>'
  const points = new Map()
  const groups = [board.path, ...board.loops]
  let cols = 0, rows = 0, top = Infinity, left = Infinity
  for (const route of groups) {
    for (const name of route) {
      const [,r,c] = /^r(\d+)c(\d+)$/.exec(name).map(Number)
      cols = Math.max(cols,c)
      rows = Math.max(rows,r)
      top = Math.min(top,r)
      left = Math.min(left,c)
      points.set(name, [c*48-24,r*48-24])
    }
  }
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
    board.path.length+' reachable tiles, '+board.loops.length+' detached loop'+(board.loops.length===1?'':'s')+
    '" viewBox="'+[(left-1)*48-6,(top-1)*48-6,(cols-left+1)*48+12,(rows-top+1)*48+12].join(' ')+'">'
  for (const [tile,[x,y]] of points) {
    svg += '<rect x="'+(x-22)+'" y="'+(y-22)+'" width="44" height="44" rx="6" fill="#fffdf4"><title>'+tile+'</title></rect>'
  }
  for (const [i,names] of groups.entries()) {
    const pts = names.map(n => points.get(n))
    const color = i ? '#c44c29' : '#08746a'
    if (i) pts.push(pts[0])
    svg += '<polyline fill="none" stroke="'+color+'" stroke-width="9" stroke-linejoin="round" points="'+pts.join(' ')+'"/>'
    for (let k=1;k<pts.length;k++) {
      const [x,y] = pts[k-1], [u,v] = pts[k]
      const angle = u>x ? 0 : u<x ? 180 : v>y ? 90 : -90
      svg += '<path transform="translate('+(x+u)/2+' '+(y+v)/2+') rotate('+angle+')" d="M-3 -3 2 0 -3 3" stroke="white" stroke-width="1.8" fill="none"/>'
    }
    if (!i) {
      const [x,y]=pts[0], [u,v]=pts.at(-1)
      svg += '<circle cx="'+x+'" cy="'+y+'" r="7" fill="white" stroke="#064c45" stroke-width="4"/>'
      svg += '<path transform="translate('+u+' '+v+')" d="M0 6V-15l12 4-12 5" fill="#f6bd52" stroke="#102e2c" stroke-width="2.5"/>'
    }
  }
  return svg+'</svg>'
}

function detail(board,gate) {
  const start = '<article><header><span>'+pad(board.id)+'</span><h2>'+esc(board.name)+'</h2></header>'
  if (board.error) return start+'<p class="bad">Invalid input</p><p>'+esc(board.error)+'</p></article>'
  const {decisions:d, loops, path, wet} = board
  const label = d[gate] ? 'Pass' : 'Fail'
  const routes = [path,...loops].map((a,k) => '<p><b>'+(k?'Loop '+k:'Spring')+
    '</b><br>'+a.join(' → ')+(k?' → '+a[0]:'')+'</p>').join('')
  const mode = m => '<div><small>'+m+'</small><b class="'+(d[m]?'good':'bad')+'">'+(d[m]?'Pass':'Fail')+'</b></div>'
  return start + '<figure>'+diagram(board)+'</figure><div class="result"><b>'+path.length+' / '+wet+' reachable</b>'+
    '<span class="'+(loops.length?'bad':'good')+'">'+(loops.length ? loops.length+' detached loop'+(loops.length===1?'':'s') : 'All connected')+'</span></div>'+
    '<div class="modes">'+mode('drainage')+mode('scenery')+'</div>'+
    '<details><summary>Inspect route &amp; board digest</summary><p>'+label+' under '+gate+'</p>'+routes+
    '<small>Board SHA-256</small><code>'+board.sha256+'</code></details></article>'
}

const css = `
*{box-sizing:border-box}body{margin:0;background:#f5f2e9;color:#153b36;font:16px/1.45 system-ui,sans-serif}
main{margin:auto;max-width:1180px;padding:36px 32px}h1,h2,p,figure{margin:0}
.hero{background:#113e38;color:#fff9ea;border-radius:22px;padding:32px 38px}
.mast,.result,header,.modes,.stats{display:flex;align-items:center;gap:12px}
.mast,.result{justify-content:space-between}.mast{color:#a8e2d3}
small,.mast,header span{font-size:.75rem;letter-spacing:.105em;text-transform:uppercase;font-weight:700}
h1{font:normal clamp(2rem,4vw,3.6rem)/1.12 Georgia,serif;margin:16px 0 10px}
.hero p{color:#d0e6de;max-width:46em}.stats{gap:24px;flex-wrap:wrap;margin-top:23px;border-top:1px solid #48716b;padding-top:18px}
.stats b{margin-right:4px;font-size:1.25rem;color:#ffce73;font-variant-numeric:tabular-nums}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));align-items:start;gap:17px;margin:22px 0}
article,footer{border-radius:16px;border:1px solid #d8ddd0;background:#fffdf7;padding:19px;overflow-wrap:anywhere}
header span{background:#e3ede7;padding:5px 8px;border-radius:6px}h2{font-size:1.2rem}
figure{display:grid;place-items:center;height:218px;background:#e4eddf;margin:16px 0;border-radius:11px;padding:12px}
svg{height:194px;max-width:100%;width:100%}.result{font-size:.87rem;gap:6px}.bad{color:#aa351a}.good{color:#006557}
.modes{margin:15px 0;border-block:1px solid #d8ddd0;padding:12px 0}.modes div{flex:1;display:grid}
.modes div+div{border-left:1px solid #d8ddd0;padding-left:16px}.modes b{font-size:1.25rem}
small{color:#4c6760}summary{cursor:pointer;font-size:.88rem;font-weight:650}summary:focus-visible{outline:3px solid #c44c29}
details p,footer p,article>p{margin:10px 0}code{display:block;font-size:.8rem;word-break:break-all;margin-top:4px}
footer{background:transparent}footer details{margin-top:12px}footer p{font-size:.9rem;max-width:74ch}
@media(max-width:680px){main{padding:14px}.hero{padding:20px}.stats{gap:12px}.mast{flex-wrap:wrap}}
@media print{body{background:white}main{padding:0}.hero{background:white;color:black;border:1px solid}.hero p,.mast,.stats b{color:black}article{break-inside:avoid}}
`

export function render(report) {
  const { gate, boards, summary:s, policies } = report
  const note = s.changed === 1 ? '1 board changes verdict' : s.changed+' boards change verdict'
  const proof = policies.map(p=>'<details><summary>'+esc(p.mode)+' · coverage '+esc(p.coverage)+'</summary>'+
    '<p>Rule object</p><code>'+esc(p.ruleObject)+'</code><p>Receipt bundle</p><code>'+esc(p.bundle)+'</code></details>').join('')
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Rill · River review</title><style>'+css+'</style><main><div class="hero"><div class="mast"><span>Rill / River review</span><span>Gate · '+gate+
    '</span></div><h1>'+note+' between rules.</h1><p>Follow the green arrows from the spring to the flag. Orange loops have no way in. A playable river must connect every wet tile. Scenery can keep those loops.</p>'+
    '<div class="stats"><span><b>'+s.total+'</b> board'+(s.total===1?'':'s')+'</span><span><b>'+s.passed+'</b> passed</span><span><b>'+s.failed+
    '</b> failed</span><span><b>'+s.invalid+'</b> invalid</span></div></div><div class="grid">'+boards.map(b=>detail(b,gate)).join('')+
    '</div><footer><h2>Evidence for both rules</h2><p>Knolo verified both retrieval receipts when this report was built. Rill computed the routes locally. Rebuild with the pinned pack to check this snapshot.</p>'+
    proof+'</footer></main></html>'
}
