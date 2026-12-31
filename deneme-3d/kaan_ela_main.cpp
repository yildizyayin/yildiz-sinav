#include "atelier.hpp"
const V skin=rgb(0xffc79b),rose=rgb(0xf76c7d),shell=rgb(0xffebe1),ink=rgb(0x351c43),plum=rgb(0x6a3472),
 hair=rgb(0x4d388b),crown=rgb(0x8462d5),coral=rgb(0xe44e41),butter=rgb(0xffc939),leaf=rgb(0x86c929),
 mint=rgb(0x3cbe8a),glove=rgb(0x4265a6),brown=rgb(0x955039),cream=rgb(0xfff1c9),skyblue=rgb(0x79dbdb);
V Stage::background(float x,float y){
 V r=norm(cam.axes*V{x-rw*.5f,rh*.5f-y,-cam.focal});
 return mix(V{300,262,214},V{132,190,255},s(-.11f,.32f,r.y));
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
    V c=mix(rgb(0x84bd3f),rgb(0xcfe95e),s(-.473f,.996f,noise(p*2.45f)));
    c=mix(c,rgb(0x91b339),.27f*noise(p*17));
    float soil=0;
    c=mix(c,rgb(0xc57845)*(.96f+.067f*noise(p*38)),soil);
    float hole=len(V{p.x-.327f,0,(p.z-.359f)*1.177f})+.033f*noise(p*19);
    
    return c*(.666f+.334f*k)*(.336f+.664f*ao(x,y,n,z));
 }
 float direct=s(-.115f,.026f,h)*s(.284f,.487f,k);
 float lit=s(.288f,.783f,h)*k;
 float rim=s(.217f,.043f,e);
 V low=c*V{.711f,.589f,.739f}+V{13,4,19};
 if(m==SKIN)low=c*V{.891f,.641f,.713f}+V{7,5,9};
 V q=mix(low,c,direct*.72f+lit*.28f);
 if(m==HAIR){
   q+=V{66,44,113}*(.591f*s(.661f,.708f,h)+.493f*s(.091f,.026f,abs(uv.z-.448f-.081f*cosf(uv.x*13))));
   q+=V{112,82,51}*(rim*.63f);
 }
 if(m==GOLD||m==SILK)q+=V{66,47,35}*pow16(sat(dot(n,norm(v+lamp))));
 return (q+V{94,73,48}*(rim*.677f))*(.849f+.151f*ao(x,y,n,z));
}

