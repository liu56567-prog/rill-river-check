const deltas = {N:[-1,0,'S'], E:[0,1,'W'], S:[1,0,'N'], W:[0,-1,'E']}
const key = (r,c) => 'r'+(r+1)+'c'+(c+1)

export function trace(text,coverage) {
  if(!['all','source'].includes(coverage)) throw Error('Unknown coverage')
  const grid=text.trim().split(/\r?\n/).map(row=>row.trim().split(/\s+/))
  const width=grid[0].length
  const links=new Map()
  let spring, mouth
  for(const [r,row] of grid.entries()){
    if(row.length!==width) throw Error('Ragged row '+(r+1))
    for(const [c,tile] of row.entries()){
      if(tile==='..') continue
      const here=key(r,c)
      if(!/^[+NESW][NESW-]$/.test(tile)||tile[0]===tile[1]||tile==='+-')
        throw Error('Invalid tile at '+here)
      if(tile[0]==='+'){
        if(spring) throw Error('Extra spring at '+here)
        spring=here
      }
      if(tile[1]==='-'){
        if(mouth) throw Error('Extra mouth at '+here)
        mouth=here
      }
      links.set(here,null)
      for(let slot=0;slot<2;slot++){
        const d=tile[slot]
        if(d==='+'||d==='-') continue
        const [dr,dc,other]=deltas[d]
        const neighbor=grid[r+dr]?.[c+dc]
        if(neighbor?.[1-slot]!==other)
          throw Error(here+' '+d+' needs '+other+' '+(slot?'inlet':'outlet')+' on its neighbor')
        if(slot) links.set(here,key(r+dr,c+dc))
      }
    }
  }
  if(!spring || !mouth) throw Error('Missing spring or mouth')
  // Once all inlets and outlets match, each residual component is a cycle.
  const unseen=new Set(links.keys())
  function walk(at,end){
    const route=[]
    while(unseen.delete(at)){
      route.push(at)
      at=links.get(at)
    }
    if(at!==end) throw Error('Unexpected route termination')
    return route
  }
  const path=walk(spring,null)
  const loops=[]
  for(const at of unseen) loops.push(walk(at,at))
  return {pass:coverage==='source'||!loops.length,wet:links.size,path,loops}
}
