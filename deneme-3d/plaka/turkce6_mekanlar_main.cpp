#include "atelier.hpp"
int SEASON=0; int SKYMODE=0; // 0 ilkbahar 1 yaz 2 sonbahar 3 kış 4 akşam
const V skin=rgb(0xffc79b),rose=rgb(0xf76c7d),shell=rgb(0xffebe1),ink=rgb(0x351c43),plum=rgb(0x6a3472),
 hair=rgb(0x4d388b),crown=rgb(0x8462d5),coral=rgb(0xe44e41),butter=rgb(0xffc939),leaf=rgb(0x86c929),
 mint=rgb(0x3cbe8a),glove=rgb(0x4265a6),brown=rgb(0x955039),cream=rgb(0xfff1c9),skyblue=rgb(0x79dbdb);
V Stage::background(float x,float y){
 V r=norm(cam.axes*V{x-rw*.5f,rh*.5f-y,-cam.focal});
 if(SKYMODE==1) return mix(V{4,6,14},V{14,18,40},s(-.11f,.32f,r.y));
 if(SKYMODE==2) return mix(V{20,90,130},V{6,40,80},s(-.11f,.5f,r.y));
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
    if(SKYMODE==1) return mix(q,rgb(0x8a8a8a),.25f*s(.4f,40,z-focus));
    return mix(q,SKYMODE==2?rgb(0x2a7fa8):rgb(0xffcfbb),.527f*s(.4f,12,z-focus));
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

// ===== İç mekânlar: sınıf, kütüphane, ev salonu (karakter yok) =====
V skyCol(){ V c[5]={rgb(0xbfe3ff),rgb(0x8fd0ff),rgb(0xd6dbe6),rgb(0xe6edf5),rgb(0xffa66b)}; return c[SEASON]; }
V leafCol(){ V c[5]={rgb(0xf5b8cf),rgb(0x4caf50),rgb(0xe8892d),rgb(0xffffff),rgb(0x3d7a3a)}; return c[SEASON]; }
void window3(Stage&d,V c,float w,float h){ // pencere + dışarıdaki ağaç
 d.box(PANE,c,{w+.08f,h+.08f,.05f},rgb(0xf8fafc));
 d.box(PANE,c+Z*.03f,{w,h,.03f},skyCol());
 d.ell(PANE,c+V{-w*.35f,-h*.25f,.05f},{w*.55f,h*.5f,.01f},leafCol(),{},16);
 if(SEASON==3) d.box(PANE,c+V{0,-h*.85f,.05f},{w,h*.15f,.01f},rgb(0xffffff));
 d.box(PANE,c+Z*.06f,{.03f,h,.02f},rgb(0xf8fafc)); d.box(PANE,c+Z*.06f,{w,.03f,.02f},rgb(0xf8fafc));
}
void room(Stage&d,V wall,V floor,V floor2){
 if(SEASON==4){ V w=rgb(0xffd2a0)*(1.f/255); wall=V{wall.x*w.x,wall.y*w.y,wall.z*w.z}*1.08f; floor=V{floor.x*w.x,floor.y*w.y,floor.z*w.z}*1.05f; }
 d.box(PANE,{0,-.1f,-1.f},{9,.1f,7},floor);
 for(int i=-9;i<=9;i++) d.box(PANE,{i*.9f,.002f,-1.f},{.012f,.002f,7},floor2); // parke çizgileri
 d.box(PANE,{0,3.f,-5.f},{9,3.1f,.1f},wall); d.box(PANE,{0,5.9f,-4.9f},{9,.12f,.05f},wall*.85f);
 d.box(PANE,{0,.12f,-4.88f},{9,.12f,.02f},floor2); // süpürgelik
 d.box(PANE,{-7.6f,3.f,0},{.1f,3.1f,6},wall*.93f); d.box(PANE,{7.6f,3.f,0},{.1f,3.1f,6},wall*.93f);
}
void books(Stage&d,V a,float w,int seed){ float x=-w; int k=0;
 V pal[6]={rgb(0xdc2626),rgb(0x2563eb),rgb(0x16a34a),rgb(0xf59e0b),rgb(0x7c3aed),rgb(0x0891b2)};
 while(x<w-.1f){ float bw=.05f+.04f*rnd(seed*31+k), bh=.2f+.1f*rnd(seed*7+k); d.box(PANE,a+V{x+bw,bh,0},{bw,bh,.13f},pal[hash32(seed*13+k)%6]); x+=2*bw+.01f; k++; } }
void shelf(Stage&d,V a,float w,int rows,int seed=0){ V wc=rgb(0x7a4a26);
 float h=rows*.62f+.1f; d.box(PANE,a+V{0,h*.5f,-.3f},{w,h*.5f,.03f},wc*.8f);
 for(int j:{-1,1}) d.box(PANE,a+V{w*j,h*.5f,0},{.04f,h*.5f,.32f},wc);
 for(int r=0;r<=rows;r++){ d.box(PANE,a+V{0,.05f+.62f*r,0},{w,.03f,.32f},wc); if(r<rows) books(d,a+V{0,.08f+.62f*r,0},w-.06f,seed+r); } }
void classroom(Stage&d){
 room(d,rgb(0xfdf0d5),rgb(0xc8915a),rgb(0xa8723f));
 d.box(PANE,{0,2.f,-4.86f},{2.6f,.95f,.05f},rgb(0x8b5a2b)); d.box(PANE,{0,2.f,-4.82f},{2.45f,.82f,.04f},rgb(0x1f5140)); // yazı tahtası
 for(int i=0;i<4;i++) d.box(PANE,{-1.6f+i*.9f,2.35f-.18f*(i%2),-4.78f},{.3f,.015f,.01f},rgb(0xe5f2ea));
 d.box(PANE,{0,1.02f,-4.74f},{2.4f,.03f,.08f},rgb(0x8b5a2b));
 d.box(PANE,{4.4f,2.1f,-4.86f},{1.1f,.75f,.04f},rgb(0xc69c6d)); // pano
 V nc[5]={rgb(0xfde68a),rgb(0xbbf7d0),rgb(0xbfdbfe),rgb(0xfecaca),rgb(0xe9d5ff)};
 for(int i=0;i<6;i++) d.box(PANE,{3.75f+.65f*(i%3),2.4f-.55f*(i/3),-4.8f},{.25f,.2f,.01f},nc[i%5],rz(.1f*bipolar(i)));
 d.box(PANE,{-2.9f,3.55f,-4.86f},{.5f,.33f,.02f},rgb(0xe30a17)); // bayrak
 d.ell(PANE,{2.9f,3.75f,-4.86f},{.28f,.28f,.03f},rgb(0xffffff),{},20); d.ell(PANE,{2.9f,3.75f,-4.89f},{.32f,.32f,.02f},rgb(0x1f2937),{},20); // saat
 d.bar(PANE,{2.9f,3.75f,-4.82f},{2.9f,3.93f,-4.82f},.015f,rgb(0x111827),4); d.bar(PANE,{2.9f,3.75f,-4.82f},{3.02f,3.75f,-4.82f},.015f,rgb(0x111827),4);
 window3(d,{-4.6f,2.1f,-4.84f},.6f,.8f);
 d.box(PANE,{-1.2f,.42f,-3.9f},{.8f,.04f,.4f},rgb(0x9a5b34)); for(int j:{-1,1})for(int k:{-1,1}) d.box(PANE,{-1.2f+.7f*j,.2f,-3.9f+.32f*k},{.03f,.2f,.03f},rgb(0x374151)); // öğretmen masası
 for(int r=0;r<2;r++) for(int c:{-1,1}){ V p={c*(3.6f+.6f*r),0,-2.4f+1.6f*r}; // sıralar
   d.box(PANE,p+Y*.5f,{.75f,.035f,.32f},rgb(0xd6a56b)); d.box(PANE,p+V{0,.3f,0},{.72f,.2f,.02f},rgb(0x4b5563));
   for(int j:{-1,1}) d.box(PANE,p+V{.68f*j,.25f,0},{.03f,.25f,.28f},rgb(0x4b5563)); }
 shelf(d,{-5.6f,0,-4.6f},.6f,3);
}
void library(Stage&d){
 room(d,rgb(0xe9dcc5),rgb(0x9c6b3f),rgb(0x7f5530));
 for(int s=-2;s<=2;s++){ if(s==0)continue; float x=s*2.f-(s>0?-.1f:.1f); // raflar
   shelf(d,{x,0,-4.6f},.9f,5,s*11); }
 window3(d,{0,2.3f,-4.84f},.7f,1.f);
 d.box(PANE,{0,3.85f,-4.86f},{1.4f,.2f,.03f},rgb(0x1e3a8a)); // KÜTÜPHANE tabelası yeri (yazısız)
 d.box(PANE,{0,.62f,-2.6f},{1.5f,.05f,.6f},rgb(0xb07a45)); for(int j:{-1,1}) d.box(PANE,{1.3f*j,.3f,-2.6f},{.06f,.3f,.5f},rgb(0x7f5530)); // okuma masası
 d.ell(PANE,{-.4f,.75f,-2.6f},{.18f,.08f,.12f},rgb(0x2563eb),{},12); d.box(PANE,{.5f,.7f,-2.5f},{.22f,.03f,.16f},rgb(0xf8fafc),ry(.3f));
 d.solid(PANE,{.9f,.67f,-2.8f},{.9f,1.1f,-2.8f},.03f,rgb(0x374151)); d.ell(PANE,{.9f,1.15f,-2.8f},{.16f,.1f,.16f},rgb(0xfacc15),{},14); // lamba
 for(int j:{-1,1}){ V p={5.4f*j,0,-2.6f}; d.solid(PANE,p,p+Y*.5f,.25f,rgb(0xb45309),.2f); for(int k=0;k<6;k++) d.ell(PANE,p+V{.2f*bipolar(k+j*9),.75f+.25f*rnd(k),.15f*bipolar(k*3)},{.18f,.3f,.12f},rgb(0x2f855a),rz(.4f*bipolar(k*5)),10); }
}
void livingroom(Stage&d){
 room(d,rgb(0xd7ecef),rgb(0xd4a373),rgb(0xb8875a));
 d.ell(PANE,{0,.01f,-2.2f},{3.2f,.01f,1.3f},rgb(0xc2410c),{},32); d.ell(PANE,{0,.02f,-2.2f},{2.8f,.01f,1.05f},rgb(0xfbbf77),{},32); // halı
 V sc=rgb(0x3b82f6); // kanepe
 d.box(PANE,{-2.8f,.35f,-4.3f},{1.6f,.2f,.45f},sc); d.box(PANE,{-2.8f,.85f,-4.65f},{1.6f,.4f,.15f},sc*.9f);
 for(int j:{-1,1}) d.box(PANE,{-2.8f+1.62f*j,.6f,-4.3f},{.15f,.32f,.45f},sc*.85f);
 d.ell(PANE,{-3.6f,.75f,-4.4f},{.28f,.24f,.1f},rgb(0xfde047),{},12); d.ell(PANE,{-2.0f,.75f,-4.4f},{.28f,.24f,.1f},rgb(0xf472b6),{},12);
 window3(d,{2.6f,2.2f,-4.84f},1.1f,.9f);
 for(int j:{-1,1}) d.box(PANE,{2.6f+1.3f*j,2.1f,-4.75f},{.25f,1.2f,.04f},rgb(0xfca5a5)); // perde
 d.box(PANE,{-2.8f,2.3f,-4.86f},{.6f,.45f,.03f},rgb(0x92400e)); d.box(PANE,{-2.8f,2.3f,-4.83f},{.5f,.35f,.02f},rgb(0x7dd3fc)); d.ell(PANE,{-2.8f,2.2f,-4.8f},{.35f,.15f,.01f},rgb(0x65a30d),{},12); // tablo
 shelf(d,{5.4f,0,-4.6f},.7f,3,20);
 d.solid(PANE,{4.2f,0,-4.4f},{4.2f,1.7f,-4.4f},.03f,rgb(0x374151)); d.solid(PANE,{4.2f,1.6f,-4.4f},{4.2f,2.f,-4.4f},.28f,SEASON==4?rgb(0xfde68a):rgb(0xfef3c7),.12f); // lambader
 d.ell(PANE,{-5.4f,.0f,-4.2f},{.3f,.4f,.3f},rgb(0x9a3412),{},12); for(int k=0;k<5;k++) d.ell(PANE,{-5.4f+.25f*bipolar(k),.75f+.2f*rnd(k),-4.2f},{.12f,.35f,.06f},rgb(0x16a34a),rz(.5f*bipolar(k*3)),10);
 d.box(PANE,{0,.32f,-2.2f},{.9f,.05f,.45f},rgb(0x8b5a2b)); for(int j:{-1,1}) d.box(PANE,{.8f*j,.15f,-2.2f},{.05f,.15f,.38f},rgb(0x5b3a1e)); // sehpa
}

// ===== Türkçe 6 · bölüm 2–4 mekânları =====
void corridor(Stage&d){
 V wall=rgb(0xf6e7c8), floor=rgb(0x9fb0c4);
 d.box(PANE,{0,-.1f,-7.5f},{4.2f,.1f,12.f},floor);
 for(int i=-14;i<=3;i++) d.box(PANE,{0,.002f,i*1.f},{4.2f,.002f,.01f},rgb(0xb6c2d1));
 for(int j:{-1,1}){ d.box(PANE,{4.f*j,2.f,-7.5f},{.1f,2.2f,12.f},wall*.95f); d.box(PANE,{3.88f*j,.12f,-7.5f},{.02f,.12f,12.f},rgb(0x94a3b8)); }
 d.box(PANE,{0,4.1f,-7.5f},{4.2f,.1f,12.f},rgb(0xe2e8f0)); // tavan
 for(int k=0;k<6;k++) d.box(PANE,{0,4.f,-1.f-3.2f*k},{.6f,.02f,.25f},rgb(0xfffbeb)); // lambalar
 d.box(PANE,{0,2.f,-19.f},{4.2f,2.2f,.1f},wall); window3(d,{0,2.1f,-18.88f},1.4f,1.f); // uçta pencere
 V lc[3]={rgb(0x2563eb),rgb(0x0d9488),rgb(0xf59e0b)};
 for(int j:{-1,1}) for(int k=0;k<9;k++){ float z=-1.6f-1.25f*k; // dolaplar ve kapılar
   if(k%4==1){ d.box(PANE,{3.86f*j,1.05f,z},{.04f,1.05f,.55f},rgb(0x8b5a2b)); d.box(PANE,{3.82f*j,1.4f,z},{.02f,.25f,.2f},rgb(0xbfe3ff)); d.ell(PANE,{3.8f*j,1.f,z+.38f*j},{.04f,.04f,.04f},rgb(0xfacc15),{},8); }
   else { d.box(PANE,{3.82f*j,.85f,z},{.08f,.85f,.55f},lc[(k+(j>0))%3]); d.box(PANE,{3.73f*j,1.3f,z},{.01f,.08f,.3f},rgb(0x1e293b)); d.box(PANE,{3.73f*j,.6f,z},{.01f,.08f,.3f},rgb(0x1e293b)); }
   if(k%4==3){ d.box(PANE,{3.86f*j,2.45f,z},{.03f,.45f,.6f},rgb(0xc69c6d)); for(int n=0;n<4;n++) d.box(PANE,{3.83f*j,2.6f-.35f*(n/2),z-.25f+.5f*(n%2)},{.01f,.13f,.18f},n%2?rgb(0xfde68a):rgb(0xbbf7d0)); }
 }
 // hoparlör (sağ duvarda, yüksekte)
 d.box(PANE,{3.8f,3.4f,-2.4f},{.12f,.28f,.38f},rgb(0x334155)); d.ell(PANE,{3.67f,3.4f,-2.4f},{.02f,.17f,.17f},rgb(0x0f172a),{},16);
}
void kaanRoom(Stage&d){
 room(d,rgb(0xdbeafe),rgb(0xb8875a),rgb(0x9a6a40));
 window3(d,{-3.4f,2.4f,-4.84f},.9f,.85f); for(int j:{-1,1}) d.box(PANE,{-3.4f+1.1f*j,2.3f,-4.76f},{.2f,1.1f,.03f},rgb(0x93c5fd));
 shelf(d,{3.6f,0,-4.6f},.9f,4,40);
 d.box(PANE,{0,.75f,-4.3f},{1.5f,.04f,.5f},rgb(0xf1f5f9)); for(int j:{-1,1}) d.box(PANE,{1.4f*j,.37f,-4.3f},{.05f,.37f,.45f},rgb(0x64748b)); // masa
 d.box(PANE,{.2f,1.3f,-4.6f},{.65f,.4f,.03f},rgb(0x111827)); d.box(PANE,{.2f,1.3f,-4.56f},{.6f,.35f,.01f},rgb(0x38bdf8)); d.box(PANE,{.2f,.9f,-4.6f},{.05f,.12f,.03f},rgb(0x374151)); // ekran
 d.box(PANE,{.1f,.8f,-4.1f},{.4f,.015f,.13f},rgb(0x334155)); // klavye
 for(float a:{0.f,2.1f,4.2f}) d.bar(PANE,{-1.9f,0,-3.4f},{-1.9f+.35f*cosf(a),0,-3.4f+.35f*sinf(a)},.02f,rgb(0x111827),5);
 d.bar(PANE,{-1.9f,0,-3.4f},{-1.9f,1.5f,-3.4f},.025f,rgb(0x111827),6); d.box(PANE,{-1.9f,1.6f,-3.4f},{.16f,.1f,.08f},rgb(0x111827)); d.ell(PANE,{-1.9f,1.6f,-3.3f},{.05f,.05f,.03f},rgb(0x60a5fa),{},10); // kamera
 d.bar(PANE,{1.9f,0,-3.6f},{1.9f,1.7f,-3.6f},.025f,rgb(0x111827),6); d.ell(PANE,{1.9f,1.95f,-3.6f},{.3f,.3f,.03f},rgb(0xfef9c3),{},24); d.ell(PANE,{1.9f,1.95f,-3.58f},{.2f,.2f,.03f},rgb(0xdbeafe),{},24); // halka ışık
 d.box(PANE,{-.2f,2.6f,-4.86f},{.7f,.45f,.02f},rgb(0x1e1b4b)); for(int k=0;k<7;k++) d.ell(PANE,{-.8f+.2f*k,2.4f+.3f*rnd(k*5),-4.83f},{.03f,.03f,.01f},rgb(0xfde68a),{},6); // yıldız posteri
 d.ell(PANE,{0,.01f,-2.6f},{2.f,.01f,.9f},rgb(0x22c55e),{},28);
}
void stork(Stage&d,V p,float s,float fly,float yaw){
 M R=ry(yaw);
 auto T=[&](V q){ V r=R*q; return p+r*s; };
 d.ell(PANE,T({0,0,0}),V{.32f,.16f,.16f}*s,rgb(0xffffff),R,14);
 d.bar(PANE,T({.28f,.05f,0}),T({.45f,.28f,0}),.05f*s,rgb(0xffffff),8); d.ell(PANE,T({.48f,.3f,0}),gray(.07f*s),rgb(0xffffff),{},10);
 d.bar(PANE,T({.53f,.3f,0}),T({.78f,.22f,0}),.025f*s,rgb(0xef4444),6);
 if(fly>0){ for(int j:{-1,1}){ d.ell(PANE,T({0,.02f,.42f*j}),V{.16f,.02f,.36f}*s,rgb(0xffffff),R,12); d.ell(PANE,T({-.08f,.02f,.72f*j}),V{.13f,.02f,.18f}*s,rgb(0x111827),R,10);} d.bar(PANE,T({-.3f,0,0}),T({-.75f,-.05f,0}),.015f*s,rgb(0xef4444),5); }
 else { d.ell(PANE,T({-.12f,.06f,0}),V{.18f,.08f,.17f}*s,rgb(0x111827),R,10); for(int j:{-1,1}) d.bar(PANE,T({0,-.1f,.06f*j}),T({0,-.85f,.06f*j}),.015f*s,rgb(0xef4444),5); }
}
void hills(Stage&d,V g1,V g2){
 d.box(PANE,{0,-.1f,-42},{80,.1f,48},g1);
 for(int i=0;i<9;i++) d.ell(PANE,{-40.f+10.f*i+4*bipolar(i),-1.f,-30.f-8*rnd(i*3)},{9.f+3*rnd(i),3.f+2*rnd(i*7),6},mix(g1,g2,rnd(i*11)),{},20);
}
void migration(Stage&d){ // belgesel: gökyüzünde göç
 hills(d,rgb(0xb7a04a),rgb(0x7d8f3a));
 for(int i=0;i<9;i++){ int r=i/2+1, side=(i%2)?1:-1; if(i==0)r=0; V p={-2.f+ .9f*r, 2.6f-.25f*r, -6.f+ (i? side*.9f*r:0)}; stork(d,p,.9f,1,-.25f); }
 for(int i=0;i<6;i++) stork(d,{4.f+.8f*i,3.4f+.15f*(i%2),-14.f-1.5f*i},.9f,1,-.2f);
}
void shore(Stage&d){ // belgesel: kıyı
 d.box(PANE,{0,-.15f,-40},{80,.1f,50},rgb(0x1d6fa3)); // deniz
 d.box(PANE,{0,-.06f,-1.5f},{80,.05f,4.5f},rgb(0x7cc6d6)); // sığ su
 d.box(PANE,{0,-.02f,4.f},{80,.05f,2.f},rgb(0xe9d8a6)); // kum
 for(int i=0;i<5;i++) stork(d,{-3.5f+1.8f*i,.85f,-1.5f-1.2f*rnd(i*7)},1.f,0,(i%2?.4f:-.5f)+.0f);
 for(int i=0;i<40;i++){ V q={-7.f+14.f*rnd(i*13),0,2.6f+1.f*rnd(i*5)}; d.bar(PANE,q,q+V{.05f*bipolar(i),.6f+.4f*rnd(i),0},.02f,rgb(0x65a30d),4); }
 d.ell(PANE,{-14,0,-30},{10,2.5f,4},rgb(0x6b8e5a),{},18);
}
void pond(Stage&d){ // belgesel: akşam gölet
 hills(d,rgb(0x2f4a24),rgb(0x22381b));
 d.ell(PANE,{0,.02f,-3.f},{6.5f,.02f,2.6f},rgb(0xf3a46b),{},40); d.ell(PANE,{0,.025f,-3.f},{5.5f,.02f,2.f},rgb(0x8a6fb0),{},40);
 for(int i=0;i<6;i++) stork(d,{-3.f+1.2f*i,.85f,-1.2f-1.5f*rnd(i*3)},.9f,0,i%2?.5f:-.4f);
 for(int i=0;i<60;i++){ float a=rnd(i*7)*6.28f; V q={6.6f*cosf(a),0,-3.f+2.7f*sinf(a)}; if(q.z>-1.f&&fabsf(q.x)<4)continue; d.bar(PANE,q,q+V{0,.7f+.5f*rnd(i),0},.025f,rgb(0x3f6212),4); }
 tree(d,{-6.5f,0,-6.f},3.f,3); tree(d,{6.8f,0,-6.5f},3.4f,4);
}

void kelp(Stage&d){ // belgesel: deniz altındaki orman
 d.box(PANE,{0,-.1f,-30},{60,.1f,36},rgb(0xd9c28a));
 for(int i=0;i<70;i++){ float x=-9.f+18.f*rnd(i*31), z=-2.f-14.f*rnd(i*17); float h=3.f+4.f*rnd(i*7); V b={x,0,z};
   for(int k=0;k<12;k++){ float u=k/11.f; V q=b+V{.35f*sinf(u*3.f+i),h*u,.2f*cosf(u*2.f+i)}; d.ell(PANE,q,{.12f,.28f,.05f},mix(rgb(0x2f7d32),rgb(0x9ccc65),u*.6f+.2f*rnd(i)),rz(.3f*sinf(u*4+i)),8); } }
 for(int i=0;i<24;i++){ V p={-6.f+12.f*rnd(i*13),1.f+3.f*rnd(i*5),-3.f-6.f*rnd(i*3)}; V c=i%3?rgb(0xff8f00):rgb(0xfdd835);
   d.ell(PANE,p,{.22f,.11f,.08f},c,{},10); d.ell(PANE,p+V{-.24f,0,0},{.08f,.09f,.02f},c,{},6); }
 for(int i=0;i<30;i++) d.ell(PANE,{-8.f+16.f*rnd(i*41),.05f,-1.f-10.f*rnd(i*9)},{.3f,.15f,.3f},rgb(0x8d6e63),{},10);
}
void moon(Stage&d,bool earth){
 d.box(PANE,{0,-.1f,-114},{300,.1f,120},rgb(0x9e9e9e));
 for(int i=0;i<26;i++){ V c={-10.f+20.f*rnd(i*23),0,-2.f-20.f*rnd(i*11)}; float r=.4f+1.4f*rnd(i*5);
   d.ell(PANE,c+Y*.01f,{r,.02f,r*.8f},rgb(0x6d6d6d),{},20); d.ell(PANE,c,{r*1.15f,.12f,r*.95f},rgb(0xb0b0b0),{},20); d.ell(PANE,c+Y*.02f,{r*.95f,.11f,r*.78f},rgb(0x757575),{},20); }
 for(int i=0;i<40;i++) d.ell(PANE,{-10.f+20.f*rnd(i*71),.05f,-1.f-15.f*rnd(i*19)},gray(.08f+.15f*rnd(i)),rgb(0x8a8a8a),{},8);
 for(int i=0;i<120;i++){ V p={-40.f+80.f*rnd(i*97),6.f+14.f*rnd(i*53),-38.f}; d.ell(PANE,p,gray(.05f+.05f*rnd(i)),rgb(0xffffff),{},6); }
 if(earth){ V e={5.f,7.5f,-30.f}; d.ell(PANE,e,gray(2.6f),rgb(0x1e88e5),{},28); for(int k=0;k<7;k++) d.ell(PANE,e+V{2.f*bipolar(k*3),2.f*bipolar(k*7),2.2f},{.9f,.5f,.3f},rgb(0x43a047),{},12); for(int k=0;k<6;k++) d.ell(PANE,e+V{2.f*bipolar(k*11),2.f*bipolar(k*13),2.5f},{.8f,.2f,.2f},rgb(0xffffff),{},10); }
 // ayak izleri
 for(int k=0;k<8;k++) d.ell(PANE,{-1.5f+.4f*k,.015f,1.f-.6f*k},{.09f,.01f,.16f},rgb(0x5f5f5f),{},10);
}
void Stage::run(int fi){
 frame=fi;verts.clear();faces.clear();
 int SC=fi/5; SEASON=fi%5; SKYMODE= SC>=9?1:(SC==8?2:0);
 if(SC==3) view(V{0,1.7f,7.f},{0,1.6f,-6.f},8.5f,V{0,1.2f,-2.f},6.f);
 else if(SC>=5) view(V{0,1.6f,8.2f},{0,1.8f,-4.f},13.f,V{0,1.2f,-1.f},6.f);
 else view(V{0,1.7f,8.2f},{0,1.5f,-2.5f},12.f,V{0,1.2f,-1.f},6.f);
 sun(SC==7?V{-.7f,.45f,-.6f}:SEASON==4?V{.8f,.35f,.6f}:V{-.5f,1,.7f},{0,1.161f,-2},SC>=5?30.f:12.f);keep=.85f;softness=.25f;aoStrength=.5f;
 grain=1.0f;vignette=.2f;exposure=SEASON==4?.9f:1.05f;bloom=SEASON==4?.06f:.03f;
 fogAmount=.48f; fogColour=rgb(0xbcc3ab); zenith=rgb(0x4c716e); horizon=rgb(0xe7ca79); if(SC>=9){ fogAmount=0; zenith=rgb(0x9aa0aa); horizon=rgb(0xa0a0a0); } if(SC==8){ fogColour=rgb(0x1e5f8a); fogAmount=.6f; }
 if(SC==0)classroom(*this); else if(SC==1)library(*this); else if(SC==2)livingroom(*this);
 else if(SC==3)corridor(*this); else if(SC==4)kaanRoom(*this); else if(SC==5)migration(*this); else if(SC==6)shore(*this); else if(SC==7)pond(*this);
 else if(SC==8)kelp(*this); else if(SC==9)moon(*this,false); else moon(*this,true);
 raster<true>();raster<false>();resolve();print();
}
int main(int argc,char**argv){
 if(argc!=6)return 2;
 Stage d('c',atoi(argv[2]),atoi(argv[3]));
 for(int i=0;i<atoi(argv[5]);i++)d.run(atoi(argv[4])+i);
}