// ===== ANUNEX deneme: Kaan ve Ela (6-A), okul bahçesinde 15 saniye =====
struct Look{V hair,crown,top,top2,pants,shoe,sole,eye;bool longHair;bool camera;};
struct Pose{float f,air,smile,blink,wave,cam,look,impact;Space body,head;};
const Look KAAN{rgb(0x3b2a1f),rgb(0x6b4a33),rgb(0x2fb37a),rgb(0x1f8a5c),rgb(0x2f3f63),rgb(0xf4f4f4),rgb(0x3a3a3a),rgb(0x8a5a2a),false,true};
const Look ELA{rgb(0x7a4a2a),rgb(0xa8673a),rgb(0xf472b6),rgb(0xfde68a),rgb(0x3b5ba8),rgb(0xfb7185),rgb(0xffffff),rgb(0xfff1c9),true,false};
Pose pose(float f,V at,float yaw,float phase,bool isKaan){
 Pose a{};a.f=f;
 float jump=f-(isKaan?212:206);
 a.air=4*sat(jump/16)*(1-sat(jump/16));
 a.impact=bell((jump-16)/3.f)+.25f*bell((jump-24)/3.f);
 a.smile=s(40,70,f)*.6f+.4f*s(200,230,f);
 float b0=phase;
 a.blink=sat(pulse(30+b0,33+b0,36+b0,39+b0,f)+pulse(130+b0,133+b0,136+b0,139+b0,f)+pulse(250+b0,253+b0,256+b0,259+b0,f)+pulse(330+b0,333+b0,336+b0,339+b0,f));
 // Ela: el sallama 60-130, sonda 280+; Kaan: kamera 110-205, sonda el sallama 290+
 a.wave=isKaan? s(285,298,f):(s(58,70,f)*(1-s(122,134,f))+s(278,290,f));
 a.cam=isKaan? s(108,122,f)*(1-s(196,206,f)):0;
 a.look=isKaan? (s(60,72,f)*(1-s(104,112,f))):(s(118,130,f)*(1-s(196,206,f)));
 float sway=.03f*sinf(f*.11f+phase);
 float h=.52f+.55f*a.air-.06f*a.impact;
 V hip=at+V{0,h,0};
 float turnTo=isKaan? -.55f*a.look : .55f*a.look;
 a.body={hip,ry(yaw+turnTo*.5f)*rz(sway)};
 float nod=.08f-.12f*a.air+.16f*a.impact-.10f*a.cam;
 a.head={a.body(0,.518f,.014f)+V{0,.549f-.05f*a.impact,.036f},ry(yaw+turnTo)*rx(nod)*rz(sway*1.4f+.05f*sinf(f*.07f+phase))};
 return a;
}
void legs(Stage&d,const Pose&p,const Look&L,V at){
 Space A=p.body;
 for(int j:{-1,1}){
   V hip=A(.16f*j,0,0);
   V foot=at+V{.17f*j,.13f+.5f*p.air,.05f};
   V knee=knuckle(hip,foot,.26f,.267f,Z+X*(j*.3f));
   d.lens(CLOTH,hip+Y*.049f,knee-Y*.046f,.13f,.133f,L.pants,Z,.247f);
   d.ell(CLOTH,knee,gray(.112f),L.pants,{},17);
   d.solid(CLOTH,knee,foot,.108f,L.pants,.1f);
   Space shoe={foot,ry(j*.2f)};
   turn(d,SILK,shoe,L.shoe,{{-.107f,.111f,.213f,.076f},{-.057f,.142f,.231f,.083f},{.017f,.138f,.213f,.061f},{.091f,.107f,.108f},{.177f,.123f,.136f}},22,18,.779f);
   d.ell(CLOTH,shoe(0,-.13f,.077f),{.112f,.021f,.217f},L.sole,{},21);
 }
}
void torso(Stage&d,const Pose&p,const Look&L){
 Space A=p.body;
 d.ell(CLOTH,A(0,.016f,0),{.289f,.256f,.219f},L.top,A.B,24);
 turn(d,CLOTH,A,L.top,{{-.091f,.171f,.162f},{.026f,.294f,.217f},{.172f,.269f,.188f},{.331f,.273f,.19f},{.416f,.218f,.174f},{.501f,.113f,.1f}},31,27);
 if(L.longHair){ // Ela: hırka altında sarı tişört
   for(int k=0;k<3;k++) d.ell(GOLD,A(.0f,.30f-.1f*k,.215f),gray(.022f),L.top2,A.B,10);
 } else { // Kaan: kapüşon ipleri
   for(int j:{-1,1}) d.bar(CLOTH,A(.07f*j,.42f,.2f),A(.08f*j,.25f,.23f),.012f,rgb(0xf4f4f4),6);
 }
}
void arms(Stage&d,const Pose&p,const Look&L){
 Space A=p.body;Space H=p.head;
 for(int j:{-1,1}){
   V q=A(.217f*j,.364f,0);
   V rest=q+A.B*V{.09f*j,-.42f,.08f};
   V end=rest;
   bool waving=(L.camera? j>0 : j<0);
   if(waving){V up=q+A.B*V{.74f*j,.30f,.30f}+A.B*V{.07f*j*sinf(p.f*.55f),.03f*sinf(p.f*1.1f),0};end=mix(end,up,p.wave);}
   if(L.camera){V eye=H(.12f*j,-.05f,.62f);end=mix(end,eye,p.cam);} 
   V elbow=knuckle(q,end,.32f,.33f,-Y+Z*(-.4f*j));
   d.lens(CLOTH,q+Y*.062f,elbow-Y*.033f,.122f,.121f,L.top,Z,.179f);
   d.ell(CLOTH,elbow,gray(.113f),L.top,{},18);
   d.solid(CLOTH,elbow,end,.106f,L.top,.073f,17);
   d.ell(SKIN,end,{.10f,.095f,.1f},skin,{},18);
 }
 if(L.camera && p.cam>.02f){ // Kaan'ın kamerası
   V c=H(0,-.05f,.70f+.05f*(1-p.cam));
   Space cam={mix(A(0,.15f,.45f),c,p.cam),H.B};
   d.box(METAL,cam(),{.2f,.13f,.11f},rgb(0x26282c),cam.B);
   d.ell(GLAZE,cam(0,0,.13f),{.075f,.075f,.04f},rgb(0x0b0d12),cam.B,18);
   if(fmodf(p.f,24)<14) d.ell(BRIGHT,cam(.15f,.09f,.1f),gray(.02f),V{900,80,80},{},8);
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
 d.grid(SKIN,76,55,[&](float u,float v){
    V q=shape(u*tau,v*2-1);
    float blush=bell((abs(q.x)-.383f)/.144f)*bell((q.y+.249f)/.082f);
    return Vertex{H(q),mix(skin,rose,.55f*blush),q};},true);
 for(int j:{-1,1}){
    float o=max(.008f,1-p.blink);
    auto eye=[&](float u,float v){
       float arc=powf(max(.0001f,1-u*u),.689f);
       float x=j*(.272f+u*.157f);
       float y=-.093f+u*.018f+arc*(.191f*o*v+.077f*(1-o));
       return front(x,y,.014f+.057f*arc*o*(1-v*v));
    };
    if(o>.039f)d.grid(IRIS,29,23,[&](float u,float v){
       float x=u*2-1,y=v*2-1;
       return Vertex{eye(x,y),L.eye,{1.271f*x*j-.136f+.069f*j,y*o*(1-x*x),0}};
    });
    d.loft(INK,21,7,[&](float u){
       float w=.021f*powf(max(.0001f,sinf(pi*u)),.271f)*(.63f+.58f*u);
       return Vertex{eye(u*2-1,1)+H.B.z*.009f,ink,{w,w*.67f,0}};},H.B.z);
    if(o>.039f)d.tube(INK,22,6,[&](float u){return eye(2*u-1,-1);},plum,.009f);
    V b=front(.126f*j,.149f,.017f);
    V top=front(.292f*j,.227f+.03f*p.smile,.026f),e=front(.387f*j,.131f,.027f);
    flourish(d,b,b+Y*.041f,top,e,L.hair,.02f);
 }
 float open=.25f+.9f*p.smile;
 float y=-.321f-.017f*p.smile;
 float w=.07f+.05f*p.smile;
 d.grid(INK,25,12,[&](float u,float v){
    float t=u*2-1,s2=1-t*t;
    float h=(.05f+.06f*p.smile)*open;
    float r=y-h*s2*(1-v)-.015f*s2;
    return Vertex{front(t*w,r,.011f),v<.39f?rose:ink,{}};
 });
 d.tube(INK,21,7,[&](float u){float t=u*2-1;return front(t*w,y-.015f*(1-t*t),.013f);},ink,.009f);
 d.ell(HAIR,H(0,.063f,-.161f),{.749f,.694f,.636f},L.hair,H.B,41);
 auto lock=[&](V a,V b,V c,V e,float r,V pigment,V n){
    int v=d.verts.size();
    lobe(d,HAIR,a,b,c,e,pigment,r,.084f,n,.528f,-.459f,21);
    for(int u=0;u<22;u++)for(int i=0;i<14;i++)d.verts[v+14*u+i].uv={i/14.f,0,u/21.f};
 };
 for(int i=0;i<10;i++){ // kâkül
   float t=(i-4.5f)/4.56f, x=.634f*t;
   V a=H(.091f-.124f*t,.582f,-.133f);
   V b=H(x,.871f-.169f*t*t,.574f-.131f*t*t);
   V c=H(x+.082f,.362f+(L.longHair?0:.1f),.774f-.321f*t*t);
   V e=H(x-.029f+.06f*p.air,(L.longHair?.169f:.30f)+.084f*abs(t)-.061f*sinf(1.83f*i)-.033f*p.impact,.649f-.324f*t*t);
   lock(a,b,c,e,L.longHair?.139f:.15f,mix(L.hair,L.crown,.25f*rnd(i*71)),H.B.z);
 }
 if(L.longHair){ // Ela: omuzlara inen uzun saç
   for(int j:{-1,1}){
     float bob=.12f*p.air-.12f*p.impact+.035f*sinf(.179f*p.f);
     for(int i=0;i<7;i++){
       float t=i/6.f;
       V a=H(j*.33f,.477f,-.219f), b=H(j*.734f,.432f,.297f-.766f*t);
       V c=H(j*(.728f+.036f*i),-.252f,.431f-.918f*t);
       V e=H(j*(.62f+.12f*sin(i*1.85f)),bob-.72f-.15f*rnd(i*314),.25f-.85f*t);
       lock(a,b,c,e,.17f,L.hair,H.B.x);
     }
   }
   V q=H(-.52f,.36f,.47f); // pembe toka
   d.ell(SILK,q,{.09f,.05f,.04f},rgb(0xf472b6),H.B*rz(.5f),14);
 } else { // Kaan: kısa yan saçlar
   for(int j:{-1,1})for(int i=0;i<4;i++){
     float t=i/3.f;
     V a=H(j*.4f,.5f,-.1f), b=H(j*.70f,.45f,.2f-.55f*t), c=H(j*.70f,.25f,.15f-.55f*t), e=H(j*.62f,.12f,.12f-.5f*t);
     lock(a,b,c,e,.15f,L.hair,H.B.x);
   }
 }
}
void yard(Stage&d){
 d.box(SET,{0,-.32f,-3.33f},{9,.321f,6.78f},leaf);
 // okul binası
 d.box(PANE,{0,1.25f,-6.2f},{5.2f,1.6f,.4f},rgb(0xf3d9a4));
 d.box(PANE,{0,2.95f,-6.2f},{5.4f,.12f,.5f},rgb(0xc2410c));
 for(int r=0;r<2;r++)for(int i=-5;i<=5;i++) d.box(PANE,{i*.9f,.85f+1.05f*r,-5.78f},{.28f,.32f,.03f},rgb(0x7cc4f0));
 d.box(PANE,{0,.55f,-5.78f},{.45f,.6f,.04f},rgb(0x7c4a2a));
 for(int i=-11;i<=11;i++){
    float x=i*.82f;
    V q={x,.371f,.15f*sinf(i*1.57f)-2.301f};
    d.box(PANE,q,{.077f,.564f,.061f},cream,rz(.114f*bipolar(i)));
    if(i%2)for(int j=0;j<3;j++){
       V o=q+V{.178f*(j-1),.119f+.271f*rnd(317*j+i),.16f};
       d.bar(PANE,o-Y,o,.016f,mint);
       for(int n=0;n<5;n++)bead(d,PANE,o+wheel(n*tau/5)*.082f,.066f,i%3?rose:cream,8);
       bead(d,PANE,o+Z*.052f,.047f,butter,8);
    }
 }
 for(int j=0;j<2;j++)d.box(PANE,{0,.287f+.365f*j,-2.34f},{9,.043f,.031f},cream);
 for(int i=0;i<140;i++){
    V q={5.2f*bipolar(i*1131),0,1.56f*bipolar(i*47)};
    if(abs(q.x)<2.2f&&q.z>-1.2f)continue;
    for(int j=-1;j<2;j++)d.ell(PANE,q,{.031f,.063f+.079f*rnd(i*7),.028f},i%2?mint:leaf,rz(.481f*j),8);
 }
}
void Stage::run(int fi){
 frame=fi;verts.clear();faces.clear();
 float f=fi;
 V atE={-1.02f,0,.1f}, atK={1.02f,0,.1f};
 Pose pe=pose(f,atE,.28f,0,false), pk=pose(f,atK,-.28f,11,true);
 float travel=s(0,359,f), push=s(150,200,f)*(1-s(300,345,f));
 V target={0,1.05f+.1f*push,0};
 view(target+V{.9f-1.8f*travel,1.15f+.2f*push,9.2f-1.4f*push},target,7.9f-1.4f*push,(pe.head.p+pk.head.p)*.5f,13.f);
 sun({-.361f,1,.621f},{0,1.161f,0},6.4f);keep=.791f;softness=.097f;aoStrength=.471f;
 grain=1.2f;vignette=.25f;exposure=1.05f;bloom=.03f;
 yard(*this);
 legs(*this,pe,ELA,atE);torso(*this,pe,ELA);arms(*this,pe,ELA);head(*this,pe,ELA);
 legs(*this,pk,KAAN,atK);torso(*this,pk,KAAN);arms(*this,pk,KAAN);head(*this,pk,KAAN);
 raster<true>();raster<false>();resolve();print();
}
int main(int argc,char**argv){
 if(argc!=6)return 2;
 Stage d('c',atoi(argv[2]),atoi(argv[3]));
 for(int i=0;i<atoi(argv[5]);i++)d.run(atoi(argv[4])+i);
}
