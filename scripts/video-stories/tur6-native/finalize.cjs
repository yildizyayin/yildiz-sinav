const fs=require('fs'),path=require('path');
const dir=__dirname, out=path.resolve(process.argv[2]||'');
if(!process.argv[2])throw Error('Usage: node finalize.cjs <render-output-dir>');
const story=require('./story.json');const timing=JSON.parse(fs.readFileSync(path.join(out,'timing.json'),'utf8'));
for(const s of story.scenes){
 const v=path.join(out,s.id+'.mp4');if(!fs.existsSync(v)||fs.statSync(v).size<1024)throw Error('Missing video '+v);
 if(!timing[s.id]||!(timing[s.id].duration>0))throw Error('Missing timing '+s.id);
 for(const q of s.questions||[]){if(!Number.isFinite(timing[s.id].map[q.time]))throw Error('Unmapped cue '+q.id);}
}
fs.copyFileSync(path.join(dir,'player.html'),path.join(out,'index.html'));
fs.copyFileSync(path.join(dir,'story.json'),path.join(out,'story.json'));
console.log('Playable episode package prepared at',out);
