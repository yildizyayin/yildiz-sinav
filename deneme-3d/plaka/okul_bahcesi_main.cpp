#include "atelier.hpp"
int SEASON=0; // 0 ilkbahar 1 yaz 2 sonbahar 3 kış 4 akşam
const V skin=rgb(0xffc79b),rose=rgb(0xf76c7d),shell=rgb(0xffebe1),ink=rgb(0x351c43),plum=rgb(0x6a3472),
 hair=rgb(0x4d388b),crown=rgb(0x8462d5),coral=rgb(0xe44e41),butter=rgb(0xffc939),leaf=rgb(0x86c929),
 mint=rgb(0x3cbe8a),glove=rgb(0x4265a6),brown=rgb(0x955039),cream=rgb(0xfff1c9),skyblue=rgb(0x79dbdb);
V Stage::background(float x,float y){
 V r=norm(cam.axes*V{x-rw*.5f,rh*.5f-y,-cam.focal});
 V lo[5]={V{300,262,214},V{290,270,240},V{300,240,190},V{235,240,250},V{330,190,140}};
 V hi[5]={V{132,190,255},V{90,170,255},V{150,175,220},V{170,185,210},V{120,110,190}};
 return mix(lo[SEASON],hi[SEASON],s(-.11f,.32f,r.y));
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
    V g0[5]={rgb(0x84bd3f),rgb(0x6fb33a),rgb(0xa9a33f),rgb(0xeef2f7),rgb(0x7aa53a)};
    V g1[5]={rgb(0xcfe95e),rgb(0xb7e05a),rgb(0xd9a441),rgb(0xffffff),rgb(0xb9c95a)};
    V c=mix(g0[SEASON],g1[SEASON],s(-.473f,.996f,noise(p*2.45f)));
    float path=s(.9f,.7f,fabsf(p.x-.3f*sinf(p.z*.6f)));             // bahçe yolu
    c=mix(c,SEASON==3?rgb(0xdfe5ee):rgb(0xd9c3a0),path*(p.z>-5.f?1.f:0.f));
    if(SEASON==2){ float lf=s(.62f,.7f,noise(p*7.3f)); c=mix(c,rgb(0xe0752a),lf*.8f); }
    if(SEASON==0){ float fl=s(.78f,.82f,noise(p*9.1f)); c=mix(c,rgb(0xfff1f5),fl); }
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


// ===== Okul bahçesi plakaları (karakter yok): mevsim ve ışık =====
void tree(Stage&d,V at,float h,int i){
 V leafc[5]={rgb(0x5fb04a),rgb(0x3f9a3c),rgb(0xe07b2c),rgb(0xffffff),rgb(0x4f9a3f)};
 V leafc2[5]={rgb(0xf6b7cf),rgb(0x6cc94f),rgb(0xf3b23a),rgb(0xe8eef6),rgb(0x6fae4a)};
 d.solid(WOOD,at,at+Y*h*.55f,.12f,rgb(0x7a4a2a),.08f);
 for(int k=0;k<(SEASON==3?3:6);k++){
   V q=at+Y*(h*.62f+.25f*rnd(i*7+k))+V{.45f*bipolar(i*13+k),0,.35f*bipolar(i*29+k)};
   float r=.42f+.18f*rnd(i*31+k);
   V c=mix(leafc[SEASON],leafc2[SEASON],SEASON==0?(k%2?.8f:.1f):.35f*rnd(i*11+k));
   if(SEASON==3) c=rgb(0xf8fafc);
   d.ell(PANE,q,{r,r*.85f,r},c,{},16,.05f);
 }
 if(SEASON==3) for(int k=0;k<4;k++) d.bar(WOOD,at+Y*h*.5f,at+Y*h*.5f+V{.4f*bipolar(i+k*5),.5f,.3f*bipolar(i*3+k)},.03f,rgb(0x6b4226),6);
}
void school(Stage&d){
 d.box(SET,{0,-.32f,-3.33f},{12,.321f,9},leaf);
 V wall=SEASON==4?rgb(0xf0c48a):rgb(0xf3d9a4);
 d.box(PANE,{0,1.6f,-7.2f},{6.5f,1.9f,.4f},wall);
 d.box(PANE,{0,3.6f,-7.2f},{6.7f,.14f,.55f},SEASON==3?rgb(0xffffff):rgb(0xc2410c));
 for(int r=0;r<2;r++)for(int i=-6;i<=6;i++){ if(r==0&&abs(i)<1)continue; V win=SEASON==4?rgb(0xffd27a):rgb(0x7cc4f0); d.box(PANE,{i*.95f,1.05f+1.25f*r,-6.78f},{.3f,.38f,.03f},win); }
 d.box(PANE,{0,.75f,-6.78f},{.55f,.8f,.04f},rgb(0x7c4a2a));
 d.box(PANE,{0,1.8f,-6.75f},{1.2f,.16f,.03f},rgb(0x1e3a8a)); // okul tabelası
 d.bar(PANE,{-2.6f,0,-5.6f},{-2.6f,3.2f,-5.6f},.035f,rgb(0xd1d5db),8); // bayrak direği
 d.box(PANE,{-2.25f,2.95f,-5.6f},{.35f,.22f,.02f},rgb(0xe30a17));
 for(int i=-14;i<=14;i++){ // çit
    float x=i*.82f; V q={x,.371f,.15f*sinf(i*1.57f)-3.3f};
    d.box(PANE,q,{.077f,.564f,.061f},cream,rz(.08f*bipolar(i)));
 }
 for(int j=0;j<2;j++)d.box(PANE,{0,.287f+.365f*j,-3.34f},{12,.043f,.031f},cream);
 int tid=0; for(float x:{-5.2f,-3.6f,3.8f,5.4f}) tree(d,{x,0,-4.2f-.4f*rnd(tid*3)},2.6f+.4f*rnd(tid*5),tid),tid++;
 tree(d,{-6.3f,0,-1.6f},3.f,9); tree(d,{6.4f,0,-1.9f},3.2f,10);
 d.box(PANE,{-3.2f,.25f,-1.2f},{.9f,.06f,.25f},rgb(0x9a5b34)); // bank
 for(int j:{-1,1}) d.box(PANE,{-3.2f+.75f*j,.12f,-1.2f},{.05f,.12f,.2f},rgb(0x374151));
 if(SEASON!=3) for(int i=0;i<90;i++){ V q={6.2f*bipolar(i*1131),0,-1.5f+1.4f*bipolar(i*47)}; if(abs(q.x)<2.4f)continue;
    V c=SEASON==2?rgb(0xc77d2a):(i%2?mint:leaf); for(int j=-1;j<2;j++)d.ell(PANE,q,{.031f,.063f+.079f*rnd(i*7),.028f},c,rz(.481f*j),8); }
 if(SEASON==0) for(int i=0;i<16;i++){ V o={-5.f+10.f*rnd(i*91),.25f,-2.9f}; for(int n=0;n<5;n++)bead(d,PANE,o+wheel(n*tau/5)*.08f,.06f,i%2?rose:cream,8); bead(d,PANE,o+Z*.05f,.045f,butter,8);}
 if(SEASON==3) for(int i=0;i<12;i++) d.ell(PANE,{-5.5f+11.f*rnd(i*17),.05f,-2.f+1.5f*rnd(i*5)},{.35f,.12f,.3f},rgb(0xffffff),{},12); // kar yığınları
 if(SEASON==3){ // kardan adam
   V b={4.2f,0,-1.4f}; d.ell(PANE,b+Y*.32f,gray(.34f),rgb(0xffffff),{},18); d.ell(PANE,b+Y*.82f,gray(.24f),rgb(0xffffff),{},18);
   d.ell(PANE,b+V{0,.84f,.22f},{.03f,.03f,.12f},rgb(0xf97316),{},8); d.box(PANE,b+Y*1.1f,{.16f,.03f,.16f},rgb(0x111827)); d.box(PANE,b+Y*1.22f,{.1f,.12f,.1f},rgb(0x111827)); }
}
void Stage::run(int fi){
 frame=fi;verts.clear();faces.clear();
 SEASON=fi%5;
 V target={0,1.25f,-2.5f};
 view(V{0,1.55f,8.2f},target,9.5f,V{0,1.2f,-1.f},6.f);
 V sunDir[5]={{-.361f,1,.621f},{-.2f,1,.5f},{-.6f,.7f,.6f},{-.4f,.8f,.5f},{-.9f,.35f,.3f}};
 sun(sunDir[SEASON],{0,1.161f,-2},12.f);keep=.791f;softness=SEASON==3?.2f:.097f;aoStrength=.471f;
 grain=1.0f;vignette=.18f;exposure=SEASON==4?.95f:1.05f;bloom=SEASON==4?.06f:.03f;
 school(*this);
 raster<true>();raster<false>();resolve();print();
}
int main(int argc,char**argv){
 if(argc!=6)return 2;
 Stage d('c',atoi(argv[2]),atoi(argv[3]));
 for(int i=0;i<atoi(argv[5]);i++)d.run(atoi(argv[4])+i);
}
