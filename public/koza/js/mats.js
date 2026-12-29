// One toon shader for everything solid, one for the ground, one for the sky. Colours are plain display colours.
import * as THREE from '../vendor/three.module.min.js';
THREE.ColorManagement.enabled = false;
const c = h => new THREE.Color(h);
export const U = { // shared by all materials
  uTime: { value: 0 }, uDist: { value: 0 }, uBend: { value: 0 }, uDrop: { value: 0.0016 }, uCam: { value: new THREE.Vector3() },
  uSun: { value: new THREE.Vector3(0.45, 0.75, 0.5).normalize() }, uLit: { value: c('#fff6e0') }, uShade: { value: c('#a9a0c8') },
  uFog: { value: c('#fce6b8') }, uFogR: { value: new THREE.Vector2(46, 92) }, uNight: { value: 0 }, uSnow: { value: new THREE.Vector2(1e9, 1e9 + 1) }, uSky: { value: c('#8fd3f0') },
  uSkyTop: { value: c('#4fa9e0') }, uGate: { value: 1e9 }, uGA: { value: c('#7db843') }, uGB: { value: c('#7db843') }, uRA: { value: c('#d9a760') }, uRB: { value: c('#d9a760') }, uCob: { value: new THREE.Vector2(0, 0) },
  uFire: { value: 0 }
};
const BENDER = `
uniform float uTime,uDist,uBend,uDrop; uniform vec3 uCam;
vec4 bendIt(vec4 w){ float z=uCam.z-w.z; float q=z>0.?z*z:0.; w.y-=uDrop*q; w.x+=uBend*q; return w; }`;
export function toon(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uInk: { value: o.outline || 0 }, uInkC: { value: c(o.ink || '#3a1d0c') }, uRim: { value: o.rim || 0 }, uHit: { value: 0 } },
    side: o.outline ? THREE.BackSide : o.double ? THREE.DoubleSide : THREE.FrontSide,
    defines: { ...(o.snow ? { SNOWY: 1 } : {}), ...(o.outline ? { INK: 1 } : {}), ...(o.double ? { TWO: 1 } : {}) },
    vertexShader: `
      attribute vec3 color; attribute vec2 fx; ${o.outline ? 'attribute vec3 onormal;' : ''}
      varying vec3 vC,vN,vV; varying float vZ,vD,vG; uniform float uInk; ${BENDER}
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        #include <beginnormal_vertex>
        ${o.outline ? 'objectNormal=onormal;' : ''}
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed=position;
        #include <skinning_vertex>
        vec4 w=vec4(transformed,1.); vec3 n=objectNormal;
        #ifdef USE_INSTANCING
          w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
        #endif
        w=modelMatrix*w; n=normalize(mat3(modelMatrix)*n);
        float dd=uDist-w.z; if(fx.y>0.){ w.x+=sin(uTime*2.3+dd*.7+w.y)*fx.y*.14; w.z+=cos(uTime*1.7+dd)*fx.y*.07; }
        #ifdef INK
          w.xyz+=n*uInk*(1.+.035*max(0.,uCam.z-w.z));
        #endif
        vZ=uCam.z-w.z; vD=dd; vC=color; vN=n; vG=fx.x; vV=normalize(uCam-w.xyz);
        gl_Position=projectionMatrix*viewMatrix*bendIt(w);
      }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vC,vN,vV; varying highp float vZ,vD; varying float vG;
      uniform vec3 uSun,uLit,uShade,uFog,uInkC,uSky; uniform highp vec2 uFogR,uSnow; uniform float uNight,uRim,uHit; uniform highp float uTime;
      void main(){
        float f=smoothstep(uFogR.x,uFogR.y,vZ);
        #ifdef INK
          gl_FragColor=vec4(mix(uInkC*mix(1.,.6,uNight),uFog,f),1.);
        #else
          vec3 n=normalize(vN);
          #ifdef TWO
            if(!gl_FrontFacing) n=-n;
          #endif
          float d=dot(n,uSun), s=smoothstep(-.06,.04,d)*.55+smoothstep(.42,.54,d)*.45;
          vec3 b=vC;
          #ifdef SNOWY
            float sn=step(uSnow.x,vD)*step(vD,uSnow.y)*smoothstep(.45,.6,n.y)*(1.-vG); b=mix(vC,vec3(.95,.98,1.),sn);
          #endif
          vec3 col=b*mix(uShade,uLit,s)+b*uSky*.10*max(0.,n.y);
          float rim=pow(1.-max(0.,dot(n,normalize(vV))),3.); col+=uLit*rim*uRim*(.35+.65*s);
          float g=vG*mix(.45,1.,uNight); col=mix(col,vC*(1.05+.12*sin(uTime*9.+vD)*vG),g);
          col=mix(col,vec3(1.),uHit);
          gl_FragColor=vec4(mix(col,uFog,f*(1.-.5*g)),1.);
        #endif
      }`
  });
}
let noiseTex;
export function noise() {
  if (noiseTex) return noiseTex;
  const n = 128, a = new Float32Array(n * n), d = new Uint8Array(n * n * 4); let s = 7;
  const rnd = () => (s = Math.imul(s, 1103515245) + 12345 >>> 0) / 4294967296;
  for (const [cell, amp] of [[32, .5], [16, .28], [8, .14], [4, .08]]) { const m = n / cell, g = Array.from({ length: m * m }, rnd);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, e = t => t * t * (3 - 2 * t), u = e(fx - ix), v = e(fy - iy), G = (i, j) => g[(j % m) * m + i % m];
      a[y * n + x] += amp * ((G(ix, iy) * (1 - u) + G(ix + 1, iy) * u) * (1 - v) + (G(ix, iy + 1) * (1 - u) + G(ix + 1, iy + 1) * u) * v); } }
  for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = rnd() * 255; d[i * 4 + 3] = 255; }
  noiseTex = new THREE.DataTexture(d, n, n); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
  return noiseTex;
}
export function groundMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uN: { value: noise() } },
    vertexShader: `varying highp vec2 vP; varying highp float vZ; ${BENDER}
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=vec2(w.x,uDist-w.z); vZ=uCam.z-w.z; gl_Position=projectionMatrix*viewMatrix*bendIt(w); }`,
    fragmentShader: `precision highp float; varying vec2 vP; varying float vZ;
      uniform sampler2D uN; uniform vec3 uGA,uGB,uRA,uRB,uFog,uLit; uniform vec2 uFogR,uCob,uSnow; uniform float uGate,uNight;
      void main(){
        vec2 p=vec2(vP.x,mod(vP.y,1280.)); float ax=abs(p.x);
        float n1=texture2D(uN,p*vec2(.05,.05)).r, n2=texture2D(uN,p*vec2(.21,.12)).r, n3=texture2D(uN,p*vec2(.6,.6)).r;
        float g=smoothstep(uGate-1.,uGate+1.,vP.y+(n2-.5)*6.); vec3 G=mix(uGA,uGB,g),R=mix(uRA,uRB,g); float cob=mix(uCob.x,uCob.y,g);
        vec3 gr=G*mix(.86,1.,step(.5,n1)); gr=mix(gr,G*1.1,step(.62,n2)*.7); gr*=mix(1.,.9,step(.62,n3)*step(ax,14.));
        float field=smoothstep(26.,30.,ax); gr=mix(gr,G*mix(vec3(1.12,1.02,.7),vec3(.95,1.,.8),step(.5,fract(p.y*.035+floor(ax*.05)*.3))),field*.8);
        float e=3.62+(n2-.5)*1.1; float road=smoothstep(e+.12,e-.12,ax), lip=smoothstep(e+.5,e+.3,ax)*(1.-road);
        vec3 ro=R*mix(.93,1.,step(.48,n2)); 
        float lane=abs(mod(ax+1.1,2.2)-1.1); // 0 in the middle of a lane
        ro=mix(ro,R*1.09,smoothstep(.62,.3,lane)*.8);
        float sep=smoothstep(.86,1.02,lane)*step(ax,2.4); ro=mix(ro,R*.80,sep*step(.36,n3));
        ro=mix(ro,mix(R*.72,G,.55),sep*step(.60,n3)*(1.-cob));
        ro=mix(ro,R*.78,step(.745,n3)*(1.-cob)*.6);
        vec2 q=vec2(p.x*1.5+.5*step(.5,fract(p.y*.55)),p.y*1.1); vec2 k=abs(fract(q)-.5); float st=smoothstep(.5,.40,max(k.x,k.y));
        ro=mix(ro,R*mix(.74,mix(.94,1.06,texture2D(uN,floor(q)*.013).g),st),cob);
        vec3 col=mix(gr,ro,road); col=mix(col,mix(R,G,.35)*.80,lip*.8);
        float dark=smoothstep(4.8,3.7,ax)*(1.-road)*.10; col*=1.-dark;
        col*=mix(vec3(1.),uLit,.75);
        gl_FragColor=vec4(mix(col,uFog,smoothstep(uFogR.x,uFogR.y,vZ)),1.);
      }`
  });
}
export function skyMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uN: { value: noise() }, uSunP: { value: new THREE.Vector3(0.18, 0.22, -1).normalize() }, uSunC: { value: c('#fff6b8') } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vP; void main(){ vP=position; vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=q.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vP; uniform sampler2D uN; uniform vec3 uFog,uSky,uSkyTop,uSunP,uSunC; uniform float uNight,uTime;
      void main(){ vec3 d=normalize(vP); float h=d.y; vec3 col=mix(uFog,uSky,smoothstep(-.02,.20,h)); col=mix(col,uSkyTop,smoothstep(.16,.62,h));
        float s=dot(d,uSunP); col=mix(col,uSunC,smoothstep(.9982,.9987,s)); col+=uSunC*.22*smoothstep(.93,1.,s)*(1.-.4*uNight);
        vec2 c=vec2(atan(d.x,-d.z)*1.1+uTime*.003,h*2.6); float n=texture2D(uN,c*.42).r*.7+texture2D(uN,c*1.1+.3).r*.3; float cl=smoothstep(.535,.55,n)*smoothstep(.04,.12,h)*smoothstep(.75,.3,h);
        float cs=smoothstep(.58,.60,n); col=mix(col,mix(mix(uSky,vec3(1.),.62),mix(uFog,vec3(1.),.75),cs),cl*mix(.92,.16,uNight));
        if(uNight>.1){ vec2 g=vec2(atan(d.x,-d.z),asin(d.y))*34.; float r=texture2D(uN,floor(g)*.0131).g; vec2 f=fract(g)-.5; col+=vec3(1.,.96,.8)*step(.93,r)*smoothstep(.16,.03,length(f))*uNight*smoothstep(.05,.25,h)*(1.-cl); }
        gl_FragColor=vec4(col,1.); }`
  });
}
export function hillMat(col, k) { // flat silhouettes, always beyond the fog
  return new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: c(col) }, uK: { value: k } },
    vertexShader: `varying float vY; void main(){ vY=uv.y; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader: `precision highp float; varying float vY; uniform vec3 uC,uFog,uLit,uSky; uniform float uK,uNight; void main(){ vec3 b=mix(uC*uLit,uSky*.75,uNight*.5); gl_FragColor=vec4(mix(uFog,b,uK*smoothstep(-.1,1.,vY)),1.); }` });
}
export function shadowMat() {
  return new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec2 vU; varying float vZ,vA; attribute float alpha; ${BENDER} void main(){ vU=uv*2.-1.; vA=alpha; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vZ=uCam.z-w.z; gl_Position=projectionMatrix*viewMatrix*bendIt(w); }`,
    fragmentShader: `precision highp float; varying vec2 vU; varying float vZ,vA; uniform vec2 uFogR; void main(){ float r=max(length(vU),0.); float a=smoothstep(1.,.62,r)*vA*(1.-smoothstep(uFogR.x,uFogR.y,vZ)); gl_FragColor=vec4(.16,.09,.14,a); }` });
}
export function particleMat() { // camera-facing quads: x shape kind (0 puff, 1 leaf, 2 star, 3 streak)
  return new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 iPos; attribute vec4 iCol; attribute vec4 iPar; varying vec2 vU; varying vec4 vC; varying float vK; ${BENDER}
      void main(){ vU=uv*2.-1.; vC=iCol; vK=iPar.w; vec4 w=vec4(iPos,1.); vec4 m=viewMatrix*bendIt(w); float s=sin(iPar.y),c=cos(iPar.y); vec2 q=position.xy*vec2(iPar.x*iPar.z,iPar.x); m.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vU; varying vec4 vC; varying float vK;
      void main(){ float a; float r=length(vU);
        if(vK<.5) a=smoothstep(1.,.8,r); else if(vK<1.5) a=step(abs(vU.x),(1.-vU.y*vU.y)*.8); else if(vK<2.5){ float t=atan(vU.y,vU.x); a=step(r,.52+.42*cos(t*5.)); } else a=(1.-abs(vU.x))*(1.-vU.y*vU.y);
        vec3 c=vC.rgb; if(vK<.5) c*=.97; if(vK>.5&&vK<1.5) c*=mix(.8,1.,step(0.,vU.x));
        gl_FragColor=vec4(c,a*vC.a); if(gl_FragColor.a<.02) discard; }` });
}
