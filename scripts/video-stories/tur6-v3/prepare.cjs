const fs=require('fs'),path=require('path');
const dir=__dirname, repo=path.join(dir,'..');
const story=JSON.parse(fs.readFileSync(path.join(dir,'story.json'),'utf8'));
const original=process.env.ANUNEX_RENDER_BASE||path.join(repo,'tur-sitkom1-render.html');
const html=fs.readFileSync(original,'utf8');
if(!html.includes('function student(')||!html.includes('window.drawV'))throw Error('ANUNEX original renderer missing or incompatible');
const images=Object.fromEntries(['studio','cast'].map(k=>[k,'data:image/webp;base64,'+fs.readFileSync(path.join(dir,'assets',k+'.webp')).toString('base64')]));
const artCode='window.V3_ART={};const artReady=Promise.all(Object.entries('+JSON.stringify(images)+').map(([k,src])=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>{window.V3_ART[k]=im;res()};im.onerror=rej;im.src=src})));window.ready=Promise.all([window.ready,artReady]);';
const code=fs.readFileSync(path.join(dir,'episode.js'),'utf8')+'\n'+artCode+'\n'+fs.readFileSync(path.join(dir,'director.js'),'utf8');
const sfxDir=path.join(repo,'sfx');fs.mkdirSync(sfxDir,{recursive:true});for(const f of ['t6-audience-short.wav','t6-audience-soft.wav'])fs.copyFileSync(path.join(dir,'assets',f),path.join(sfxDir,f));
const renderer=html.replace('</script></body></html>','\n'+code+'\n</script></body></html>');
if(!renderer.includes(code))throw Error('Could not inject extension');
const out=process.env.ANUNEX_RENDER_OUT||path.join(repo,'tur6-01-generated-render.html');
fs.writeFileSync(out,renderer);
const spec={story:'tur6-01',scenes:{},cueTimes:{}};
for(const s of story.scenes){
 spec.scenes[s.id]=s.lines.map(([a,b,who,line])=>({at:[a,b],lines:[[who,line]]}));
 spec.cueTimes[s.id]=(s.questions||[]).map(q=>q.time);
}
fs.writeFileSync(path.join(dir,'voice.json'),JSON.stringify(spec,null,2)+'\n');
let tsv='file\tspeaker\ttext\n';
for(const s of story.scenes)s.lines.forEach((l,i)=>tsv+=`${s.id}-${i}-0.wav\t${l[2]}\t${l[3]}\n`);
fs.writeFileSync(path.join(dir,'voice-lines.tsv'),tsv);
console.log(out);
