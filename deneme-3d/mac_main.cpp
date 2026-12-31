#include "atelier.hpp"
const V skin=rgb(0xffc79b),rose=rgb(0xf76c7d),shell=rgb(0xffebe1),ink=rgb(0x351c43),plum=rgb(0x6a3472),
 hair=rgb(0x4d388b),crown=rgb(0x8462d5),coral=rgb(0xe44e41),butter=rgb(0xffc939),leaf=rgb(0x86c929),
 mint=rgb(0x3cbe8a),glove=rgb(0x4265a6),brown=rgb(0x955039),cream=rgb(0xfff1c9),skyblue=rgb(0x79dbdb);
V Stage::background(float x,float y){
 V r=norm(cam.axes*V{x-rw*.5f,rh*.5f-y,-cam.focal});
 return mix(V{300,272,230},V{120,186,255},s(-.11f,.32f,r.y));
}
V Stage::material(int m,V p,V n,V v,V c,V uv,int x,int y,float z){
 if(m==INK||m==BRIGHT||m==SPECK)return c;
 if(dot(n,v)<0)n=-n;
 float h=dot(n,lamp),e=dot(n,v);
 if(m==IRIS){
   float r=len(V{uv.x,uv.y,0}),a=atan2f(uv.y,uv.x);
   V col=c.x<200?mix(rgb(0xc98a4b),rgb(0x4a2612),s(-.786f,.427f,uv.y)):mix(rgb(0x8ce4c1),rgb(0x236694),s(-.786f,.427f,uv.y));
   col=col*(.976f+.053f*sinf(29*a)+.031f*cosf(74*a));
   col=mix(col,ink,s(.819f,.951f,r));
   col=mix(col,rgb(0x21163f),s(.679f,.591f,r));
   V finish=mix(col,shell,s(.979f,1.025f,r));
   finish+=V{511,565,657}*s(.271f,.196f,len(V{uv.x+.281f,uv.y-.464f,0}));
   finish+=V{473,537,661}*s(.152f,.107f,len(V{uv.x-.391f,uv.y+.169f,0}));
   finish+=V{119,129,239}*s(.236f,.064f,abs(uv.y-.188f+.197f*uv.x))*s(.967f,.86f,r);
   return finish;
 }
 if(m==PANE||m==DECOR){
    V q=c*(.856f+.123f*n.y+.067f*noise(p*2.41f));
    return mix(q,rgb(0xffcfbb),.527f*s(.4f,12,z-focus));
 }
 float k=shade(p,n);
 if(m==SET){
    float stripe=fmodf(fabsf(p.x+40.f),1.6f)<.8f?1.f:0.f;
    V c=mix(rgb(0x4caf3e),rgb(0x6cc94f),stripe);
    c=mix(c,rgb(0x3f9a35),.18f*noise(p*9));
    float line=0;
    line=max(line,s(.05f,.03f,fabsf(p.x-5.0f))*(fabsf(p.z)<3.2f?1.f:0.f));      // kale çizgisi
    line=max(line,s(.05f,.03f,fabsf(p.x-3.4f))*(fabsf(p.z)<2.2f?1.f:0.f));      // ceza sahası
    line=max(line,s(.05f,.03f,fabsf(fabsf(p.z)-2.2f))*(p.x>3.4f&&p.x<5.0f?1.f:0.f));
    line=max(line,s(.05f,.03f,fabsf(len(V{p.x+1.2f,0,p.z})-1.6f)));           // orta yuvarlak
    line=max(line,s(.05f,.03f,fabsf(p.x+1.2f)));
    c=mix(c,rgb(0xf5f5f0),.9f*line);
    return c*(.666f+.334f*k)*(.336f+.664f*ao(x,y,n,z));
 }
 float direct=s(-.115f,.026f,h)*s(.284f,.487f,k);
 float lit=s(.288f,.783f,h)*k;
 float rim=s(.217f,.043f,e);
 V low=c*V{.711f,.589f,.739f}+V{13,4,19};
 if(m==SKIN)low=c*V{.891f,.641f,.713f}+V{7,5,9};
 V q=mix(low,c,direct*.72f+lit*.28f);
 if(m==HAIR){
   q+=V{58,46,38}*(.591f*s(.661f,.708f,h)+.493f*s(.091f,.026f,abs(uv.z-.448f-.081f*cosf(uv.x*13))));
   q+=V{112,82,51}*(rim*.63f);
 }
 if(m==GOLD||m==SILK)q+=V{66,47,35}*pow16(sat(dot(n,norm(v+lamp))));
 return (q+V{94,73,48}*(rim*.677f))*(.849f+.151f*ao(x,y,n,z));
}

