// Run on the Pages checkout only. Read the same catalog and selection rule as the Hub.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync('index.html', 'utf8');
const catalog = source.match(/^const MECH\s*=\s*\[[\s\S]*?^\];/m);
const latest = source.match(/^function latestIdx\(v\)\{[\s\S]*?^\}/m);
if (!catalog || !latest) throw Error('Cannot read Hub catalog or latestIdx');
const links = vm.runInNewContext(catalog[0]+'\n'+latest[0]+
  "\nMECH.filter(m=>m.col==='play').map(m=>m.v[latestIdx(m.v)][0])", {}, {timeout: 2000});
if (!links.length) throw Error('Empty Playables catalog');
const seen = new Set();
const root = process.argv[2] || '.';
for (const link of links) {
  const match = /^([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+\.html)(\?[^<>#]*)?$/.exec(link);
  if (!match) throw Error('Unexpected Playable URL: '+link);
  const [,dir,file,query=''] = match;
  if (seen.has(dir)) throw Error('Two Playables share '+dir);
  seen.add(dir);
  if (!fs.statSync(dir+'/'+file).isFile()) throw Error('Missing '+link);
  if (file === 'index.html') continue;
  const target = JSON.stringify(file+query);
  const name = dir+'/index.html';
  const legacy = fs.existsSync(name);
  const guard = legacy ? "if (location.pathname.endsWith('/')) " : "";
  const redirect = `<script>
${guard}{
  const next = new URL(${target},location.href);
  const params = new URLSearchParams(location.search);
  for (const [k,v] of next.searchParams) if (!params.has(k)) params.set(k,v);
  next.search = params;
  next.hash = location.hash;
  location.replace(next.href);
}
</script>`;
  let html;
  if (legacy) {
    // Mow & Bake v2 is still linked explicitly as frogspizza/index.html.
    // Keep that document intact when opened directly or in the desktop viewer.
    const original = fs.readFileSync(name,'utf8');
    if (!/<head\b[^>]*>/i.test(original)) throw Error('Missing head in '+name);
    html = original.replace(/<head\b[^>]*>/i, head=>head+redirect);
  } else {
    html = '<!doctype html><meta charset="utf-8"><title>Frogs Kitchen</title>'+
      redirect+
      '<a href="'+file+'">Play</a>';
  }
  fs.mkdirSync(path.join(root,dir),{recursive:true});
  fs.writeFileSync(path.join(root,name),html);
  console.log(dir+'/ -> '+file+query);
}
