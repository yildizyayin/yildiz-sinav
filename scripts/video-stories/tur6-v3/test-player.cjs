// Test branch state machine without requiring a browser. Actual browser playback still needs final integration QA.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');const story=require('./story.json');
class El{
 constructor(){this.hidden=true;this.children=[];this.listeners={};this.textContent='';this.duration=186;this.currentTime=0;this.src='';this.controls=true;}
 addEventListener(ev,fn,opt){(this.listeners[ev]||=[]).push({fn,once:opt?.once});}
 dispatch(ev){let list=[...(this.listeners[ev]||[])];this.listeners[ev]=(this.listeners[ev]||[]).filter(x=>!x.once);list.forEach(x=>x.fn());}
 append(x){this.children.push(x)} replaceChildren(){this.children=[]}querySelectorAll(){return this.children}get firstElementChild(){return this.children[0]}focus(){}pause(){this.paused=true}play(){this.paused=false;return Promise.resolve()}load(){this.duration=this.src==='main.mp4'?186:18;}
}
(async()=>{
 const nodes={}; const get=id=>nodes[id]??=new El(); const doc={getElementById:get,createElement:()=>new El()};
 const html=fs.readFileSync(path.join(__dirname,'player.html'),'utf8'); const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
 const fetch=async name=>name==='story.json'?{ok:true,json:async()=>story}:{ok:true,json:async()=>({main:{map:{50:54,115:120}}})};
 await vm.runInNewContext(script,{document:doc,fetch,console});
 const v=get('video'),q=get('question'),opts=get('options');
 get('start').onclick();v.dispatch('loadedmetadata');
 v.currentTime=54;v.dispatch('timeupdate');assert.equal(q.hidden,false);assert.equal(v.paused,true);
 opts.children[0].onclick();assert.equal(v.src,'remedy1.mp4');v.dispatch('loadedmetadata');v.dispatch('ended');v.dispatch('loadedmetadata');assert.equal(q.hidden,false);
 opts.children[1].onclick();assert.equal(q.hidden,true);assert.match(get('count').textContent,/1 \/ 2/);
 v.currentTime=106;v.dispatch('timeupdate');assert.equal(get('feedback').hidden,false);assert.equal(v.paused,false);get('fbgood').onclick();assert.equal(get('feedback').hidden,true);v.currentTime=107;v.dispatch('timeupdate');assert.equal(get('feedback').hidden,true);
 v.currentTime=120;v.dispatch('timeupdate');assert.equal(q.hidden,false);opts.children[1].onclick();assert.equal(v.src,'remedy2.mp4');v.dispatch('loadedmetadata');v.dispatch('ended');v.dispatch('loadedmetadata');assert.equal(q.hidden,false);
 opts.children[0].onclick();assert.equal(q.hidden,true);assert.match(get('count').textContent,/2 \/ 2/);v.dispatch('ended');assert.equal(get('state').textContent,'Bölüm tamamlandı!');
 console.log('PASS: mapped cue times, both wrong paths, retry, correct continuation and completion');
})().catch(e=>{console.error(e);process.exit(1)});
