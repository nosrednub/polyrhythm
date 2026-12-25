// The manual: README.md at the repository root is its front page, docs/guide its pages and docs/screenshots its pictures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {basename,dirname,join,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../',import.meta.url)),guide=join(root,'docs/guide'),shots=join(root,'docs/screenshots')
const front=join(root,'README.md'),pages=readdirSync(guide).filter(f=>f.endsWith('.md')).map(f=>join(guide,f))
const manual=[front,join(root,'resonance-desktop/README.md'),...pages]
const read=f=>readFileSync(f,'utf8'),name=f=>relative(root,f)
// What GitHub shows as text rather than code.
const prose=md=>md.replace(/^(```|~~~).*?^\1/gms,'').replace(/`[^`\n]*`/g,'')
const targets=md=>[...prose(md).matchAll(/\]\(([^)\s]+)\)|(?:href|src)="([^"]+)"/g)].map(m=>m[1]??m[2])
const local=to=>!/^[a-z][a-z0-9+.-]*:/i.test(to)
// GitHub's heading anchors: lower case, punctuation dropped, spaces to hyphens, a repeat numbered.
const anchors=md=>{
  const seen=new Map()
  return new Set([...md.replace(/^(```|~~~).*?^\1/gms,'').matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)].map(([,h])=>{
    const slug=h.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').toLowerCase().replace(/[^\p{L}\p{N}\p{M}_\- ]/gu,'').replace(/ /g,'-')
    const n=seen.get(slug)??0
    seen.set(slug,n+1)
    return n?slug+'-'+n:slug
  }))
}
// A Mac finds readme.md for README.md; GitHub does not. So every step of a path is compared as it is written.
const exact=path=>{
  if(!existsSync(path))return false
  for(let at=path;at.length>root.length;at=dirname(at))if(!readdirSync(dirname(at)).includes(basename(at)))return false
  return true
}
// Pages in reading order: the contents table of the front page.
const contents=[...read(front).matchAll(/^\| \[([^\]]+)\]\(docs\/guide\/([^)#]+)\)/gm)].map(m=>({title:m[1],file:m[2]}))

test('manual: every relative link, anchor and picture resolves',()=>{
  const bad=[]
  for(const file of manual)for(const to of targets(read(file)).filter(local)){
    const [path,anchor]=to.split('#'),at=path?resolve(dirname(file),decodeURIComponent(path)):file
    if(!at.startsWith(root)||!exact(at))bad.push(name(file)+': '+to+' does not exist')
    else if(anchor!==undefined&&at.endsWith('.md')&&!anchors(read(at)).has(decodeURIComponent(anchor)))bad.push(name(file)+': no heading for '+to)
  }
  assert.deepEqual(bad,[])
})
test('manual: README.md lists every page once, and each page leads back, to the one before and to the next',()=>{
  assert.deepEqual(contents.map(p=>p.file).sort(),pages.map(f=>basename(f)).sort(),'the contents table in README.md lists every page of docs/guide once')
  contents.forEach(({title,file},i)=>{
    const lines=read(join(guide,file)).trimEnd().split('\n'),before=contents[i-1],after=contents[i+1]
    const link=p=>'['+p.title+']('+p.file+')'
    assert.equal(lines[0],'[Back to the contents](../../README.md#the-manual)',file+': first line')
    assert.equal(lines.find(l=>l.startsWith('# ')),'# '+title,file+': the title is the one in README.md')
    assert.equal(lines.at(-1),[before&&'Previous: '+link(before),'[Contents](../../README.md#the-manual)',after&&'Next: '+link(after)].filter(Boolean).join(' · '),file+': last line')
  })
})
test('manual: every picture is used, small, sized on the page and described',()=>{
  const used=new Set()
  for(const file of [front,...pages])for(const [tag] of prose(read(file)).matchAll(/<img [^>]*>|!\[[^\]]*\]\([^)]*\)/g)){
    const [,src]=/src="([^"]+)"/.exec(tag)??[]
    assert.ok(src,name(file)+': write pictures as <img src width alt>, so they stay small: '+tag)
    assert.ok(+(/width="(\d+)"/.exec(tag)?.[1]??1e9)<=720,name(file)+': a width of 720 or less on '+tag)
    assert.ok((/alt="([^"]*)"/.exec(tag)?.[1]??'').length>10,name(file)+': alt text on '+tag)
    used.add(basename(src))
  }
  // GitHub's text column is about 830 px wide, and each cell of a table adds 27 to its picture.
  for(const file of pages)for(const [row] of read(file).matchAll(/<tr>.*?<\/tr>/gs)){
    const widths=[...row.matchAll(/<img [^>]*width="(\d+)"/g)].map(m=>+m[1]+27),wide=widths.reduce((a,b)=>a+b,1)
    assert.ok(wide<=830,name(file)+': a row of pictures is '+wide+' px wide, over 830: '+row.slice(0,120))
    if(row.includes('width="50%"'))assert.ok(Math.max(...widths)<=415,name(file)+': a picture is wider than its half of the row: '+row.slice(0,120))
  }
  const files=readdirSync(shots).filter(f=>!f.startsWith('.'))
  assert.deepEqual(files.filter(f=>!used.has(f)),[],'no page uses these: remove them, or their shot in scripts/screenshots.mjs')
  for(const f of files)assert.ok(statSync(join(shots,f)).size<=200*1024,f+' is over 200 KB')
  const script=read(join(root,'resonance-desktop/scripts/screenshots.mjs'))
  for(const f of files)assert.ok(script.includes("'"+basename(f,'.jpg')+"':"),f+' has no shot in scripts/screenshots.mjs')
})
test('manual: every feature in docs/FEATURES.md names the guide page that covers it',()=>{
  const blocks=read(join(root,'docs/FEATURES.md')).split(/^### /m).slice(1).filter(b=>/^[A-Z0-9-]+ · /.test(b)),missing=[]
  assert.ok(blocks.length>150,'the feature blocks were read')
  for(const b of blocks){
    const id=b.split(' ')[0],lines=[...b.matchAll(/^- guide: (.*)$/gm)].map(m=>m[1])
    if(lines.length!==1)missing.push(id+': add one line, - guide: <page>.md, for the page of docs/guide that covers it')
    else for(const page of lines[0].split(', '))if(!existsSync(join(guide,page)))missing.push(id+': docs/guide/'+page+' does not exist')
  }
  assert.deepEqual(missing,[])
})
