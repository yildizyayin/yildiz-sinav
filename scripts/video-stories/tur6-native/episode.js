// ANUNEX-owned render engine extension. Loads inside tur-sitkom1-render.html, not a new character generator.
(() => {
  for (const k of Object.keys(S)) delete S[k];
  WHOKEY.ali='A'; WHOKEY.leyla='O';
  WHO.A=['Ali','#fdba74']; WHO.E=['Ela','#fcd34d']; WHO.K=['Kaan','#34d399'];
  OUTFIT.ela.c1='#f4cc51'; OUTFIT.ela.c2='#fff9dd'; PAL.ela.top='#f4cc51'; PAL.ela.topD='#d6a83b';
  for (const k of ['ali','ela','kaan']) { OUTFIT[k].bottom='pants'; }
  // The shared full-body head rig omits Ela's existing round glasses (bust() has them).
  // Restore her established accessory without changing facial geometry.
  const originalHead=head;
  head=function(key,o={}) {
    originalHead(key,o);
    if(key==='ela') glasses(0,4,26,19,'#14215a',3.5);
    if(key==='ali') { g.fillStyle=PAL.ali.hair;g.beginPath();g.ellipse(0,-68,42,7,0,0,7);g.fill(); }
  };
  const keyFor={A:'ali',E:'ela',K:'kaan'};
  const colors={ali:'#f59e0b',ela:'#f5ce51',kaan:'#34d399'};
  const ctime=()=>window.TNOW||0;
  const active=(k)=>talking(WHOKEY[k]);
  function panel(x,y,w,h,fill,stroke='#334865',rad=20) { g.fillStyle=fill;rr(x,y,w,h,rad);g.fill();g.strokeStyle=stroke;g.lineWidth=2;g.stroke(); }
  function label(s,x,y,size=20,col='#a9c0d7',align='left'){txt(s,x,y,size,col,F.heavy,align);}
  function studio(t,o={}) {
    const wall=g.createLinearGradient(0,0,W,H);wall.addColorStop(0,'#152e44');wall.addColorStop(.55,'#2d5267');wall.addColorStop(1,'#172b3d');g.fillStyle=wall;g.fillRect(0,0,W,H);
    // acoustic panels, perspective floor, interior window, practical lamps
    for(let i=0;i<9;i++){let x=22+i*144;panel(x,30,116,380,i%2?'#28475a':'#223d52','#36586a',8);g.strokeStyle='rgba(6,24,36,.36)';g.lineWidth=1;for(let j=0;j<15;j++){g.beginPath();g.moveTo(x+8,45+j*22);g.lineTo(x+108,45+j*22);g.stroke();}}
    panel(410,55,468,220,'#101e31','#628a9e',15);const glass=g.createLinearGradient(430,70,840,270);glass.addColorStop(0,'#7fa7b7');glass.addColorStop(.5,'#314c67');glass.addColorStop(1,'#152c45');g.fillStyle=glass;rr(425,69,438,192,9);g.fill();
    g.fillStyle='rgba(230,245,255,.09)';g.beginPath();g.moveTo(460,72);g.lineTo(545,72);g.lineTo(730,260);g.lineTo(645,260);g.fill();
    label('ANUNEX OKUL RADYOSU',644,98,27,'#ecf7fb','center');
    // animated wave in studio glass
    for(let i=0;i<34;i++){const h=8+32*Math.abs(Math.sin(i*.56+t*3)*Math.cos(i*.23-t*.8));g.fillStyle=i%4?'#69a7b5':'#fcd34d';rr(472+i*10,181-h/2,5,h,2);g.fill();}
    panel(940,54,272,74,'#201f32','#c15b5b',12);glowCircle(974,92,16,'#ff476d',.6);label('YAYIN ODASI',1003,92,23,'#ffd9df');
    const floor=g.createLinearGradient(0,440,0,H);floor.addColorStop(0,'#405c6b');floor.addColorStop(1,'#203348');g.fillStyle=floor;g.fillRect(0,455,W,265);
    g.strokeStyle='rgba(170,210,220,.14)';g.lineWidth=2;for(let i=-5;i<=5;i++){g.beginPath();g.moveTo(640+i*75,455);g.lineTo(640+i*260,H);g.stroke();}
    for(let j=0;j<6;j++){const y=455+j*j*12;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    vignette(.16);
  }
  function desk(t,mode='normal') {
    const grad=g.createLinearGradient(0,468,0,700);grad.addColorStop(0,'#b77d50');grad.addColorStop(.1,'#edc292');grad.addColorStop(.2,'#92613c');grad.addColorStop(1,'#493424');
    g.fillStyle=grad;rr(95,488,1090,230,22);g.fill();g.fillStyle='#1a2c3d';rr(115,510,1050,165,18);g.fill();
    // mixer with animated meters and physical controls
    panel(480,508,320,140,'#132334','#587789',10);for(let i=0;i<8;i++){let x=500+i*39;g.fillStyle='#294354';rr(x,525,27,98,4);g.fill();
      for(let j=0;j<7;j++){g.fillStyle=j<Math.floor(4+3*Math.sin(t*3+i))?(j>4?'#ffc65c':'#57dca1'):'#1a2b38';g.fillRect(x+5,610-j*10,17,5);}
      g.fillStyle='#d7e8ed';rr(x+3,546+Math.sin(i)*16,21,10,3);g.fill();}
    panel(870,526,186,57,'#1a2938','#688896',8);const on=mode==='wrong';g.fillStyle=on?'#e84752':'#319b77';rr(884,537,157,35,6);g.fill();label(on?'MAÇ YAYINI':'HAZIR',963,555,18,'#fff','center');
    // desk microphone arms
    for(const [x,dir] of [[267,1],[1020,-1]]){g.strokeStyle='#10222c';g.lineWidth=12;g.beginPath();g.moveTo(x,535);g.lineTo(x+dir*51,465);g.lineTo(x+dir*95,440);g.stroke();handMic(x+dir*95,432,.38,'#a6c7d5');}
  }
  function actor(k,x,y,s,t,o={}) {
    const talk=active(k), beat=Math.sin(ctime()*4.2+(k==='ali'?2:0)), f=talk?.12: .035;
    const pose={...STAND,la:[o.gesture==='point'?1.7+beat*.12:o.gesture==='up'?2.5+beat*.12:.18+beat*f,.5+beat*f],ra:[o.gesture==='shock'?-2.0+beat*.13:o.gesture==='point'?-0.2:-.3+beat*f,.6+beat*f],lean:o.gesture==='shock'?-.13:beat*.018};
    student(k,x,y+Math.sin(ctime()*2.4)*3,s,o.run?RUN(t*10,.9):pose,{talk,look:o.look||[0,-.2],expr:o.expr||'happy',headTilt:beat*(talk?.035:.016),air:o.run||false,dir:o.dir||1});
  }
  function cast(t,o={}) {
    studio(t);const motion=o.walk?eOut(k01(t,o.walk[0],o.walk[1])):1;
    actor('kaan',285,780,.87,t,{gesture:active('kaan')?'point':'down',look:[.6,0]});
    actor('ela',650,780,.87,t,{gesture:active('ela')?'up':'down',look:[.6,0]});
    actor('ali',lerp(1390,1015,motion),780,.87,t,{run:motion<.99,gesture:o.wrong?'shock':active('ali')?'point':'down',expr:o.wrong?'pop':'happy',look:[-.6,.1]});
    desk(t,o.wrong?'wrong':'normal');
    if(o.cat) kuantum(1120-95*eOut(k01(t,o.catAt||0,(o.catAt||0)+2)),615,.54,t,{jump:o.jump});
  }
  function close(k,t,expr='happy',gesture='point') {
    camera(t,()=>{studio(t);actor(k,800,790,1.32,t,{expr,gesture,look:[0,-.05]});desk(t);},{zoom:1.025+Math.sin(t*.6)*.018,cx:640,cy:335}); 
    panel(40,40,225,45,'rgba(9,24,39,.85)','#64859a',10);label(k==='ali'?'ALİ':k==='ela'?'ELA':'KAAN',152,63,21,colors[k],'center');
  }
  function card(x,y,w,h,icon,title,desc,duration,sel,t,idx=0) {
    const a=eOut(k01(t,idx*.22,idx*.22+.4));g.save();g.globalAlpha=a;g.translate(0,18*(1-a));
    panel(x,y,w,h,sel?'#244c53':'#23394e',sel?'#7be1ab':'#55788a',18);
    panel(x+16,y+16,97,h-32,icon==='⚽'?'#366849':icon==='♫'?'#6d4c6f':'#366485','#688696',12);if(icon==='⚽'){ball(x+64,y+h/2,26,t);}else if(icon==='♫'){g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(x+70,y+31);g.lineTo(x+70,y+76);g.lineTo(x+88,y+72);g.stroke();g.fillStyle='#fff';g.beginPath();g.ellipse(x+62,y+79,11,8,0,0,7);g.fill();}else{g.fillStyle='#f3f6f8';g.beginPath();g.arc(x+64,y+h/2,22,0,7);g.fill();g.fillStyle='#366485';g.beginPath();g.moveTo(x+58,y+h/2-10);g.lineTo(x+58,y+h/2+10);g.lineTo(x+75,y+h/2);g.closePath();g.fill();}
    label(title,x+130,y+35,25,'#f0f7fb');label(desc,x+130,y+70,19,'#bad0d9');label(duration,x+w-18,y+h-22,17,sel?'#9ef2bc':'#a9c0d7','right');
    if(sel){g.strokeStyle='#7be1ab';g.lineWidth=4;rr(x,y,w,h,18);g.stroke();}
    g.restore();
  }
  function tablet(t,mode='topics',sel=-1,withPrompt=false) {
    studio(t);g.fillStyle='rgba(7,18,30,.50)';g.fillRect(0,0,W,H);
    panel(330,38,895,590,'#13283c','#7396ac',24);label(mode==='topics'?'KAYIT ARŞİVİ':'KONU: TÜRKÇENİN ZENGİNLİĞİ',360,76,27,'#e5f2f7');
    const opts=mode==='topics'?[['⚽','Maç Sonu','Spor yorumları','08:24'],['♫','Türkçenin Zenginliği','Deyimler ve söz varlığı','02:00'],['●','Kuantum’un Günü','Evcil hayvan vlogu','01:10']]:[['♫','Konu özeti','Deyimler ve örnekler','02:00'],['♫','Uzun söyleşi','Dil uzmanıyla tam sohbet','40:00'],['●','Komik kedi videosu','Eğlence','00:30']];
    opts.forEach((o,i)=>card(355,110+i*145,845,126,...o,sel===i,t,i));
    actor(window.CAP?.who==='K'?'kaan':window.CAP?.who==='A'?'ali':'ela',170,700,.9,t,{gesture:'point',look:[1,0]});kuantum(123,620,.4,t);
    if(withPrompt){panel(400,555,730,60,'#071624','#9fe8cc',14);label(mode==='topics'?'Hangi kayıt amacımıza uygun?':'Üç dakikamız var. Hangi kayıt?',765,584,24,'#e5fff3','center');}
  }
  function title(t) {
    const a=eOut(k01(t,0,1));studio(t);g.fillStyle='rgba(5,15,27,.55)';g.fillRect(0,0,W,H);
    for(let i=0;i<3;i++){let k=['kaan','ela','ali'][i],x=240+i*400,enter=eBack(k01(t,.4+i*.35,.9+i*.35));if(enter>0){g.save();g.translate(x,0);g.scale(enter,enter);actor(k,0,775,1.0,t,{gesture:i===2?'shock':'up'});g.restore();}}
    const k=eBack(k01(t,1.7,2.3));g.save();g.translate(640,94);g.scale(k,k);panel(-420,-61,840,122,'#102b3e','#f2bd66',20);txt('6-A’DA BİR GÜN',0,-20,53,'#ffda8a',F.disp);txt('YANLIŞ YAYIN',0,28,30,'#fff',F.heavy, 'center',1,{ls:3});g.restore();kuantum(1155,620,.63,t,{jump:true});fade(1-a);
  }
  function wrongBroadcast(t) {
    stadium(t,{cam:{y:0}});panel(455,26,370,65,'#102434','#7fadc0',12);label('KARTALLAR  1 – 0  ŞİMŞEKLER',640,58,22,'#fff','center');speedLines(t,'rgba(255,255,255,.40)',40,'h',.6);bust('aras',330,760,1.2,{arms:'up',expr:'happy',talk:false});bust('kenan',940,760,1.2,{arms:'up',expr:'happy',talk:false});
    txt('MAÇ SONU!',640,165,77,'#ffd166',F.disp,'center',1,{stroke:'#101627',sw:10,glow:'#ffc65c'});flash(t,0,.3);
  }
  function recap(t) {
    studio(t);g.fillStyle='rgba(7,18,30,.9)';g.fillRect(0,0,W,H);label('DOĞRU MATERYALİ SEÇ',640,87,40,'#fff','center');
    const rules=[['01','AMAÇ','Ne öğrenmek istiyorum?'],['02','KONU','Başlık ve açıklama uygun mu?'],['03','KAYNAK','Güvenilir mi?'],['04','SÜRE','Zamanıma uygun mu?']];
    rules.forEach(([n,h,b],i)=>{const a=eOut(k01(t,i*.48,i*.48+.4));g.save();g.globalAlpha=a;let x=60+i*304;panel(x,160,278,290,'#233e50','#6a9ea5',18);txt(n,x+139,216,54,'#fcd34d',F.disp);txt(h,x+139,287,32,'#fff',F.heavy);wrap(b,242,22,F.med).forEach((l,j)=>txt(l,x+139,345+j*27,22,'#cce6ed',F.med));g.restore();});kuantum(1153,590,.56,t,{jump:true});
  }
  function renderMain(t) {
    if(t<3) title(t);
    else if(t<12) {close(t<7?'ela':'kaan',t); if(t>=7) streamUI(t-7,{name:'KAAN TV',viewers:'128',chat:[['@6A','Yeni sezon!',.4]]});}
    else if(t<17) cast(t,{walk:[12,13.4],cat:true,catAt:13});
    else if(t<22) close('ela',t,'think','up');
    else if(t<26) {cast(t,{cat:true});panel(890,385,226,64,'#e2a748','#fce3ab',12);label('BAŞLAT ▶',1003,418,23,'#302111','center');}
    else if(t<29) wrongBroadcast(t-26);
    else if(t<32) {cast(t,{wrong:true,cat:true});txt('?!',1000,180,75,'#fcd34d',F.disp,'center',1,{stroke:'#13283c',sw:7});}
    else if(t<49) tablet(t-32,'topics',-1,t>=42);
    else if(t<55) tablet(5,'topics',-1,true);
    else if(t<60) close('ali',t,'think','down');
    else if(t<73) {tablet(t-60,'topics',1); if(t>66) {panel(353,558,847,62,'#143b3b','#75d6a9',12);label('Başlık • Açıklama • Kaynak • Süre',777,588,23,'#d7fff0','center');}}
    else if(t<80) close('ali',t,'wow','up');
    else if(t<86) close('ela',t,'happy','point');
    else if(t<93) tablet(t-86,'duration',-1);
    else if(t<99) {cast(t,{cat:true,catAt:93});txt('Z z z',1065,392,45,'#d9eaf3',F.disp,'center',1,{stroke:'#183142',sw:5});}
    else if(t<121) tablet(t-99,'duration',-1,t>=107);
    else if(t<127) {cast(t,{cat:true});panel(892,385,226,55,'#1b8b65','#a8f2c7',14);label('DOĞRU KAYIT ▶',1005,414,23,'#fff','center');}
    else if(t<134) tablet(t-127,'duration',0);
    else if(t<141) close('kaan',t,'think','point');
    else if(t<148) close('ali',t,'wow','up');
    else if(t<154) close('ela',t,'happy','point');
    else if(t<160) recap(t-154);
    else if(t<172) {cast(t,{cat:true,catAt:160,jump:t>166});if(t>166){txt('MAMA!',1152,345,45,'#fcd34d',F.disp,'center',1,{stroke:'#13283c',sw:5});}}
    else if(t<180) {close('ela',t);panel(47,59,352,62,'#163648','#81bcbf',10);label('SONRAKİ BÖLÜM',223,90,23,'#f8dc91','center');}
    else {cast(t,{cat:true,jump:true});if(t>183.5){g.fillStyle='rgba(6,18,28,.73)';g.fillRect(0,0,W,H);txt('DEVAM EDECEK…',640,324,76,'#ffda8a',F.disp,'center',eOut(k01(t,183.5,184.1)),{stroke:'#112139',sw:7});}}
    vignette(.22);caption('tv');fade(k01(t,185.5,186));
  }
  function remedy(t,mode) {
    if(t<5) close('ali',t,'think','up');
    else if(t<12) tablet(t-5,mode,-1);
    else tablet(t-12,mode,mode==='topics'?1:0);
    caption('tv');
  }
  S.main={d:186,sfx:[[0,'t6-whoosh',1.0],[3,'t6-whoosh'],[12,'t6-door',.7],[26,'t6-static',.7],[29,'t6-error',.8],[32,'t6-click'],[49,'t6-click'],[55,'t6-click',.5],[66,'t6-click'],[86,'t6-click'],[94,'t6-cat',.6],[114,'t6-click'],[121,'t6-success',.5],[154,'t6-click'],[166,'t6-cat',.7],[172,'t6-whoosh'],[183.5,'t6-whoosh',.8],[28.8,'sy-kahkaha',.8],[59.8,'sy-kahkaha',.9],[98.8,'sy-kahkaha',.9],[147.8,'sy-kahkaha',.6],[171.8,'sy-kahkaha',1],[184.8,'sy-kahkaha',.9],[185.2,'sy-alkis',.8]],draw:renderMain};
  S.remedy1={d:18,sfx:[[0,'t6-whoosh'],[4.8,'sy-kahkaha',.7],[5,'t6-click'],[12,'t6-success',.5]],draw:t=>remedy(t,'topics')};
  S.remedy2={d:18,sfx:[[0,'t6-whoosh'],[6,'t6-click'],[12,'t6-success',.5]],draw:t=>remedy(t,'duration')};
})();
