// The cabinet uses the same proportions and camera as the printed hero.
export const computer = `#version 300 es
precision highp float;
out vec4 pixel;
uniform vec2 tilt, resolution;
uniform sampler2D poster;
uniform float time, boot, press, intake, pulse, face, storm;
vec3 well(vec2 q);

float box(vec2 p,vec2 b,float r) {
  vec2 q=abs(p)-b+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float join(float a,float b,float r) {
  vec2 q=vec2(a,b)+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

// 0 porcelain, 1 CRT, 2 switch, 3 grille, 4 slots, 5 feet.
float material;
float cabinet(vec3 p) {
  float x=p.x*(1.+.047*p.y),y=p.y,z=p.z+.061*y;
  float d=join(box(vec2(x,y),vec2(1.015,.94),.31),abs(z)-.776,.183);
  material=0.;
  if(z>.42){
    vec2 q=p.xy-vec2(0,.145);
    float cut=box(q,vec2(.789,.607),.264);
    d=join(d,-join(cut,.625-z,.07),.035);
    float face=z-.825+dot(q*q,vec2(.103,.143));
    float glass=join(cut+.009,max(.606-z,face),.069);
    d=max(d,.009-length(vec2(y+.653,(z-.776)*.64)));
    vec2 key=p.xy-vec2(.555,-.638);
    d=max(d,-join(box(key,vec2(.154,.148),.059),.662-z,.022));
    float button=join(box(key,vec2(.137,.131),.045),abs(z-.757+.054*press)-.064,.034);
    if(glass<d){d=glass;material=1.;}
    if(button<d){d=button;material=2.;}
  }
  if(abs(x)>.81 && abs(p.z)<.49){
    vec2 q=vec2(p.z-.01,y-.102);
    float plate=box(q,vec2(.43,.535),.132);
    if(plate<.045){
      float row=clamp(round(q.y/.124),-3.,3.);
      float slot=box(q-vec2(0.,row*.124),vec2(.342,.038),.032);
      if(plate<0.)material=3.;
      d=max(d,.005-length(vec2(plate,abs(x)-1.015)));
      d=join(d,-join(slot,.913-abs(x),.012),.008);
      if(slot<.002)material=4.;
    }
  }
  float foot=join(box(abs(p.xz)-vec2(.736,.478),vec2(.165+.15*(y+1.),.161),.06),abs(y+.984)-.126,.046);
  if(foot<d){d=foot;material=5.;}
  return d;
}
float prompt(vec2 p) {
  vec2 cell=floor(vec2(p.x+.442,.407-p.y)*20.);
  float row=cell.y, col=cell.x;
  float d=col-min(row,9.-row);
  if(row<0. || row>9.)return 0.;
  if(row>=8. && col>=10. && col<17.)return 1.;
  return d>=0. && d<3. ? 1.:0.;
}
// Hex digits in a 3 by 5 dot matrix.
float dump(vec2 q,float frame) {
  const int glyphs[16]=int[16](31599,11415,29671,29647,23497,31183,31215,29257,
                               31727,31695,31725,27566,31015,27502,31207,31204);
  vec2 cell=(q+vec2(.72,.38))*vec2(11.,7.)-vec2(0.,floor(time*(5.+boot*12.)));
  vec2 id=floor(cell);
  float row=hash(vec2(id.y,frame));
  if(id.x>8.+8.*row || id.x<0.)return 0.;
  ivec2 bit=ivec2(fract(cell)*vec2(4.,7.));
  if(bit.x>=3 || bit.y>=5)return 0.;
  int digit=int(hash(id+floor(frame*.3))*16.);
  return float((glyphs[digit]>>(bit.y*3+2-bit.x))&1)*(.45+row);
}
float shine(vec3 r,vec3 l,float k){return pow(sat(dot(r,normalize(l))),k);}
vec3 shade(vec3 p,vec3 ray,float m){
  vec2 e=vec2(.0015,0.);
  vec3 n=normalize(vec3(cabinet(p+e.xyy)-cabinet(p-e.xyy),cabinet(p+e.yxy)-cabinet(p-e.yxy),cabinet(p+e.yyx)-cabinet(p-e.yyx)));
  float ao=0.;
  for(int i=0;i<4;i++){
    float t=.018+.023*float(i*i);
    ao+=sat(1.-cabinet(p+n*t)/t);
  }
  ao=exp(-.59*ao);
  vec3 r=reflect(ray,n);
  float rim=sq(1.-sat(-dot(n,ray)));
  float grain=hash(floor(p.xy*145.))-.5;
  if(m==1.){
    vec2 q=p.xy;
    float frame=floor(time*17.);
    float tear=hash(vec2(floor(q.y*19.),frame));
    q.x+=boot*(.054*sin(frame+q.y*17.)+step(.76,tear)*.49*(tear-.58));
    float lit=prompt(q)*(1.-smoothstep(.27,.84,boot));
    float aura=0.;
    for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
      vec2 o=vec2(i,j);
      aura+=prompt(q+o*.032)*exp(-.29*dot(o,o))*.095;
    }
    vec2 reflection=q+vec2(.18*r.x,.19*r.y)-vec2(.545,.58)+tilt*1.2;
    reflection.x+=.22*reflection.y;
    float softbox=1.-smoothstep(-.036,.038,box(reflection,vec2(.263,.092),.028));
    softbox*=.38+.62*smoothstep(.007,.017,abs(reflection.x-.108));
    float edge=bell((q.x+.70-.14*q.y)/.055)*bell((q.y-.29)/.33);
    float scan=bell((q.y-.74+1.25*fract(time*1.7))*18.);
    float data=dump(q,frame)*smoothstep(.06,.65,boot);
    vec3 c=vec3(.066,.013,.035)+vec3(.12,.04,.076)*bell((p.y-.66)/.32);
    c+=vec3(.98,.60,.53)*(.93*softbox+.51*edge+.55*rim+.14*shine(r,vec3(-.85,.46,.4),8.));
    c+=vec3(1.,.18,.085)*(aura*.4*(1.-boot)+boot*(.1+scan*.48));
    c+=vec3(1.,.93,.72)*lit+vec3(1.5,.49,.27)*data;
    c.r+=prompt(q+vec2(boot*.12,0.))*boot;
    c.gb+=vec2(.64,.78)*prompt(q-vec2(boot*.09,0.))*boot*(1.-boot);
    c+=vec3(1.,.34,.21)*step(.92,tear)*boot*(.2+grain);
    c+=vec3(.14,.025,.012)*pulse*(.25+boot);
    if(intake>0.){
      vec3 tunnel=well(p.xy)+vec3(.21,.095,.065)*(softbox+edge);
      c=mix(c,tunnel,intake);
    }
    return c*ao*(.88+.12*sin(p.y*276.))+grain*.065;
  }
  vec3 key=normalize(vec3(-.61,.9,.58)),fill=normalize(vec3(.9,.7,-.4));
  float a=sat(dot(n,key)), b=sat(dot(n,fill));
  float spec=shine(r,key,14.)*.32+shine(r,fill,25.)*.3;
  vec3 c=vec3(.69,.314,.244)+vec3(.47,.66,.578)*a+vec3(.39,.25,.18)*b;
  c+=vec3(.35,.27,.19)*(spec+rim+.23*p.y);
  c-=vec3(.025,.09,.13)*max(0.,n.y);
  c-=vec3(.18,.21,.16)*sat((abs(n.x)-.55)*2.2);
  if(m==3. || m==5. || m==2.){
    c=vec3(.48,.012,.05)+vec3(.58,.128,.075)*a+vec3(.29,.034,.063)*b;
    c+=vec3(1.,.66,.56)*(spec*1.55+rim*.46+shine(r,vec3(.51,.8,.4),60.));
    if(m==2.)c+=vec3(.39,.16,.062)*(.4+boot+.45*pulse)+.21*bell((p.y+.54)*36.);
    if(m==5.)c*=.80;
  }
  if(m==4.)c=vec3(.22,.007,.029)*(.5+a+b);
  if(p.z>.56)c+=vec3(1.,.085,.02)*boot*.64*bell(length(p.xy-vec2(.555,-.638))/.26);
  c*=ao;
  c+=vec3(1.,.055,.018)*intake*(.48+.23*pulse)*bell((p.z-.74)*13.)*
    bell(box(p.xy-vec2(0.,.145),vec2(.79,.61),.26)*8.);
  float red=1.-smoothstep(.25,1.,c.g);
  c+=vec3(.26,-.075,-.03)*red;
  c+=vec3(.12,.052,.04)*smoothstep(.2,.74,c.g);
  return c+grain*.092;
}
// Anchor the two-colour dot screen to points on the ceramic and glass.
vec3 printInk(vec3 c,vec3 hit,float m){
  vec2 uv=vec2(hit.x-.45*hit.z,hit.y-.11*hit.z)*29.;
  float grid=cos(6.283*uv.x)*cos(6.283*uv.y);
  float ink=smoothstep(.08,.98,abs(grid))*sign(grid);
  float paper=hash(floor(uv*3.))-.5;
  float value=dot(c,vec3(.3,.55,.15));
  float strength=.063+.24*bell((value-.48)*3.);
  if(m==1.)strength*=.45*smoothstep(.04,.24,value);
  return c+strength*(ink+paper*.32)*vec3(.64,1.,.94);
}

// Project each surface point back through the camera that lit the printed cabinet.
vec2 printedPoint(vec3 p) {
  vec3 eye=normalize(vec3(.41,.105,1.));
  vec3 right=normalize(cross(vec3(0,1,0),eye)),up=cross(eye,right);
  vec2 uv=vec2(dot(p,right),dot(p,up))/(1.-dot(p,eye)/7.7);
  return vec2(138.,82.)+turn(.063)*uv*54.;
}

// The moving ring replaces the arc printed across the original case.
vec4 enamel(vec2 p) {
  const vec2 size=vec2(280.,152.);
  vec2 ellipse=turn(-.34)*(p-vec2(140.,75.));
  float d=(length(ellipse/vec2(137.,24.))-1.)*24.;
  if(ellipse.y<0. && abs(d)<1.35){
    // Follow the seam and the glass edge horizontally, the vents vertically.
    if(p.x>91. && p.x<153.)p.x+=sign(d)*7.;
    else p.y-=sign(d)*2.;
  }
  return texture(poster,p/size);
}

float ordered(){
  const int bayer[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  float scale=max(1.,floor(resolution.x/400.));
  ivec2 dotPos=ivec2(gl_FragCoord.xy/scale)&3;
  return (float(bayer[dotPos.x+4*dotPos.y])+.5)/16.;
}

// Print the phosphor in three inks, including the dark areas of the glass.
vec3 phosphor(vec3 c){
  float threshold=ordered();
  float light=dot(c,vec3(.39,.46,.15));
  vec3 ink=mix(vec3(.028,.004,.026),vec3(.54,.06,.12),step(threshold,light*2.85+.045));
  ink=mix(ink,vec3(1.,.95,.8),step(threshold,(light-.35)*1.48));
  return mix(c,ink,.82-.54*smoothstep(.65,.94,light));
}

vec4 renderComputer(vec2 art){
  vec2 uv=(art-vec2(138.,82.))/54.;
  if(abs(uv.x)>1.5 || abs(uv.y)>1.34)return vec4(0.);
  uv=turn(-.063*(1.-face))*uv;
  vec3 eye=normalize(vec3(vec2(.41,.105)-tilt,1.));
  vec3 right=normalize(cross(vec3(0,1,0),eye)),up=cross(eye,right);
  vec3 origin=eye*7.7;
  vec3 dir=normalize(right*uv.x+up*uv.y-origin);
  float t=5.9,closest=1.,hit=t,m=0.;
  for(int i=0;i<78;i++){
    float d=cabinet(origin+t*dir);
    if(d<closest){closest=d;hit=t;m=material;}
    if(d<.00045 || t>9.6)break;
    t+=d*.89;
  }
  float alpha=1.-smoothstep(.00045,.0055,closest);
  if(alpha>0.){
    vec3 point=origin+dir*hit;
    // Project the vents from the grille surface instead of the bottom of each slot.
    vec3 surface=point;
    if(m==3. || m==4.){
      float side=1.015/(1.+.047*point.y);
      surface+=dir*((side-point.x)/min(-.08,dir.x));
    }
    // Keep the feet planted in the contact shadow on the poster.
    float shift=smoothstep(14.,33.,art.y)*(1.-smoothstep(126.,140.,art.y));
    vec2 source=mix(art,printedPoint(surface),mix(shift,1.,face));
    vec4 paint=enamel(source);
    float live=smoothstep(.12,.95,face);
    if(m==1.)live=max(live,max(intake,smoothstep(0.,.18,boot)));
    if(m==2.)live=max(live,press);
    float coverage=smoothstep(.35,.96,paint.a);
    alpha*=max(coverage,smoothstep(.0,.18,face));
    live=max(live,(1.-coverage)*smoothstep(.0,.18,face));
    vec3 col=paint.rgb;
    if(m==1.)col+=vec3(1.,.67,.48)*tilt.x*bell((point.x-.49+point.y*.18)*4.);
    if(live>0.){
      vec3 lit=printInk(shade(point,dir,m),point,m);
      col=mix(col,lit,live);
    }
    if(m==1.)col=mix(phosphor(col),col,face);
    return vec4(col,alpha);
  }
  return vec4(0.);
}
`