// ===== ANUNEX deneme: Kartallar maçı — Bulut çalım atar, gol; 15 saniye =====
struct Look{V skin,hair,crown,top,top2,shorts,sock,boot,eye;int hair_style;bool gloves;bool band;};
// hair_style: 0 kısa düz (Bulut), 1 kısa kıvırcık (Kenan), 2 kısa yana taranmış (Mert), 3 kısa (Barış)
const Look BULUT{rgb(0xf4d0b5),rgb(0x3a2416),rgb(0x5c3a24),rgb(0xdc2626),rgb(0x1e3a8a),rgb(0x1e3a8a),rgb(0xf8fafc),rgb(0x111827),rgb(0x7a4a22),0,false,false};
const Look KENAN{rgb(0xc98a5e),rgb(0x15110e),rgb(0x3a2c22),rgb(0xdc2626),rgb(0x1e3a8a),rgb(0x1e3a8a),rgb(0xf8fafc),rgb(0x111827),rgb(0x5a3412),1,false,true};
const Look MERT{rgb(0xf0c7a6),rgb(0x8a5a2b),rgb(0xb07a3e),rgb(0x2563eb),rgb(0xf8fafc),rgb(0xf8fafc),rgb(0x2563eb),rgb(0x111827),rgb(0x5a3a1a),2,false,false};
const Look BARIS{rgb(0xd9a074),rgb(0x1c1714),rgb(0x3a302a),rgb(0xf97316),rgb(0x9a3412),rgb(0x111827),rgb(0xf97316),rgb(0x111827),rgb(0x5a3412),3,true,false};
struct Pose{float f,run,phase,air,smile,blink,armsUp,dive,lean,impact,handOnHead,kick;V at;float yaw;Space body,head;};
Pose make(float f,V at,float yaw,float run,float phase,float air,float smile,float armsUp,float dive,float lean,float blinkOff){
 Pose a{};a.f=f;a.at=at;a.yaw=yaw;a.run=run;a.phase=phase;a.air=air;a.smile=smile;a.armsUp=armsUp;a.dive=dive;a.lean=lean;
 float b=blinkOff;a.blink=sat(pulse(40+b,43+b,46+b,49+b,f)+pulse(170+b,173+b,176+b,179+b,f)+pulse(300+b,303+b,306+b,309+b,f));
 float bob=.035f*fabsf(sinf(phase))*run;
 V hip=at+V{0,.52f+bob+.55f*air,0};
 a.body={hip,ry(yaw)*rx(lean)*rz(dive)};
 a.head={a.body(0,.518f,.014f)+a.body.B*V{0,.549f,.036f}-a.body.B*V{0,.518f,.014f}+a.body.B*V{0,.518f,.014f}-a.body.B*V{0,.518f,.014f},ry(yaw)*rx(.06f+.5f*lean)*rz(dive*1.05f)};
 a.head.p=a.body(0,.518f+.549f,.05f);
 return a;
}
void legs(Stage&d,const Pose&p,const Look&L){
 Space A=p.body;
 for(int j:{-1,1}){
   V hip=A(.16f*j,0,0);
   float ph=p.phase+(j>0?pi:0);
   V local={.17f*j,-.39f+.09f*sat(cosf(ph))*p.run,.2f*sinf(ph)*p.run};
   if(p.kick>0&&j>0) local=mix(local,V{.15f,-.25f,.42f},p.kick);
   V foot=A(local.x,local.y,local.z);
   if(p.air<.01f&&p.dive<.05f&&p.run<.01f) foot.y=p.at.y+.13f;
   V knee=knuckle(hip,foot,.26f,.267f,A.B.z+A.B.x*(j*.3f));
   d.lens(CLOTH,hip+Y*.049f,mix(hip,knee,.55f),.14f,.14f,L.shorts,Z,.247f);
   d.ell(SKIN,mix(hip,knee,.75f),gray(.09f),L.skin,{},14);
   d.ell(CLOTH,knee,gray(.1f),L.sock,{},17);
   d.solid(CLOTH,knee,foot,.1f,L.sock,.09f);
   Space shoe={foot,ry(p.yaw+j*.12f)};
   turn(d,SILK,shoe,L.boot,{{-.107f,.111f,.213f,.076f},{-.057f,.142f,.231f,.083f},{.017f,.138f,.213f,.061f},{.091f,.107f,.108f},{.177f,.123f,.136f}},22,18,.779f);
   d.ell(CLOTH,shoe(0,-.13f,.077f),{.112f,.021f,.217f},rgb(0xf8fafc),shoe.B,21);
 }
}
void torso(Stage&d,const Pose&p,const Look&L){
 Space A=p.body;
 d.ell(CLOTH,A(0,.016f,0),{.289f,.256f,.219f},L.top,A.B,24);
 turn(d,CLOTH,A,L.top,{{-.091f,.171f,.162f},{.026f,.294f,.217f},{.172f,.269f,.188f},{.331f,.273f,.19f},{.416f,.218f,.174f},{.501f,.113f,.1f}},31,27);
 d.ring(SILK,A(0,.47f,0),A.B,.13f,.03f,L.top2,26,6); // yaka
 for(int j:{-1,1}) d.bar(CLOTH,A(.18f*j,.05f,.2f),A(.2f*j,.36f,.17f),.018f,L.top2,6); // forma şeridi
}
void arms(Stage&d,const Pose&p,const Look&L){
 Space A=p.body;Space H=p.head;
 for(int j:{-1,1}){
   V q=A(.217f*j,.364f,0);
   float ph=p.phase+(j>0?0:pi);
   V end=A(.2f*j+.05f*j,.0f,.18f*sinf(ph)*p.run+.05f);
   V upPos=A(.38f*j,.95f,.1f);
   end=mix(end,upPos,p.armsUp);
   if(p.handOnHead>0) end=mix(end,H(.42f*j,.5f,.1f),p.handOnHead);
   V elbow=knuckle(q,end,.3f,.31f,-Y+A.B.z*(-.3f)+A.B.x*(.3f*j));
   d.lens(CLOTH,q+Y*.05f,mix(q,elbow,.6f),.12f,.12f,L.top,Z,.179f);
   d.solid(SKIN,mix(q,elbow,.5f),elbow,.09f,L.skin,.085f,14);
   d.solid(SKIN,elbow,end,.085f,L.skin,.07f,14);
   d.ell(L.gloves?CLOTH:SKIN,end,{.1f,.095f,.1f},L.gloves?rgb(0x84cc16):L.skin,{},16);
   if(L.band&&j<0) d.ring(SILK,mix(q,elbow,.45f),up(norm(elbow-q)),.1f,.03f,rgb(0xfacc15),20,5); // kaptan bandı
 }
}
void head(Stage&d,const Pose&p,const Look&L){
 Space H=p.head;
 auto shape=[&](float a,float b){
   float r=sqrtf(max(.0001f,1-b*b));
   return V{.689f*r*sinf(a)*(.977f+.116f*b),.632f*b,.639f*r*cosf(a)+.174f*sq(sat(-b))};
 };
 auto front=[&](float x,float y,float z=0.f){
   float b=y/.632f,sine=clamp(x/shape(pi*.5f,b).x,-.9999f,.9999f);
   return H(shape(asinf(sine),b)+Z*z);};
 d.grid(SKIN,64,48,[&](float u,float v){
    V q=shape(u*tau,v*2-1);
    float blush=bell((abs(q.x)-.383f)/.144f)*bell((q.y+.249f)/.082f);
    return Vertex{H(q),mix(L.skin,rose,.45f*blush),q};},true);
 for(int j:{-1,1}){
    float o=max(.008f,1-p.blink);
    auto eye=[&](float u,float v){
       float arc=powf(max(.0001f,1-u*u),.689f);
       float x=j*(.272f+u*.157f);
       float y=-.093f+u*.018f+arc*(.17f*o*v+.07f*(1-o));
       return front(x,y,.014f+.052f*arc*o*(1-v*v));
    };
    if(o>.039f)d.grid(IRIS,25,19,[&](float u,float v){
       float x=u*2-1,y=v*2-1;
       return Vertex{eye(x,y),L.eye,{1.271f*x*j-.136f+.069f*j,y*o*(1-x*x),0}};
    });
    d.loft(INK,21,7,[&](float u){
       float w=.021f*powf(max(.0001f,sinf(pi*u)),.271f)*(.63f+.58f*u);
       return Vertex{eye(u*2-1,1)+H.B.z*.009f,ink,{w,w*.67f,0}};},H.B.z);
    if(o>.039f)d.tube(INK,22,6,[&](float u){return eye(2*u-1,-1);},plum,.009f);
    V b=front(.126f*j,.16f,.017f);
    V top=front(.292f*j,.24f+.04f*p.smile,.026f),e=front(.387f*j,.14f,.027f);
    flourish(d,b,b+Y*.041f,top,e,L.hair,.024f);
 }
 float open=.3f+.9f*p.smile;
 float y=-.321f-.017f*p.smile;
 float w=.07f+.05f*p.smile;
 d.grid(INK,25,12,[&](float u,float v){
    float t=u*2-1,s2=1-t*t;
    float h=(.05f+.07f*p.smile)*open;
    float r=y-h*s2*(1-v)-.015f*s2;
    return Vertex{front(t*w,r,.011f),v<.39f?rose:ink,{}};
 });
 d.tube(INK,21,7,[&](float u){float t=u*2-1;return front(t*w,y-.015f*(1-t*t),.013f);},ink,.009f);
 d.ell(HAIR,H(0,.083f,-.141f),{.735f,.69f,.63f},L.hair,H.B,36);
 auto lock=[&](V a,V b,V c,V e,float r,V pigment,V n){
    int v=d.verts.size();
    lobe(d,HAIR,a,b,c,e,pigment,r,.084f,n,.528f,-.459f,21);
    for(int u=0;u<22;u++)for(int i=0;i<14;i++)d.verts[v+14*u+i].uv={i/14.f,0,u/21.f};
 };
 int st=L.hair_style;
 float fl=.05f*p.run*sinf(p.phase*2)+.06f*p.air;
 for(int i=0;i<9;i++){ // kâkül
   float t=(i-4.f)/4.f, x=.62f*t;
   float side=(st==2? .12f:0);
   V a=H(.09f-.12f*t,.6f,-.13f);
   V b=H(x+side,.9f-.17f*t*t,.56f-.13f*t*t);
   V c=H(x+.08f+side,.48f+(st==1?.06f:0),.74f-.32f*t*t);
   V e=H(x-.03f+fl+side*1.6f,.34f+.08f*abs(t)-.05f*sinf(1.83f*i)+(st==1?.1f:0)+(st==3?.08f:0),.64f-.32f*t*t);
   lock(a,b,c,e,st==1?.17f:.15f,mix(L.hair,L.crown,.28f*rnd(i*71+st)),H.B.z);
 }
 for(int j:{-1,1})for(int i=0;i<4;i++){ // kısa yan saçlar
   float t=i/3.f;
   V a=H(j*.4f,.52f,-.1f), b=H(j*.70f,.46f,.2f-.55f*t), c=H(j*.70f,.27f,.15f-.55f*t), e=H(j*.62f,.14f+(st==1?.06f:0),.12f-.5f*t);
   lock(a,b,c,e,.15f,L.hair,H.B.x);
 }
 if(st==1) for(int i=0;i<10;i++){ // Kenan: kıvırcık tepe
   V q=H(.5f*bipolar(i*31),.62f+.08f*rnd(i*7),.3f*bipolar(i*17)-.1f);
   d.ell(HAIR,q,gray(.13f),L.hair,H.B,12);
 }
}
// ----- top, kale, saha çevresi -----
V ballAt(float f,V bulut,float yawB){
 V fw={sinf(yawB),0,cosf(yawB)};
 V drib=bulut+fw*.42f+V{0,.13f+.05f*fabsf(sinf(f*.45f)),0};
 // çalım: 92-118 arası top sağa-sola
 drib+=V{0,0,.22f*sinf((f-92)*.24f)*bell((f-105)/9.f)};
 float k=s(196,214,f);
 V goal={5.35f,1.4f,.95f};
 V shotStart=bulut+fw*.45f+V{0,.13f,0};
 if(f<196) return drib;
 V mid=mix(shotStart,goal,.5f)+V{0,.55f,0};
 V a=mix(mix(shotStart,mid,k),mix(mid,goal,k),k);
 if(f>214){ float t=s(214,236,f); a=goal+V{.25f*t,-.6f*t*t,.05f*t}; }
 return a;
}
void ball(Stage&d,V c,float f){
 d.ell(METAL,c,gray(.13f),rgb(0xf8fafc),ry(f*.3f)*rx(f*.5f),22);
 for(int i=0;i<6;i++){ V n=norm(V{sinf(i*2.1f+f*.3f),cosf(i*1.3f+f*.5f),sinf(i*3.7f)}); d.ell(INK,c+n*.12f,gray(.04f),rgb(0x111111),{},8); }
}
void goalFrame(Stage&d,float bulge){
 V white=rgb(0xf8fafc);
 float x=5.0f,w=1.7f,h=1.85f,depth=1.0f;
 for(int j:{-1,1}) d.bar(METAL,{x,0,j*w},{x,h,j*w},.045f,white,10);
 d.bar(METAL,{x,h,-w},{x,h,w},.045f,white,10);
 for(int j:{-1,1}){ d.bar(METAL,{x,h,j*w},{x+depth,.0f,j*w},.025f,white,6); }
 d.bar(METAL,{x+depth,0,-w},{x+depth,0,w},.025f,white,6);
 V net=rgb(0xe5e7eb);
 for(int i=0;i<=12;i++){ // ağ: dikey
   float z=-w+2*w*i/12.f; float bz=bell((z-.95f)/.45f)*bulge;
   d.bar(MATTE,{x+.02f,h,z},{x+depth+.12f*bz,0,z},.006f,net,4);
 }
 for(int i=1;i<=8;i++){ // ağ: yatay
   float t=i/9.f; V a={x+depth*t,h*(1-t),-w},b={x+depth*t,h*(1-t),w};
   d.bar(MATTE,a,b+V{.12f*bulge*bell((h*(1-t)-1.35f)/.45f),0,0},.006f,net,4);
 }
}
void pitch(Stage&d){
 d.box(SET,{1.5f,-.32f,-1.0f},{14,.321f,8},leaf);
 // tribün ve okul
 d.box(PANE,{1.5f,1.25f,-8.0f},{8.5f,1.7f,.4f},rgb(0xf3d9a4));
 d.box(PANE,{1.5f,3.05f,-8.0f},{8.7f,.12f,.5f},rgb(0xc2410c));
 for(int r=0;r<2;r++)for(int i=-8;i<=10;i++) d.box(PANE,{i*.9f,.85f+1.05f*r,-7.58f},{.28f,.32f,.03f},rgb(0x7cc4f0));
 for(int r=0;r<3;r++) d.box(PANE,{1.5f,.25f+.28f*r,-4.6f-.35f*r},{7.5f,.13f,.16f},r%2?rgb(0xdc2626):rgb(0x1e3a8a));
 for(int i=0;i<60;i++){ // seyirciler: renkli toplar
   V q={-5.5f+14.f*rnd(i*13),.48f+.28f*(i%3),-4.55f-.35f*(i%3)};
   float jump=.08f*fabsf(sinf(d.frame*.35f+i));
   bead(d,PANE,q+Y*(.12f+jump),.11f,i%4==0?rgb(0xdc2626):(i%4==1?rgb(0xfde68a):(i%4==2?rgb(0x60a5fa):rgb(0xf9a8d4))),8);
 }
}
void player(Stage&d,const Pose&p,const Look&L){legs(d,p,L);torso(d,p,L);arms(d,p,L);head(d,p,L);}
void Stage::run(int fi){
 frame=fi;verts.clear();faces.clear();
 float f=fi;
 // Bulut: soldan koşar (0-190), şut 196, sevinç
 float bx=::key(f,{{0,-4.2f},{90,-.6f},{120,.4f},{190,2.6f},{200,2.8f},{230,3.1f},{280,2.4f},{360,2.2f}});
 float bz=::key(f,{{0,.6f},{100,.55f},{118,.2f},{190,.2f},{360,.3f}});
 float brun=f<192?1.f:(f<228?.0f:(f<262?.8f:0.f));
 float jump1=f-238, jump2=f-266;
 float bair=4*sat(jump1/14)*(1-sat(jump1/14))*.9f+4*sat(jump2/14)*(1-sat(jump2/14));
 float byaw=f<230? 1.2f : ::key(f,{{230,1.2f},{245,-.2f},{290,-.6f},{360,0}});
 Pose pb=make(f,{bx,0,bz},byaw,brun,f*.52f,bair,s(200,232,f),s(234,246,f)*(1-s(300,312,f)),0,.15f*brun,0);
 pb.kick=bell((f-196)/4.f);
 // Mert: savunma, çalıma kanar (100-130 ters yöne kayar)
 float mx=::key(f,{{0,1.4f},{80,.9f},{104,.55f},{130,.2f},{200,.4f},{360,.5f}});
 float mz=::key(f,{{0,.3f},{96,.35f},{112,-.35f},{140,-.55f},{360,-.5f}});
 float mlean=-.25f*bell((f-114)/8.f);
 Pose pm=make(f,{mx,0,mz},-1.3f+.6f*bell((f-112)/10.f),::key(f,{{0,.3f},{100,.6f},{130,.2f},{360,.0f}}),f*.5f+1,0,0,0,.15f*bell((f-116)/7.f),mlean,7);
 pm.handOnHead=s(222,236,f);
 // Barış: kaleci, şutta sağa uçar
 float dv=s(198,212,f)*(1-s(250,280,f)*.6f);
 Pose pg=make(f,{4.45f,0,-.1f+.75f*dv},-1.57f,0,0,.55f*bell((f-210)/7.f),0,s(198,206,f)*(1-s(224,240,f)),-1.1f*dv,0,3);
 // Kenan: sevinçte koşup gelir
 float kx=::key(f,{{0,-9.0f},{200,-5.5f},{250,.2f},{285,1.5f},{360,1.6f}});
 Pose pk=make(f,{kx,0,.25f},::key(f,{{0,1.3f},{270,1.0f},{300,-.4f},{360,-.2f}}),f<280?.9f:0.f,f*.5f+2,4*sat((f-292)/14)*(1-sat((f-292)/14)),s(240,270,f),s(288,300,f),0,0,13);
 V bpos=ballAt(f,pb.at,byaw);
 float bulge=bell((f-218)/6.f)*1.2f;
 // kamera topu izler, sonra sevinç için yaklaşır
 float tx=clamp(::key(f,{{0,-3.0f},{90,-.6f},{190,2.2f},{215,3.4f},{250,2.6f},{360,2.2f}}),-3.f,3.6f);
 float zoom=s(240,300,f);
 V target={tx,1.0f-.1f*zoom,0.1f};
 view(target+V{-.6f,1.6f-.2f*zoom,11.f-2.2f*zoom},target,9.6f-2.4f*zoom,pb.head.p,13.f);
 sun({-.361f,1,.621f},{tx,1.161f,0},7.f);keep=.791f;softness=.097f;aoStrength=.471f;
 grain=1.2f;vignette=.22f;exposure=1.05f;bloom=.035f;
 pitch(*this);goalFrame(*this,bulge);
 player(*this,pm,MERT);player(*this,pg,BARIS);player(*this,pk,KENAN);player(*this,pb,BULUT);
 ball(*this,bpos,f);
 raster<true>();raster<false>();resolve();print();
}
int main(int argc,char**argv){
 if(argc!=6)return 2;
 Stage d('c',atoi(argv[2]),atoi(argv[3]));
 for(int i=0;i<atoi(argv[5]);i++)d.run(atoi(argv[4])+i);
}
