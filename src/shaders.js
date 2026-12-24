/* All the GLSL. The look is a woodblock print made only in blue (aizuri-e): ink bands, key lines, paper. */
(() => {
  const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
  uniform mat4 uVP, uShadowM; uniform vec3 uEye, uSun, uLightDir, uZen, uMid, uHor, uLight, uAmb, uShade, uPlayer; uniform vec4 uSea;
  uniform float uT, uFog, uWarm, uNight, uWind, uUnder, uHour, uStars, uQ;
  uniform sampler2D uHeight, uNorm, uGround, uNoise; uniform sampler2DShadow uShadow;
  const float HALF = 1024.;
  uniform float uCells; uniform vec4 uMow;
  vec4 n4(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return texture(uNoise, (i+f+.5)/256.); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n4(p).x; p=mat2(1.6,1.2,-1.2,1.6)*p+17.3; a*=.5; } return s/.9375; }
  float hAt(ivec2 c){ return texelFetch(uHeight, clamp(c, ivec2(0), ivec2(int(uCells))), 0).r; }
  float land(vec2 p){ vec2 g=(p+HALF)*uCells/(2.*HALF); if(g.x<0.||g.y<0.||g.x>uCells||g.y>uCells) return -40.; vec2 i=floor(g), f=g-i; ivec2 c=ivec2(i);
    return mix(mix(hAt(c),hAt(c+ivec2(1,0)),f.x), mix(hAt(c+ivec2(0,1)),hAt(c+ivec2(1,1)),f.x), f.y); }
  vec2 guv(vec2 p){ return (p+HALF)/(2.*HALF); }
  float ign(vec2 p){ return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715)))); }

  vec3 skyCol(vec3 d){
    float h = d.y;
    vec3 c = mix(uHor, uMid, smoothstep(-.01,.20,h)); c = mix(c, uZen, smoothstep(.10,.78,h));
    float s = max(dot(d, uSun), 0.);
    c += uLight * (pow(s, 6.)*.10 + pow(s, 60.)*.16) * smoothstep(-.12,.05,uSun.y);
    float low = smoothstep(.34,.02,abs(uSun.y)) * uWarm;                                       // the part that kept going straight
    if (low > 0.) { float az = .5+.5*dot(normalize(d.xz+1e-4), normalize(uSun.xz+1e-4)); float b = smoothstep(.42,-.02,h) * mix(.25,1.,az*az);
      vec3 w = mix(vec3(1.,.55,.30), vec3(.95,.22,.12), smoothstep(.10,-.02,h)*.5); c = mix(c, w*(.35+.75*max(max(uHor.r,uHor.g),uHor.b)), b*low*.85); }
    return c;
  }
  vec3 fogged(vec3 c, vec3 p){
    vec3 v = p-uEye; float d = length(v); vec3 dir = v/max(d,.001);
    if (uUnder > .5) { float f = 1.-exp(-d*.035); vec3 deep = mix(vec3(.004,.035,.16), vec3(.02,.16,.42), smoothstep(-.6,.9,dir.y)) * (.35+uAmb.b*1.1); return mix(c, deep, clamp(f,0.,1.)); }
    float f = 1.-exp(-pow(d*uFog, 1.35)); f *= mix(1., .55, smoothstep(0., 260., max(p.y,uEye.y)));
    dir.y = max(dir.y*.7, .0); return mix(c, skyCol(normalize(dir)), clamp(f,0.,.985));
  }
  uniform vec4 uFeet[6];                                                                          // whoever is standing about nearby: joins them to their shadows
  float feet(vec3 p){ float k = 1.; vec2 a = -uLightDir.xz/max(length(uLightDir.xz),.001)*.62*(1.-uLightDir.y*.8); float l = dot(a,a)+.0001;
    for (int i = 0; i < 6; i++) { vec4 f = uFeet[i]; if (f.w <= 0.) continue; vec2 d = p.xz-f.xz; if (dot(d,d) > 2.) continue; float q = length(d-a*clamp(dot(d,a)/l,0.,1.)); k = min(k, max(smoothstep(f.w*.5,f.w,q), smoothstep(.06,.3,abs(p.y-f.y)))); }
    return k; }
  float shade(vec3 p, float nl){
    vec4 s = uShadowM*vec4(p,1.); vec3 q = s.xyz*.5+.5; float e = max(abs(s.x),abs(s.y)); if (e > .98 || q.z > 1.) return 1.;
    float b = .0004+.0008*(1.-nl), r = 0.; const float o = 1./2048.;
    r += texture(uShadow, vec3(q.xy+vec2(-.6,-.3)*o, q.z-b)); r += texture(uShadow, vec3(q.xy+vec2(.7,-.6)*o, q.z-b)); r += texture(uShadow, vec3(q.xy+vec2(-.2,.8)*o, q.z-b)); r += texture(uShadow, vec3(q.xy+vec2(.6,.5)*o, q.z-b));
    return mix(r*.25, 1., smoothstep(.8,.98,e))*feet(p);
  }
  vec3 inked(vec3 al, vec3 n, vec3 p, float sh){                                                 // light in bands, the way ink is laid
    float nl = dot(n, uLightDir), g = (n4(p.xz*1.7+p.y*1.3).y-.5)*.16;
    float l = smoothstep(-.04,.10,nl+g)*.62 + smoothstep(.46,.62,nl+g)*.38; l *= sh;
    vec3 amb = uAmb*(.72+.28*n.y);
    vec3 c = al*(amb + uLight*l);
    c = mix(c, c*uShade, (1.-l)*.75);
    if (uUnder > .5) { float k = n4(p.xz*.55+uT*.35).x*n4(p.xz*.7-uT*.28).y; c *= .75+1.6*smoothstep(.28,.55,k)*max(n.y,0.); }
    return c;
  }
  vec2 oct(vec3 n){ n /= abs(n.x)+abs(n.y)+abs(n.z); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1., n.y>=0.?1.:-1.); return n.xy*.5+.5; }
  vec3 gam(vec3 c){ return pow(max(c,0.), vec3(1./2.2)); }
  `;
  const OUT = `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;`;

  const PLACE = `                                                                              
  uniform float uOpen, uGale;
  vec3 breeze(vec3 w, float s, float ph){ if (s<=0.) return w; float a = uT*1.35+ph*6.28+dot(w.xz,vec2(.11,.08)), g = .55+.45*sin(uT*.31+dot(w.xz,vec2(.013,.017)));
    vec2 d = vec2(sin(a)+.5*sin(a*2.3+1.), cos(a*.83)+.4*sin(a*1.9))*s*s*.30*uWind*g*(1.+uGale);
    vec2 q = w.xz-uPlayer.xz; float r = length(q); if (r<1.3 && abs(w.y-uPlayer.y)<2.2) d += q/max(r,.05)*(1.3-r)*.55*s;
    w.xz += d; w.y -= dot(d,d)*.35; return w; }`;

  B.glsl = {
    HEAD, OUT,
    /* ---- things ---- */
    objV: inst => HEAD + `
      layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec3 aV;
      ${inst ? 'layout(location=4) in vec4 iA; layout(location=5) in vec4 iB;' : 'uniform mat4 uM;'}
      uniform mat4 uCast; uniform float uCasting;
      out vec3 vP, vN, vC, vL; out float vE, vId;
      ${PLACE}
      void main(){
        vec3 p = aP; float s = abs(aN.w); vec3 w, n;
        ${inst ? `
        float g = iB.z, up = clamp(g/.72,0.,1.), op = clamp((g-.5)/.5,0.,1.)*uOpen; up = 1.+2.2*pow(up-1.,3.)+1.2*pow(up-1.,2.); op = 1.+2.7*pow(op-1.,3.)+1.7*pow(op-1.,2.);
        if (aN.w < 0.) p = aV+(p-aV)*op;
        p *= iA.w*max(up,.0); float c = cos(iB.x), k = sin(iB.x);
        w = vec3(c*p.x+k*p.z, p.y, -k*p.x+c*p.z)+iA.xyz; n = vec3(c*aN.x+k*aN.z, aN.y, -k*aN.x+c*aN.z);
        w = breeze(w, s*min(iA.w,2.5), iB.y); vC = aC.rgb*iB.w; vId = .08+.9*fract(dot(iA.xz, vec2(.1379,.2317))+iB.y);`
        : `
        if (aN.w < 0.) p = aV+(p-aV)*uOpen;
        w = (uM*vec4(p,1.)).xyz; n = normalize(mat3(uM)*aN.xyz); w = breeze(w, s, .3); vC = aC.rgb; vId = 0.;`}
        vP = w; vN = n; vE = aC.a; vL = p;
        gl_Position = (uCasting>.5 ? uCast : uVP)*vec4(w,1.);
      }`,
    objF: HEAD + OUT + `
      in vec3 vP, vN, vC, vL; in float vE, vId; uniform vec3 uTint; uniform float uGlow, uAlpha, uId, uCasting; uniform int uMode;
      void main(){
        float dn = ign(gl_FragCoord.xy + (uMode==3 ? floor(uT*8.)*5.588 : 0.));
        if (uMode == 5) { vec3 nb = normalize(vN), vb = normalize(uEye-vP); o0 = vec4(gam(uHor*.5+vC*.35+.18), uAlpha*pow(abs(dot(nb,vb)),1.6)*(1.-smoothstep(12.,148.,abs(vL.z)))); o1 = vec4(0.); return; }      // a beam of light: no edges
        if (uAlpha < .999 && dn > uAlpha) discard;
        if (uCasting > .5) { o0 = vec4(1.); return; }
        vec3 n = normalize(vN); vec3 v = normalize(uEye-vP); if (!gl_FrontFacing) n = -n;
        vec3 al = pow(vC, vec3(2.2))*uTint; float glow = max(vE, uGlow); vec3 c;
        if (uMode == 4) {                                                                          // made of distance: a hole the shape of itself, with the horizon in it
          vec3 d = normalize(vP-uEye); d.y = d.y*.8+.12; c = skyCol(d);
          vec2 az = normalize(d.xz+1e-5); for (int i=0;i<3;i++){ float f=float(i); float r = .10-.035*f+.05*fbm(az*(3.+f*2.)+30.+f*9.); if (d.y < r) c = mix(uMid, uZen, .25+.25*f); }
          float rim = pow(1.-max(dot(n,v),0.), 2.5); float dim = 1.-smoothstep(.05,.45,dot(uHor,vec3(.3,.5,.2))); c = c*(1.+.35*dim) + uHor*(rim*(.35+1.2*dim)+.34*dim);      // after dark there is still a little evening in it
          o0 = vec4(gam(c),1.); o1 = vec4(oct(n), uId>0.?uId:.5, 1.); return;
        }
        if (uMode == 1) {                                                                          // structural colour: only blue from the right place
          float a = dot(n, v), sl = smoothstep(.30,.86, a + (n4(vL.xz*3.+vL.y).x-.5)*.25);
          al = mix(vec3(.115,.135,.165), mix(vec3(.01,.12,.95), vec3(.02,.55,.98), smoothstep(.75,1.,a)), sl)*(.55+vC.b*.6)*uTint; glow = max(glow, sl*.35);
        }
        float sh = shade(vP, max(dot(n,uLightDir),0.));
        c = inked(al, n, vP, sh);
        if (uMode == 2) { float f = pow(1.-abs(dot(n,v)), 2.2); c = mix(c*.85+skyCol(reflect(-v,n))*.22*uTint, uHor*1.1, f*.75); float sp = pow(max(dot(reflect(-uLightDir,n),v),0.),40.); c += uLight*smoothstep(.3,.5,sp)*.8; if (dn > mix(.45,1.,f)*max(uAlpha,.7)+.12) discard; }
        c = mix(c, al*1.25+al*al*.6, glow);
        c = fogged(c, vP);
        o0 = vec4(gam(c), 1.);
        o1 = vec4(oct(n), uId<0. || (uMode==2 && uAlpha<1.5 && abs(dot(n,v))>.34) ? 0. : uId>0. ? uId : vId, 1.);      // glass is only outlined at its edges, or its see-through dots would each get a line
      }`,
    /* ---- ground ---- */
    landV: HEAD + `layout(location=0) in vec3 aG; uniform vec3 uNode; out vec3 vP; out vec2 vU;
      void main(){ ivec2 c = ivec2(uNode.xy+aG.xy*uNode.z); float h = hAt(c); vec2 p = vec2(c)*(2.*HALF/uCells)-HALF; h -= aG.z*(1.2+uNode.z*2.6); vP = vec3(p.x,h,p.y); vU = guv(p); gl_Position = uVP*vec4(vP,1.); }`,
    landF: HEAD + OUT + `in vec3 vP; in vec2 vU;
      void main(){
        vec3 nn = texture(uNorm, vU).xyz*2.-1.; vec3 n = normalize(vec3(nn.x, max(nn.y,.05), nn.z)); vec4 g = texture(uGround, vU); vec3 al = pow(g.rgb, vec3(2.2));
        float d = length(vP-uEye), near = smoothstep(180.,20.,d);
        float a = n4(vP.xz*.55).x, b = n4(vP.xz*.09+30.).y; al *= 1.+(a-.5)*.16*near+(b-.5)*.22;
        float lay = n4(vP.xz*.021+11.).x*.62+n4(vP.xz*.085+3.).z*.26+n4(vP.xz*.55+7.).w*.12, fw = fwidth(lay)+.006;                                                      // second and third blocks: fields of darker ink with a cut edge
        float green = smoothstep(.02,.2,g.a); al = mix(al, al*vec3(.60,.70,.86), smoothstep(-fw,fw,lay-.535)*green*.85); al = mix(al, al*vec3(.66,.76,.90), smoothstep(-fw,fw,lay-.625)*green*.8); al = mix(al, al*vec3(1.22,1.14,1.05), smoothstep(fw,-fw,lay-.40)*green*.7);
        if (near > 0. && green > 0.) { vec2 sp = vec2(vP.x*1.1+vP.z*.3, vP.z*6.5-vP.x*1.3); vec4 st = n4(sp*3.4); float tick = smoothstep(.72,.80,st.x)*smoothstep(.40,.6,st.y)*smoothstep(38.,12.,d); al = mix(al, al*.70, tick*near*green*.8); }      // short strokes, close to
        float steep = smoothstep(.80,.62,n.y);                                                      // cut lines on the cliffs, like a block carver would
        if (steep > 0.) { float w = n4(vP.xz*.06).x*5.+n4(vP.xz*.4).y*.8, y = vP.y*.55+w, l = smoothstep(.16,.05,abs(fract(y)-.5)*smoothstep(500.,80.,d)+.02+fwidth(y)*.25); al = mix(al, al*.42, l*steep*.75*smoothstep(420.,60.,d)); }
        float wet = smoothstep(1.1,.1,vP.y)*step(vP.y,1.2); al *= 1.-.28*wet;
        vec3 c = inked(al, n, vP, shade(vP, max(dot(n,uLightDir),0.)));
        o0 = vec4(gam(fogged(c, vP)), 1.); o1 = vec4(oct(n), 1./255., 1.);
      }`,
    /* ---- grass ---- */
    grassV: HEAD + `layout(location=0) in vec4 aB; uniform vec3 uField; uniform vec2 uHole; out vec3 vP, vC; out float vH;
      ${PLACE}
      void main(){
        int n = int(uField.x); vec2 cell = vec2(gl_InstanceID%n, gl_InstanceID/n)-floor(uField.x*.5); vec2 base = floor(uEye.xz/uField.y)+cell;
        vec4 r = texelFetch(uNoise, ivec2(mod(base, 256.)), 0), r2 = texelFetch(uNoise, ivec2(mod(base+37., 256.)), 0);
        vec2 p = (base+r.xy)*uField.y; float d = distance(p, uEye.xz), R = uField.x*uField.y*.5;
        vec4 g = textureLod(uGround, guv(p), 0.); float k = min(1.,g.a*1.25)*smoothstep(R,R*.62,d)*smoothstep(uHole.x,uHole.y,d)*(1.-uMow.w*.72*smoothstep(uMow.z,uMow.z*.45,distance(p,uMow.xy)))*smoothstep(.5,1.9,d)*step(r.z*.55+.02, g.a);
        if (k < .04) { gl_Position = vec4(2.,2.,2.,1.); vP=vec3(0.); vC=vec3(0.); vH=0.; return; }
        float y = land(p), h = (.32+.24*r.w+.50*smoothstep(.45,.75,n4(p*.05).z))*k*uField.z, a = r2.x*6.28+aB.w, of = .06+.24*fract(aB.w*.37+r2.w), bw = .026*(1.+d*.035);
        vec2 dir = vec2(sin(a),cos(a)); vec3 w = vec3(p.x+aB.x*dir.y*bw+aB.z*dir.x*h*.38+dir.x*of, y+aB.y*h, p.y-aB.x*dir.x*bw+aB.z*dir.y*h*.38+dir.y*of);
        w = breeze(w, aB.y*.8, r2.y*.15); vP = w; vH = aB.y;
        vec3 al = pow(g.rgb, vec3(2.2)); float fl = step(.965, r2.z)*step(.9, aB.y);
        float lay = n4(p*.021+11.).x*.62+n4(p*.085+3.).z*.26+n4(p*.55+7.).w*.12; al *= mix(vec3(1.), vec3(.66,.75,.88), smoothstep(.52,.55,lay)*.8);
        vC = mix(al*mix(.62,1.22,aB.y)*(1.+(r2.w-.5)*.3), vec3(.72,.84,.98), fl);
        gl_Position = uVP*vec4(w,1.);
      }`,
    grassF: HEAD + OUT + `in vec3 vP, vC; in float vH;
      void main(){ vec3 n = normalize(texture(uNorm, guv(vP.xz)).xyz*2.-1.); vec3 c = inked(vC, n, vP, shade(vP,.8)); o0 = vec4(gam(fogged(c,vP)),1.); o1 = vec4(oct(n), 0., 1.); }`,
    /* ---- water ---- */
    waterV: HEAD + `layout(location=0) in vec2 aR; uniform vec4 uPool; out vec3 vP;
      void main(){ vec2 p = uPool.w > 0. ? uPool.xy+vec2(sin(aR.y),cos(aR.y))*min(aR.x/2600.*20.,1.)*uPool.w : uEye.xz+vec2(sin(aR.y),cos(aR.y))*aR.x;
        float y = uPool.z; if (uPool.w <= 0.) { float f = smoothstep(260.,10.,length(p-uEye.xz)), dep = smoothstep(.5,9.,y-land(p)); y += (sin(p.x*.13+uT*.9)*.22+sin(p.y*.17-uT*.75+p.x*.05)*.2+sin((p.x+p.y)*.31+uT*1.6)*.07)*f*dep; }
        vP = vec3(p.x,y,p.y); gl_Position = uVP*vec4(vP,1.); }`,
    waterF: HEAD + OUT + `in vec3 vP; uniform vec4 uPool; uniform vec3 uDeep;
      void main(){
        vec2 p = vP.xz; float d = length(vP-uEye), dep = uPool.z-land(p); if (uPool.w > 0.) dep = max(dep, .0); if (dep < -.35) discard;
        vec4 a = n4(p*.21+vec2(uT*.16,uT*.07)), b = n4(p*.53-vec2(uT*.11,-uT*.19)), e = n4(p*.045+vec2(-uT*.03,uT*.02));
        float ab = smoothstep(700.,60.,d); vec3 n = normalize(vec3((a.x-.5)*.34+(b.x-.5)*.22, 1., (a.y-.5)*.34+(b.y-.5)*.22)*vec3(ab,1.,ab)+vec3(0.,.001,0.)); vec3 v = normalize(uEye-vP);
        vec3 sh = vec3(.30,.60,.84), md = vec3(.045,.25,.62), dp = vec3(.008,.065,.30); if (uPool.w > 0.) { md = uDeep; dp = uDeep*.35; sh = mix(uDeep*1.6, vec3(.35,.6,.8), .45); }
        vec3 c = mix(sh, md, smoothstep(.1,4.5,dep)); c = mix(c, dp, smoothstep(4.,26.,dep));
        c *= uAmb*1.05+uLight*.62;
        float fr = pow(1.-max(dot(n,v),0.), 4.); if (uUnder < .5) c = mix(c, skyCol(reflect(-v,n)*vec3(1.,1.,1.)), clamp(.08+fr*.72,0.,.8));
        float ln = a.z*.6+b.z*.4+e.x*.8, w = fwidth(ln)*1.2+.012; float crest = smoothstep(w,0.,abs(fract(ln*3.4)-.5)*.5)*smoothstep(.42,.70,e.y)*smoothstep(420.,40.,d);   // printed ripples
        c = mix(c, uHor*1.02, crest*.55);
        float t = uT*.55+e.z*3.; float edge = dep+(a.w-.5)*.9; float foam = smoothstep(.34,.20,abs(edge-(.45+.35*sin(t))))*smoothstep(1.7,.6,dep)+smoothstep(.22,.05,edge); if (uPool.w > 0.) foam *= .35;
        c = mix(c, (uAmb*1.2+uLight*.7)*vec3(.93,.97,1.), clamp(foam,0.,1.)*.92);
        float sp = max(dot(reflect(-uLightDir,n),v),0.); c += uLight*smoothstep(.985,.998,sp)*.7*ab;
        float al = mix(.62,.97,smoothstep(.0,5.,dep)); al = max(al, fr); al = max(al, clamp(foam,0.,1.)); al = mix(al,1.,smoothstep(90.,320.,d)); { float me = length(p-uPlayer.xz); if (uUnder < .5 && uPlayer.y < uPool.z) al *= mix(.42,1.,smoothstep(.5,2.1,me)); } if (uUnder > .5) { al = .55; c = mix(c, vec3(.45,.75,1.)*(uAmb+uLight*.5), .5); }
        o0 = vec4(gam(fogged(c, vP)), al); o1 = vec4(oct(vec3(0.,1.,0.)), 2./255., 1.);
      }`,
    /* ---- sky ---- */
    fullV: `#version 300 es
      out vec2 vU; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vU = p; gl_Position = vec4(p*2.-1.,1.,1.); }`,
    skyF: HEAD + OUT + `in vec2 vU; uniform mat4 uIVP; uniform vec4 uMoon; uniform float uOnce, uFar;
      void main(){
        vec4 q = uIVP*vec4(vU*2.-1.,1.,1.); vec3 d = normalize(q.xyz/q.w-uEye), c;
        o1 = vec4(oct(vec3(0.,0.,1.)), 3./255., 1.);
        if (uUnder > .5) { o0 = vec4(gam(fogged(vec3(0.), uEye+d*400.)),1.); return; }
        c = skyCol(d);
        float nt = uStars*smoothstep(.02,.35,d.y);
        if (nt > 0.) { vec3 sd = d; float ca = cos(uHour*.12), sa = sin(uHour*.12); sd.xy = mat2(ca,sa,-sa,ca)*sd.xy; vec3 as = abs(sd); vec2 u = as.x>as.y&&as.x>as.z ? sd.yz/as.x : as.y>as.z ? sd.xz/as.y+7. : sd.xy/as.z+13.; u *= 46.; vec2 i = floor(u); vec4 r = texelFetch(uNoise, ivec2(mod(i,256.)),0);
          float s = smoothstep(.10+.10*r.w,.0,length(fract(u)-.2-.6*r.xy))*step(.80,r.z)*(.35+.65*r.w)*(.75+.25*sin(uT*(1.+3.*r.x)+r.y*40.)); c += s*nt*vec3(.75,.86,1.); 
          float mw = fbm(sd.xz*3.+sd.y*2.); c += nt*vec3(.05,.10,.24)*smoothstep(.5,.75,mw)*smoothstep(.55,.0,abs(sd.x*.6+sd.z*.5)); }
        float sd = dot(d,uSun); c = mix(c, mix(vec3(1.,1.,1.), vec3(1.,.62,.34), uWarm*smoothstep(.35,.0,uSun.y)), smoothstep(.99925,.99945,sd));
        float md = dot(d,uMoon.xyz); if (md > .998) { vec3 r = normalize(cross(vec3(0.,1.,0.),uMoon.xyz)), u2 = cross(uMoon.xyz,r); vec2 k = vec2(dot(d,r),dot(d,u2))/.036; float disc = smoothstep(1.,.96,length(k)); float ph = uMoon.w; float lit = smoothstep(-.04,.04, k.x*sign(ph)-(1.-2.*abs(ph))*sqrt(max(0.,1.-k.y*k.y)));
          vec3 mc = mix(vec3(.90,.94,1.), vec3(.16,.42,1.), uOnce)*(.88+.18*n4(k*2.5+4.).x); c = mix(c, mix(c*1.06, mc, lit), disc*uStars); }
        if (uOnce > 0.) c += vec3(.05,.18,.6)*pow(max(md,0.),24.)*uOnce*uStars;
        vec2 az = normalize(d.xz+1e-5);                                                            // the far hills. nobody has been there
        for (int i=0;i<4;i++){ float f = float(i); float r = .052-.0145*f+(.050-.008*f)*(fbm(az*(2.2+f*1.6)+20.+f*13.)-.28)*(1.+.5*sin(az.x*2.+f+az.y*3.)); r *= 1.-smoothstep(0.,1.,uFar)*1.2;
          if (d.y < r) { vec3 hc = mix(uHor, uZen, .16+.13*f); hc = mix(hc, skyCol(vec3(d.x,.02,d.z)), .30-.06*f); hc = mix(hc, uHor, smoothstep(r,-.01,d.y)*.62); c = hc; } }
        if (d.y > .0) {                                                                            // cloud, cut in two tones
          vec2 cp = d.xz/(d.y+.16)*1.15+vec2(uT*.006,uT*.002); float f = fbm(cp*1.6)+.35*(fbm(cp*4.3+3.)-.5); float k1 = smoothstep(.565,.585,f), k2 = smoothstep(.66,.68,f); float fade = smoothstep(.03,.22,d.y);
          vec3 cc = mix(uHor, uLight*.9+uAmb*.5, .45); c = mix(c, mix(c,cc,.62), k1*fade*.75); c = mix(c, cc*1.04, k2*fade*.7);
          float bn = n4(vec2(az.x*2.6+az.y*1.7+uT*.004, d.y*46.+az.y*1.2)).x*.5+n4(vec2(az.y*6.-az.x*3.-uT*.005, d.y*70.+9.)).y*.5; c = mix(c, uHor*1.03, smoothstep(.60,.64,bn)*smoothstep(.24,.06,d.y)*smoothstep(.0,.05,d.y)*.6); }
        o0 = vec4(gam(c),1.);
      }`,
    /* ---- sparks: points of light and drifting bits ---- */
    sparkV: HEAD + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; uniform float uH; out vec4 vB; out float vK;
      void main(){ gl_Position = uVP*vec4(aA.xyz,1.); gl_PointSize = clamp(aA.w*uH/gl_Position.w, 1., 120.); vB = aB; vK = 1.; float d = distance(aA.xyz,uEye); vK = exp(-d*uFog*.8); }`,
    sparkF: HEAD + OUT + `in vec4 vB; in float vK;
      void main(){ vec2 q = gl_PointCoord*2.-1.; float r = length(q), k = vB.a < 0. ? smoothstep(1.,.8,r)*-vB.a : (smoothstep(.34,.2,r)+pow(max(0.,1.-r),2.)*.55)*vB.a; k *= vK; if (k < .01) discard; o0 = vec4(vB.rgb, k); o1 = vec4(.5,.5,0.,0.); }`,
    /* ---- the pull: lines, grain, paper ---- */
    postF: `#version 300 es
      precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uC, uG, uD, uNoise; uniform vec2 uPx; uniform vec3 uLine, uFadeC; uniform float uT, uFade, uBar, uFlat, uInk, uPaper, uDof;
      float lz(vec2 u){ float z = texture(uD,u).r*2.-1.; return 2.*.25*3200./(3200.25-z*3199.75); }
      vec4 n4(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uNoise,(i+f+.5)/256.); }
      vec3 un(vec2 e){ e=e*2.-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
      float luma(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
      void main(){
        vec2 u = vU; vec3 c = texture(uC,u).rgb;
        float lm=luma(c), a=luma(texture(uC,u+uPx*vec2(-1.,-1.)).rgb), b=luma(texture(uC,u+uPx*vec2(1.,-1.)).rgb), e=luma(texture(uC,u+uPx*vec2(-1.,1.)).rgb), f=luma(texture(uC,u+uPx*vec2(1.,1.)).rgb);   // smooth the steps
        float mn=min(lm,min(min(a,b),min(e,f))), mx=max(lm,max(max(a,b),max(e,f)));
        if (mx-mn > .06) { vec2 dir=vec2(-((a+b)-(e+f)),((a+e)-(b+f))); float rd=max((a+b+e+f)*.03125,.0078), k=1./(min(abs(dir.x),abs(dir.y))+rd); dir=clamp(dir*k,-6.,6.)*uPx;
          vec3 A=.5*(texture(uC,u+dir*(1./3.-.5)).rgb+texture(uC,u+dir*(2./3.-.5)).rgb), Bq=A*.5+.25*(texture(uC,u-dir*.5).rgb+texture(uC,u+dir*.5).rgb); float q=luma(Bq); c = (q<mn||q>mx)?A:Bq; }
        vec4 g = texture(uG,u); float z = lz(u), ln = 0.; vec3 n = un(g.xy); int id = int(g.z*255.+.5); vec2 wob = (n4(u/uPx*.045).xy-.5)*.7;
        for (int i=0;i<4;i++){ vec2 s = u+(vec2(i==0?1.:i==1?-1.:0., i==2?1.:i==3?-1.:0.)*.8+wob)*uPx; vec4 h = texture(uG,s); int jd = int(h.z*255.+.5); if (id==0||jd==0) continue; float y = lz(s), dz = abs(y-z)/min(y,z); 
          float k = 0.; if (id!=jd && (id>3||jd>3||dz>.06)) k = 1.; else if (id==jd && id>3) k = max(smoothstep(.72,.35,dot(n,un(h.xy)))*.75, smoothstep(.05,.12,dz)); else if (id==1&&jd==1) k = smoothstep(.10,.3,dz)*.9;
          if ((id==1&&jd>3)||(jd==1&&id>3)) k *= dz>.02?1.:.45;
          float m = min(y,z); if (id>3||jd>3) k *= mix(.16, 1., smoothstep(190.,14.,m)); ln = max(ln, k*smoothstep(620.,60.,m)); }
        c = mix(c, mix(mix(uLine, c*.25, .35), c*.5, smoothstep(20.,240.,z)*.7), ln*.86*uInk);
        c = mix(c, vec3(.06,.235,1.), uFlat);
        vec2 px = gl_FragCoord.xy; float gr = n4(px*.42).x*.5+n4(px*.21+50.).y*.3+.1, wood = n4(vec2(px.x*.006, px.y*.09)+n4(px*.004).xy*3.).z;                                                // paper tooth and plank
        c *= 1.+((gr-.5)*.06+(wood-.5)*.05)*uPaper*(1.-uFlat); vec2 vg = vU-.5; c *= 1.-dot(vg,vg)*.30*(1.-uFlat);
        c = mix(c, uFadeC, uFade); float bar = step(vU.y,uBar)+step(1.-uBar,vU.y); c = mix(c, uFadeC*.0+vec3(.02,.045,.13), clamp(bar,0.,1.));
        o = vec4(c+(fract(52.9829189*fract(dot(floor(px),vec2(.06711056,.00583715))))-.5)/255.,1.);
      }`,
  };
})();
