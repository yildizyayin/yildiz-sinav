// Modern ANUNEX visual director; retains all original dialogue and cue points.
(()=>{
 const {studio:room,cast:sheet}=window.V3_ART;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const C={K:{sx:115,w:320,x:365,anchor:230,eyes:[[214,94],[251,93]],mouth:[233,117],skin:'#f4ae76',name:'Kaan'},E:{sx:565,w:320,x:640,anchor:663,eyes:[[660,99],[697,96]],mouth:[680,122],skin:'#f5b184',name:'Ela'},A:{sx:980,w:320,x:963,anchor:1102,eyes:[[1093,89],[1130,86]],mouth:[1112,110],skin:'#f0ae79',name:'Ali'},Q:{sx:1415,w:250,x:1100,anchor:1510,eyes:[],mouth:[1498,309],skin:'#656876',name:'Kuantum'}};
 const oldMain=S.main.draw,oldRem1=S.remedy1.draw,oldRem2=S.remedy2.draw;
 function text3(s,x,y,size=28,col='#fff',align='center'){txt(s,x,y,size,col,F.heavy,align);}
 function box(x,y,w,h,c,r=16){g.fillStyle=c;rr(x,y,w,h,r);g.fill();}
 function face(a,t,active,row,shock){
  if(a===C.Q)return;
  // The original faces remain unchanged except for the very small animated mouth/eyelid shapes.
  let [x,y]=a.mouth,dy=row?0:0;
  if(active||shock){let v=shock&&!active?.85:.13+.87*Math.abs(Math.sin(t*18.7)*Math.sin(t*7.1+.5));g.fillStyle=a.skin;g.beginPath();g.ellipse(x,y+dy,14,9,0,0,7);g.fill();g.fillStyle='#622c31';g.beginPath();g.ellipse(x,y+dy+1,10,2+7*v,0,0,7);g.fill();if(v>.46){g.fillStyle='#fff8e7';g.fillRect(x-7,y-4,14,3);g.fillStyle='#e48783';g.beginPath();g.ellipse(x,y+5,5,2,0,0,7);g.fill();}}
  const blink=Math.pow(Math.max(0,Math.cos(t*1.63+a.x*.012)),180);if(blink>.55&&row===0){for(const [ex,ey] of a.eyes){g.fillStyle=a.skin;g.beginPath();g.ellipse(ex,ey,8,9,0,0,7);g.fill();g.strokeStyle='#45312c';g.lineWidth=2;g.beginPath();g.moveTo(ex-6,ey);g.quadraticCurveTo(ex,ey+3,ex+6,ey);g.stroke();}}
 }
 function character(k,t,o={}){
 const a=C[k],active=window.CAP?.who===k,cat=k==='Q',shock=!!o.shock;
 const s=cat?.77:.91, x=o.x??a.x,y=o.y??(cat?668:664),walk=o.walk||0;
 const bob=walk?Math.abs(Math.sin(t*10))*9:Math.sin(t*2.3+a.x)*1.7,breath=active?Math.sin(t*5)*.008:Math.sin(t*2+a.x)*.004;
 const angle=(o.lean||0)+(active?Math.sin(t*3.7)*.018:Math.sin(t*1.9+a.x)*.009);
 const row=o.pose===1?1:o.pose===0?0:((active&&k!=='Q')?1:0);
 g.save();g.fillStyle='rgba(40,22,16,.20)';g.beginPath();g.ellipse(x,y+2,cat?60:81,10,0,0,7);g.fill();
 g.translate(x,y-bob-(o.jump||0));g.rotate(angle);g.scale(s*(1+breath),s*(1-breath));
 g.translate(-a.anchor,-437);
 // Approved second key pose has a different stance, so use it only on a planned cut or expressive beat.
 g.drawImage(sheet,a.sx,row*443,a.w,443,a.sx,0,a.w,443);
 if(!cat)face(a,t,active,row,shock);
 g.restore();
 }
 function monitor(t,wrong=false){g.save();g.translate(0,0);g.fillStyle='#1d2937';g.fillRect(610,244,148,56);g.strokeStyle=wrong?'#ff8b60':'#53efb6';g.lineWidth=2;g.beginPath();for(let x=0;x<148;x++){let y=272+Math.sin(x*.37+t*11)*Math.cos(x*.13-t*4)*(wrong?21:11);x?g.lineTo(610+x,y):g.moveTo(610+x,y)}g.stroke();g.restore();}
 function stage(t,mode='normal',o={}){
 g.drawImage(room,0,0,W,H);monitor(t,mode==='wrong');
 const walking=t>=12&&t<15, ax=walking?lerp(1370,963,smooth((t-12)/2.3)):963;
 character('K',t,{pose:o.poseK??0,lean:mode==='wrong'?-.08:0});
 character('E',t,{pose:o.poseE??0,lean:mode==='wrong'?.06:0});
 character('A',t,{x:ax,walk:walking?1:0,pose:o.poseA??0,shock:mode==='wrong',lean:mode==='wrong'?-.11:0});
 if(t>12||o.cat){const sleep=t>=94&&t<99, jump=t>=165.5&&t<169?Math.abs(Math.sin((t-165.5)*4))*50:0;character('Q',t,{x:sleep?1060:1139+Math.sin(t*.8)*20,y:sleep?675:670,pose:sleep?1:0,jump,lean:sleep?-.1:0});if(sleep){text3('z',1130,503+Math.sin(t*2)*4,30,'#fef0cd');text3('Z',1158,478+Math.sin(t*2)*4,36,'#fef0cd');}}
 }
 function cam(t,center,z,cy=410,mode='normal',o={}){
  const cx=Math.max(640/z,Math.min(1280-640/z,center));
  cy=Math.max(360/z,Math.min(720-360/z,cy));
  camera(t,()=>stage(t,mode,o),{zoom:z,cx,cy});
 }
 function interview(t,k,pose=0){let a=C[k],z=1.57+.055*Math.sin(t*.27);let o={};o['pose'+k]=pose;cam(t,a.x,z,399,'normal',o);}
 function insert(t,wrong=false){
  // Physical prop insert, not a floating computer menu.
  camera(t,()=>{g.drawImage(room,0,0,W,H);monitor(t,wrong);},{zoom:2.8,cx:742,cy:350});
  g.save();g.translate(640,423);g.rotate(-.06);g.shadowColor='#0007';g.shadowBlur=24;box(-225,-95,450,203,'#222b36',25);g.shadowBlur=0;
  box(-194,-67,388,55,'#121b29',10);text3(wrong?'MAÇ SONU':'KAYIT SEÇ',0,-41,26,wrong?'#ffb68b':'#a8f4da');g.fillStyle=wrong?'#e27355':'#74dba3';g.beginPath();g.arc(93,51,36,0,7);g.fill();text3('▶',94,52,31,'#162f31');for(let k=0;k<4;k++){box(-180+k*45,5,29,72,'#485969',5);box(-179+k*45,13+(k%3)*12,28,9,'#e0e6e9',4);}
  let a=smooth((t-23)/2.1);g.translate(240-158*a,150-91*a);g.rotate(-.49);box(-35,-5,70,190,'#e8791d',20);g.fillStyle='#edb47e';g.beginPath();g.ellipse(0,-18,30,39,0,0,7);g.fill();box(-6,-79,17,61,'#edb47e',8);g.restore();
 }
 function edition(t,mode,selected=-1){
  // Presenter beside a legible physical archive board. 
  g.drawImage(room,0,0,W,H);g.fillStyle='#0003';g.fillRect(0,0,W,H);
  let k=['K','E','A'].includes(window.CAP?.who)?window.CAP.who:'E';
  character(k,t,{x:228,y:670,pose:0});
  box(400,66,818,525,'#253646',22);box(414,79,790,499,'#f7ead8',14);
  text3(mode==='duration'?'KAYIT SÜRELERİ':'RADYO KAYIT ARŞİVİ',808,122,32,'#203b4d');
  const entries=mode==='duration'?[['Konu özeti','02:00'],['Uzun söyleşi','40:00'],['Komik kedi videosu','00:30']]:[['Maç Sonu','08:24'],['Türkçenin Zenginliği','02:00'],['Kuantum’un Günü','01:10']];
  entries.forEach(([title,d],i)=>{let y=165+i*120;box(451,y,711,100,i===selected?'#c5e8c9':'#e7dacc',13);text3(title,487,y+38,27,'#253b4a','left');text3(d,1124,y+60,25,'#375869','right');if(i===selected)text3('✓',1139,y+24,27,'#23744c');});
 }
 function title(t){stage(0,'normal',{cat:true});g.fillStyle='rgba(8,24,38,.35)';g.fillRect(0,0,W,H);let q=smooth(t/.7);g.save();g.translate(640,116-40*(1-q));g.globalAlpha=q;box(-420,-78,840,149,'#173344',19);text3('6-A’DA BİR GÜN',0,-25,53,'#ffdb8a');text3('YANLIŞ YAYIN',0,26,32);g.restore();}
 function draw(t){
 if(t<3)title(t);
 else if(t<7)interview(t,'E',0);
 else if(t<12)interview(t,'K',0);
 else if(t<17)cam(t,640,1.03,360,'normal',{poseA:t>15.7?1:0});
 else if(t<22)interview(t,'E',1);
 else if(t<23)cam(t,800,1.3,410);
 else if(t<26)insert(t);
 else if(t<29){insert(t,true);if(t>26.35){g.fillStyle='#131c2a99';g.fillRect(0,0,W,720);text3('KARTALLAR  1 — 0  ŞİMŞEKLER',640,205,41,'#ffdb86');text3('MAÇ SONU!',640,295,67);}}
 else if(t<30.3)cam(t,963,1.95,399,'wrong',{poseA:0});
 else if(t<32)cam(t,505,1.45,410,'wrong',{poseK:1});
 else if(t<55)edition(t,'topics');
 else if(t<60)interview(t,'A',1);
 else if(t<73)edition(t,'topics',1);
 else if(t<80)interview(t,'A',0);
 else if(t<86)interview(t,'E',1);
 else if(t<93)edition(t,'duration');
 else if(t<96)interview(t,'A',1);
 else if(t<99)cam(t,1139,1.95,540,'normal',{cat:true});
 else if(t<121)edition(t,'duration');
 else if(t<127)cam(t,810,1.26,420,'normal',{poseA:1});
 else if(t<134)edition(t,'duration',0);
 else if(t<141)interview(t,'K',1);
 else if(t<148)interview(t,'A',1);
 else if(t<154)interview(t,'E',0);
 else if(t<160){g.drawImage(room,0,0,W,H);g.fillStyle='#10263d44';g.fillRect(0,0,W,H);character('K',t,{x:210,pose:0});box(410,70,797,508,'#f6ead8',18);text3('DOĞRU MATERYALİ SEÇ',808,120,31,'#203747');['Amaç — Ne öğrenmek istiyorum?','Konu — Başlık ve açıklama uygun mu?','Kaynak — Güvenilir mi?','Süre — Zamanıma uygun mu?'].forEach((r,i)=>{let y=173+i*94;box(447,y,724,74,'#e3ded0',10);text3('✓',478,y+37,28,'#298161');text3(r,516,y+37,23,'#253b4a','left');});}
 else if(t<165.5)cam(t,880,1.38,435,'normal',{poseA:1});
 else if(t<172)cam(t,1120,1.8,530,'normal',{cat:true,poseK:1});
 else if(t<180)interview(t,'E',1);
 else{cam(t,640,1.02,360,'normal',{poseA:1,poseK:1,poseE:1});if(t>183.5){g.fillStyle='#102539b0';g.fillRect(0,0,W,H);text3('DEVAM EDECEK…',640,300,64,'#ffdb8a');}}
 caption('tv');fade(k01(t,185.5,186));
 }
 S.main.draw=draw;
 S.remedy1.draw=t=>{if(t<5)interview(t,'A',0);else edition(t,'topics',t>=12?1:-1);caption('tv');};
 S.remedy2.draw=t=>{if(t<5)interview(t,'A',0);else edition(t,'duration',t>=12?0:-1);caption('tv');};
 // Natural audience reactions added after punchlines only; brief enough not to swamp following dialogue.
 S.main.sfx.push([29.05,'t6-audience-short',.30],[98.25,'t6-audience-soft',.26],[171.15,'t6-audience-short',.28]);
})();
