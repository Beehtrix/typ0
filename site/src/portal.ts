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

uniform vec2 resolution;
uniform vec3 camera;
uniform float dive, blackout;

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

void main(){
  vec2 xy=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
  vec2 art=(gl_FragCoord.xy-camera.xy)/camera.z+mix(vec2(140.,76.),vec2(138.,90.75),face);
  if(dive<1.){
    pixel=renderComputer(art);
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
