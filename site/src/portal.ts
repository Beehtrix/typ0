// A tunnel in the curved phosphor surface, sampled only by the glass material.
export const portal = `
vec3 well(vec2 q) {
  vec2 p=(q-vec2(0.,.145))*vec2(1.54,1.78);
  float d=max(.001,length(p)), a=atan(p.y,p.x);
  float depth=-log(d);
  float twist=a+depth*1.7-time*1.65;
  float wave=sin(3.*twist+sin(6.*a+time)*.22);
  float r=d+.055*wave;
  float ring=bell((r-.36)*23.);
  float hot=0.;
  for (int i=0; i<3; i++) {
    float layer=float(i);
    vec2 cell=vec2((twist+.15*wave)*(6.+layer*3.)/3.14159,depth*(4.+layer)-time*(3.+layer));
    float seed=hash(vec2(mod(floor(cell.x),12.+layer*6.),floor(cell.y))+layer);
    vec2 uv=fract(cell)-.5;
    hot+=bell(uv.x*(6.+layer*3.))*bell(uv.y*3.)*seed;
  }
  float spiral=pow(.5+.5*cos(5.*twist+sin(9.*depth-time)),6.);
  float light=(.15+.34*spiral+hot+.84*ring)*smoothstep(.21,.39,d);
  light*=1.+.16*pulse;
  return vec3(1.45,.086,.04)*light+vec3(.82,.91,.57)*sq(sq(light));
}

uniform vec3 camera;
uniform float dive, blackout, posterAlpha, drift;

// Fractal displacement along the length of a discharge.
float arcNoise(float x,float seed) {
  float f=fract(x);
  return mix(hash(vec2(floor(x),seed)),hash(vec2(floor(x)+1.,seed)),f)-.5;
}
float bolt(vec2 p,float seed) {
  float t=p.x;
  if(t<0. || t>1.)return 0.;
  float path=.33*arcNoise(t*5.,seed)+.16*arcNoise(t*13.,seed+2.)+
             .055*arcNoise(t*32.,seed+9.)+.026*arcNoise(t*84.,seed);
  float offset=p.y-path*sin(t*3.14159);
  float fork=offset-(t-.38)*.46+.065*arcNoise(t*23.,seed+4.);
  return (bell(offset*130.)+.29*bell(offset*28.)+.12*bell(offset*8.)+
    .64*bell(fork*192.)*bell((t-.57)*6.))*sin(t*3.14159);
}
vec4 lightning(vec2 art) {
  vec2 q=(art-vec2(138.,82.))/65.;
  float energy=0.;
  for(int i=0;i<4;i++){
    float k=float(i);
    float seed=floor(time*8.+k*.25)+k*27.;
    float direction=mod(k,2.)<1.?1.:-1.;
    vec2 p=vec2(direction*q.x,q.y);
    float slope=(k<2.?1.:-1.)*(.32+.4*hash(vec2(seed,3.)));
    float t=(p.x-.93)/1.19;
    energy+=bolt(vec2(t,p.y-slope*(.38+t)),seed);
  }
  float glow=storm*(.58+.68*pulse)*energy;
  return vec4(1.,.17+.63*glow,.11+.51*glow,sat(glow*1.6));
}

vec3 passage(vec2 xy) {
  float radius=max(.0001,length(xy));
  float a=atan(xy.y,xy.x), z=-log(radius);
  float speed=time*3.1+1.3*dive*dive;
  float arc=a+z*1.37-time*1.65+.12*sin(4.*a+z*6.-time);
  float heat=.0;
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 uv=vec2(arc*(10.+k*15.)/3.14159,(z+speed)*(.9+k*.32));
    float spark=hash(vec2(mod(floor(uv.x),20.+k*30.),floor(uv.y))+k);
    vec2 f=fract(uv)-.5;
    heat+=bell(f.x*7.)*bell(f.y*2.8)*smoothstep(.37,.97,spark)*(1.-smoothstep(.32,.5,abs(f.y)));
  }
  heat+=.27*pow(.5+.5*cos(5.*arc),4.)+.12*bell(sin(13.*z+speed*6.+sin(a*3.))*6.);
  heat*=smoothstep(.04,.29,radius)*(.88+.35*pulse);
  return vec3(.045,.004,.006)+vec3(1.68,.11,.057)*heat+vec3(.73,.98,.7)*sq(sq(heat));
}

vec4 over(vec4 front,vec4 back){
  float behind=back.a*(1.-front.a);
  return vec4((front.rgb*front.a+back.rgb*behind)/max(.001,front.a+behind),front.a+behind);
}

float stars(vec2 p,float size){
  vec2 cell=floor(p/size);
  float seed=hash(cell);
  vec2 q=abs(mod(p,size)-size*(.15+.7*vec2(seed,hash(cell.yx+24.))));
  float twinkle=.5+.5*sin(drift*(1.2+seed)+seed*73.);
  if(size<35.)return (1.-smoothstep(.22,.83,length(q)))*(.28+.72*twinkle)*step(.38,seed);
  float ray=1.45+1.65*twinkle;
  float cross=max(min(q.x,q.y)*3.7,max(q.x,q.y));
  return (1.-smoothstep(ray-.52,ray+.52,cross))*(.38+.62*twinkle)*smoothstep(.14,.32,seed);
}

vec4 droplet(vec2 art){
  vec2 center=vec2(237.,91.)+vec2(3.8*sin(drift*.95),5.8*sin(drift*1.51+.4))+tilt*52.;
  mat2 roll=turn(.11*sin(drift*1.29)+tilt.x);
  vec2 q=(roll*(art-center)+vec2(0.,9.))/16.;
  if(abs(q.x)>1.08 || q.y< -1.08 || q.y>2.22)return vec4(0.);

  // A unit sphere and its tangent cone, pitched towards the camera.
  const float h=2.18;
  float pitch=.21*sin(drift*1.07)+tilt.y*2.6;
  vec3 axis=vec3(0.,cos(pitch),sin(pitch));
  float height=h*axis.y, slope=1./height;
  float edge=q.y<slope ? length(q)-1. : abs(q.x)*sqrt(1.-slope*slope)+q.y*slope-1.;
  float aa=.042/camera.z;
  if(edge>aa)return vec4(0.);

  // Solve the front intersection along Z and take the surface normal.
  float z2=1.-dot(q,q), z=sqrt(max(0.,z2));
  if(q.y*height+h*axis.z*z>1.){
    vec2 uv=vec2(q.y*height-1.,h*axis.z)/sqrt(h*h-1.);
    float a=1.-sq(uv.y);
    z=(uv.x*uv.y+sqrt(max(0.,sq(uv.x)+a*z2)))/a;
  }
  vec3 p=vec3(q,z);
  float along=dot(p,axis);
  vec3 n=normalize(p-axis*max(0.,h*(h*along-1.)/(h*h-1.)));
  n.xy=transpose(roll)*n.xy;
  vec3 eye=normalize(vec3(-tilt*2.,1.));
  vec3 r=reflect(-eye,n);
  float facing=sat(dot(n,eye));
  float key=bell((n.x+.48+tilt.x)*3.1)*bell((along-.48)*1.12);
  float strip=bell((n.x+.54+tilt.x)*7.5)*bell((along-.4)*1.72);
  float rim=bell((facing-.48)*8.)*(1.-smoothstep(-.62,.18,n.y));
  float side=bell((facing-.38)*14.)*bell((along-.55)*.96);
  vec3 ruby=vec3(.105,.006,.047)+vec3(.44,.012,.052)*sat(.45-n.x+.28*n.y);
  ruby+=vec3(.92,.24,.15)*key+vec3(1.,.79,.52)*strip;
  ruby+=vec3(1.1,.56,.4)*(rim+side*.85+shine(r,vec3(-.9,.4,.23),13.));
  vec3 through=refract(-eye,n,.72);
  float focus=bell((through.y-.29)*16.)*bell((through.x-.04)*5.);
  ruby+=vec3(.94,.38,.22)*focus+vec3(.53,.044,.05)*sq(1.-facing);
  return vec4(ruby,1.-smoothstep(-aa,aa,edge));
}

vec4 constellation(vec2 art,vec4 pc){
  vec2 sky=art-tilt*24.-vec2(2.*sin(drift*.5),3.*cos(drift*.61));
  float specks=stars(sky,17.)+stars(sky*1.22+vec2(7.,drift*.73),21.);
  float shine=stars(art-tilt*65.-vec2(4.*cos(drift*.68),4.*sin(drift*.77)),54.);
  vec4 dust=vec4(1.,.92,.77,sat(.7*specks+shine));

  vec2 pos=turn(-.34-.036*sin(drift*.85)-tilt.x*.32)*(art-vec2(140.,75.));
  vec2 axes=vec2(137.,24.+2.9*sin(drift*.72)+tilt.y*22.);
  vec2 uv=pos/axes;
  float line=abs(dot(uv,uv)-1.)/max(.001,2.*length(uv/axes));
  float coverage=1.-smoothstep(.2,max(.87,1./camera.z),line);
  for (int i=0;i<3;i++) {
    float k=float(i), a=drift*.42+2.0944*k+.15;
    float bead=length(pos-axes*vec2(cos(a),sin(a)));
    coverage=max(coverage,1.-smoothstep(1.8-k*.42,2.45-k*.42,bead));
  }
  vec4 ring=vec4(1.,.95,.79,coverage*posterAlpha);
  vec2 border=min(art,vec2(280.,152.)-art);
  dust.a*=posterAlpha*smoothstep(1.,9.,min(border.x,border.y));
  vec4 drop=droplet(art);
  drop.a*=posterAlpha;
  vec4 scene=pos.y<0. ? over(ring,over(pc,dust)) : over(pc,over(ring,dust));
  return over(drop,scene);
}

// Ordered print screen shared by the cabinet, glass, stars and droplet.
vec3 dither(vec3 color){
  float threshold=ordered();
  vec3 ink=floor(clamp(color,0.,1.)*6.+threshold)/6.;
  return mix(color,ink,.9*posterAlpha);
}

void main(){
  vec2 xy=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
  vec2 art=(gl_FragCoord.xy-camera.xy)/camera.z+mix(vec2(140.,76.),vec2(138.,90.75),face);
  if(dive<1.){
    pixel=renderComputer(art);
    if(posterAlpha>0.){
      pixel=constellation(art,pixel);
      pixel.rgb=dither(pixel.rgb);
    }
    if(storm>0. && pixel.a<.8){
      vec4 spark=lightning(art);
      if(spark.a>pixel.a)pixel=spark;
    }
    if(face>0.){
      float halo=bell(length(xy)*2.8)*(.13+.09*pulse);
      vec3 space=vec3(.035,.024,.03)+vec3(.81,.05,.034)*halo;
      pixel=vec4(mix(space,pixel.rgb,pixel.a),mix(pixel.a,1.,smoothstep(0.,.42,face)));
    }
  }else pixel=vec4(0.,0.,0.,1.);
  if(dive>0.){
    float hole=dive*1.68;
    float r=length(xy);
    float edge=bell((r-hole)*28.);
    pixel.rgb=mix(pixel.rgb,passage(xy),1.-smoothstep(hole-.17,hole+.045,r));
    pixel.rgb+=vec3(.96,.19,.061)*edge*.44*(1.-dive);
    pixel.rgb*=1.-blackout;
  }
}
`
