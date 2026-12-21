'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('world');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) {
    $('detail').textContent = '此浏览器未启用 WebGL。请在浏览器设置中开启硬件加速后重新加载。';
    $('start').disabled = true;
    return;
  }

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const TAU = 2 * Math.PI, EYE = 1.65, HALF = 54, MAG = 24;
  const spawn = {x:0,z:-38,yaw:0};
  const exit = {x:18,z:31};
  const zoneCenter = {x:12,z:17};
  const terrain = [], solids = [], radarBlocks = [];
  let seed = 0xcb59a1;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  function quad(data,a,b,c,d,rgb,light=1) {
    const r=Math.min(1,(rgb>>16&255)*light/255),g=Math.min(1,(rgb>>8&255)*light/255),bl=Math.min(1,(rgb&255)*light/255);
    data.push(a[0],a[1],a[2],r,g,bl);data.push(b[0],b[1],b[2],r,g,bl);data.push(c[0],c[1],c[2],r,g,bl);
    data.push(a[0],a[1],a[2],r,g,bl);data.push(c[0],c[1],c[2],r,g,bl);data.push(d[0],d[1],d[2],r,g,bl);
  }
  function box(data,x,y,z,w,h,d,rgb) {
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,t=y+h;
    const a=[l,y,b],e=[l,t,b],i=[r,t,b],j=[r,y,b], k=[l,y,f],m=[l,t,f],n=[r,t,f],p=[r,y,f];
    quad(data,a,e,i,j,rgb,.78);quad(data,p,n,m,k,rgb,.93);
    quad(data,k,m,e,a,rgb,.69);quad(data,j,i,n,p,rgb,.86);
    quad(data,e,m,n,i,rgb,1.13);quad(data,k,a,j,p,rgb,.56);
  }
  function rock(data,x,y,z,w,h,d,rgb) {
    const a=[x-w*.5,y,z-d*.37],b=[x+w*.45,y,z-d*.5],c=[x+w*.5,y,z+d*.33],e=[x-w*.35,y,z+d*.5];
    const f=[x-w*.23,y+h,z],g=[x+w*.29,y+h*.81,z+d*.14];
    quad(data,a,b,g,f,rgb,.78);quad(data,b,c,g,g,rgb,.87);
    quad(data,c,e,f,g,rgb,1.05);quad(data,e,a,f,f,rgb,.68);
  }
  function block(x,y,z,w,h,d,rgb,map=true) {
    box(terrain,x,y,z,w,h,d,rgb);
    solids.push({x,z,w,d,y,h});
    if (map) radarBlocks.push({x,z,w,d});
  }
  function shed(x,z,w,d,h,rgb) {
    block(x,0,z-d/2,w,h,.35,rgb,false);
    block(x-w/2,0,z,.35,h,d,rgb,false);
    block(x+w/2,0,z,.35,h,d,rgb,false);
    const jamb=(w-2.6)/2;
    for (const sign of [-1,1]) block(x+sign*(w-jamb)/2,0,z+d/2,jamb,h,.35,rgb,false);
    block(x,2.62,z+d/2,2.6,h-2.62,.35,rgb,false);
    block(x,h,z,w+.6,.24,d+.6,0x52584f,false);
    radarBlocks.push({x,z,w,d});
    for(let u=-d/2;u<=d/2;u+=1.2) {
      box(terrain,x,h+.24,z+u,w+.6,.05,.08,0x727365);
      for(const s of [-1,1]) box(terrain,x+s*(w/2+.2),.22,z+u,.09,h-.25,.08,rgb);
    }
    box(terrain,x,h-.52,z+d/2+.21,2.1,.31,.08,0xc09454);
  }
  function container(x,z,w,d,rgb) {
    block(x,0,z,w,2.8,d,rgb);
    for(let u=-d/2+.25;u<d/2;u+=.55) {
      box(terrain,x-w/2-.02,.19,z+u,.08,2.4,.065,rgb);
      box(terrain,x+w/2+.02,.19,z+u,.08,2.4,.065,rgb);
    }
    for(const s of [-1,1]) {
      box(terrain,x+s*w*.32,.2,z-d/2-.045,.08,2.33,.11,0x888a75);
      box(terrain,x+s*w*.47,2.55,z,w*.06,.13,d+.1,0x55584a);
    }
  }
  function buildWorld() {
    for(let x=-80;x<80;x+=4) for(let z=-80;z<80;z+=4) {
      const lane = Math.abs(x+2*Math.sin(z*.13))<5 || (z>10 && z<17);
      quad(terrain,[x,-.03,z],[x+4,-.03,z],[x+4,-.03,z+4],[x,-.03,z+4],lane?0x8e8268:0x73765a,.90+random()*.18);
    }
    shed(-15,-15,10,9,4.3,0x858274); shed(16,2,9,9,4.8,0x77756a); shed(-10,23,12,7,4.1,0x948671);
    container(10,-22,3.5,9,0x79664e);container(15,-22,3.5,9,0x616b63);
    container(-21,3,3.6,10,0x806b5c);container(-15,4,3.6,7,0x596961);
    container(28,19,3.5,10,0x75664e);container(25,26,3.5,7,0x718079);
    for (const [x,z] of [[-6,-24],[7,-14],[-9,7],[4,13],[9,22],[18,21],[-20,20],[7,-31],[27,-4],[-25,-18]]) {
      block(x,0,z,2.5,1.14,1.2,0x9a8664);
      for(const s of [-1,1]) box(terrain,x+s*.93,.07,z, .1,1.12,1.24,0x584d3f);
    }
    for (let n=0;n<160;n++) {
      const x=(random()-.5)*104,z=(random()-.5)*104;
      if(Math.abs(x)<33&&Math.abs(z)<43) continue;
      if(n%3===0) {
        const h=3+random()*3;
        block(x,0,z,.43,h*.65,.45,0x69533f,false);
        rock(terrain,x,h*.34,z,3.5,h*.76,3.6,0x55634e);
        rock(terrain,x+.5,h*.49,z-1,2.8,h*.63,2.8,0x5e6b54);
      } else rock(terrain,x,0,z,1.6+random()*2,.5+random(),2,0x7a796a);
    }
    for(let n=0;n<105;n++) {
      const x=(random()-.5)*102,z=(random()-.5)*102;
      if(Math.abs(x)<5 || (z>8&&z<18)||solids.some(s=>Math.abs(x-s.x)<s.w/2&&Math.abs(z-s.z)<s.d/2)) continue;
      for(let j=0;j<3;j++) rock(terrain,x+j*.19,0,z+j*.13,.19,.15+random()*.28,.27,0x747449);
    }
    for(let i=0;i<34;i++) {
      const a=i*TAU/34,r=65+random()*14;
      rock(terrain,Math.sin(a)*r,0,Math.cos(a)*r,17+random()*20,6+random()*13,17+random()*18,0x687367);
    }
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      box(terrain,exit.x+i*1.08,.01,exit.z+j*1.08,1.04,.08,1.04,(i+j)%2?0x977748:0x66583f);
    }
    for(const i of [-1,1]) for(const j of [-1,1]) {
      box(terrain,exit.x+i*1.75,0,exit.z+j*1.75,.24,1.4,.24,0x765f3d);
      box(terrain,exit.x+i*1.75,1.4,exit.z+j*1.75,.33,.2,.33,0xffbf62);
    }
  }

  const vertex = `attribute vec3 position;
attribute vec3 tint;
uniform vec3 origin, right, up, forward;
uniform vec2 scale;
uniform float local;
varying mediump vec3 pixelTint;
varying mediump float depth;
void main() {
  vec3 p=position-origin;
  vec3 v=mix(vec3(dot(p,right),dot(p,up),dot(p,forward)),position,local);
  depth=mix(v.z,0.0,local);
  pixelTint=tint;
  gl_Position=vec4(v.xy*scale,v.z*1.001-0.12,v.z);
}`;
  const fragment = `precision mediump float;
varying mediump vec3 pixelTint;
varying mediump float depth;
void main() {
  float fog=1.0-exp(-max(depth-9.0,0.0)*0.015);
  gl_FragColor=vec4(mix(pixelTint,vec3(0.54,0.59,0.54),fog),1.0);
}`;
  function shader(type,src) {
    const s=gl.createShader(type); gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function setup() {
    const pg=gl.createProgram();
    gl.attachShader(pg,shader(gl.VERTEX_SHADER,vertex)); gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(pg); if(!gl.getProgramParameter(pg,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pg));
    gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.clearColor(.54,.59,.54,1);
    const loc = Object.fromEntries(['origin','right','up','forward','scale','local'].map(k=>[k,gl.getUniformLocation(pg,k)]));
    const pos=gl.getAttribLocation(pg,'position'), tint=gl.getAttribLocation(pg,'tint');
    gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint);
    return {loc,pos,tint, landscape:gl.createBuffer(), moving:gl.createBuffer(), held:gl.createBuffer(), movingBytes:0, heldBytes:0};
  }
  buildWorld();
  const terrainVertices=new Float32Array(terrain);terrain.length=0;
  let renderer;
  try { renderer=setup(); }
  catch(e) { $('detail').textContent='3D 渲染器无法启动。请尝试更新浏览器或显卡驱动。'; $('start').disabled=true; console.error(e);return; }
  function uploadWorld() {
    gl.bindBuffer(gl.ARRAY_BUFFER,renderer.landscape);
    gl.bufferData(gl.ARRAY_BUFFER,terrainVertices,gl.STATIC_DRAW);
  }
  uploadWorld();
  const p={}, keys=new Set(), stick={x:0,y:0,id:null,bounds:null}, look={id:null,x:0,y:0}, firing={id:null,x:0,y:0};
  let mode='menu', touchMode=matchMedia('(pointer:coarse)').matches, dragMouse=false, trigger=false, framePending=false;
  const qualitySelect=$('quality'), qualityValues=['auto','low','high'];
  let quality='auto', qualityStep=0, sampleTime=0, samples=0, healthy=0;
  try {const saved=window.localStorage?.getItem('outpost07.quality');if(qualityValues.includes(saved))quality=saved;}catch{}
  qualitySelect.value=quality;
  let drones, loot, time, radius, count, shots, kills, note, noteTime, flash, hit, hurt, tracers, sway, moving, last, hudAt;
  function dronesAt() {
    return [[-9,-10],[11,-2],[-5,16],[20,19],[1,29],[14,35]].map(([x,z],i)=>({
      x,z,homeX:x,homeZ:z,y:1.62,hp:3,next:1+i*.17,phase:i*1.7,alert:0,flash:0
    }));
  }
  function lootAt() {
    return [[-15,-14,'beacon'],[16,3,'beacon'],[-5,-31,'ammo'],[-8,-6,'med'],[7,5,'ammo'],[-10,24,'med'],[20,27,'ammo']].map(([x,z,type])=>({x,z,type,active:true}));
  }
  function reset() {
    Object.assign(p,spawn,{pitch:0,hp:100,ammo:MAG,reserve:72,cd:0,reload:0});
    drones=dronesAt();loot=lootAt();time=0;radius=64;count=0;shots=0;kills=0;note='';noteTime=flash=hit=hurt=sway=moving=0;tracers=[];hudAt=-1;
    clearInput();
  }
  function clearInput() {
    keys.clear(); trigger=false;dragMouse=false;firing.id=null;stick.x=stick.y=0;stick.id=look.id=null;stick.bounds=null;
    $('stick').firstElementChild.style.transform='';
  }
  function setTouch(value) {
    touchMode=value;document.documentElement.classList.toggle('touch-mode',value);
  }
  setTouch(touchMode); reset();
  const radar=$('radar').getContext('2d');
  function view() {
    const cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),cy=Math.cos(p.yaw),sy=Math.sin(p.yaw);
    return {f:[sy*cp,sp,cy*cp],r:[cy,0,-sy],u:[-sy*sp,cp,-cy*sp]};
  }
  function draw(buffer, count) {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(renderer.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(renderer.tint,3,gl.FLOAT,false,24,12);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  class MeshStream {
    constructor(capacity) {this.data=new Float32Array(capacity);this.length=0;}
    push(x,y,z,r,g,b) {
      const i=this.length;
      if(i+6>this.data.length){const grown=new Float32Array(this.data.length*2);grown.set(this.data);this.data=grown;}
      this.data[i]=x;this.data[i+1]=y;this.data[i+2]=z;this.data[i+3]=r;this.data[i+4]=g;this.data[i+5]=b;
      this.length=i+6;
    }
  }
  const fieldMesh=new MeshStream(24576), heldMesh=new MeshStream(2048);
  function drawDynamic(mesh, key) {
    const buffer=renderer[key], sizeKey=`${key}Bytes`;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    if(renderer[sizeKey]<mesh.data.byteLength){
      renderer[sizeKey]=mesh.data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,renderer[sizeKey],gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data.subarray(0,mesh.length));
    draw(buffer,mesh.length/6);
  }
  function resetTiming() {last=undefined;sampleTime=0;samples=0;healthy=0;}
  function tuneQuality(ms) {
    if(quality!=='auto'||ms<=0)return;
    sampleTime+=Math.min(ms,100);samples++;
    if(sampleTime<1000)return;
    const average=sampleTime/samples;sampleTime=0;samples=0;
    if(average>24){qualityStep=Math.min(3,qualityStep+1);healthy=0;}
    else if(average<18.5&&qualityStep>0){if(++healthy===4){qualityStep--;healthy=0;}}
    else healthy=0;
  }
  function dimensions(width,height) {
    const dpr=devicePixelRatio||1;
    const maxPixels=quality==='low'?580000:quality==='high'?2450000:touchMode?950000:1750000;
    const density=quality==='low'?Math.min(dpr,.85):quality==='high'?Math.min(dpr,2):Math.min(dpr,touchMode?1.5:1.8);
    const scale=Math.min(density,Math.sqrt(maxPixels/(width*height)))*(quality==='auto'?[1,.85,.7,.55][qualityStep]:1);
    return [Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale))];
  }
  function render() {
    if(gl.isContextLost()) return;
    const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
    const [w,h]=dimensions(width,height);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const {loc,landscape}=renderer;
    const camera=view(), aspect=width/height, zoom=aspect<.9?.99:1.38;
    gl.uniform3f(loc.origin,p.x,EYE+Math.sin(sway)*moving*.025,p.z);
    gl.uniform3fv(loc.right,camera.r);gl.uniform3fv(loc.up,camera.u);gl.uniform3fv(loc.forward,camera.f);
    gl.uniform2f(loc.scale,zoom/aspect,zoom);gl.uniform1f(loc.local,0);
    draw(landscape,terrainVertices.length/6);
    const data=fieldMesh;data.length=0;
    for(const d of drones) if(d.hp>0) {
      const tint=d.flash>0?0xffc285:0x5e6154, y=d.y;
      box(data,d.x,y-.16,d.z,.82,.32,.71,tint);
      box(data,d.x,y-.07,d.z,1.24,.13,.26,0x242c26);
      box(data,d.x,y-.05,d.z,.25,.11,.76,d.alert>0?0xff6548:0xf4af56);
      for(const off of [-.64,.64]) {
        box(data,d.x+off,y-.05,d.z,.32,.1,.32,0x323d36);
        box(data,d.x+off,y+.085,d.z,.46,.025,.16,0x8c966f);
      }
    }
    for(const l of loot) if(l.active) {
      const col={beacon:0x64e6ce,ammo:0xffc261,med:0xf1ebe1}[l.type];
      box(data,l.x,0,l.z,.65,.28,.45,0x3d4b42);
      box(data,l.x,.27,l.z,.64,.08,.44,col);
      const cy=.47+Math.sin(time*3+l.x)*.13;
      if(l.type==='beacon') {
        box(data,l.x,.34,l.z,.09,1.5,.09,col);
        rock(data,l.x,1.83+cy*.12,l.z,.41,.32,.41,col);
      } else box(data,l.x,cy,l.z,.13,.13,.13,col);
    }
    for(let i=0;i<16;i++) {
      const a=time*.38+i*TAU/16;
      box(data,exit.x+Math.sin(a)*1.58,.06+(i%2)*.13,exit.z+Math.cos(a)*1.58,.17,.09,.17,count===2?0xffd27c:0x916e42);
    }
    for(let i=0;i<48;i++) {
      const a=i*TAU/48;
      box(data,zoneCenter.x+Math.sin(a)*radius,0,zoneCenter.z+Math.cos(a)*radius,.13,2.6,.13,0xc77a46);
    }
    for(const t of tracers) {
      const dx=t.to[0]-t.from[0],dy=t.to[1]-t.from[1],dz=t.to[2]-t.from[2];
      const a=t.from,b=[a[0]+dx*.94,a[1]+dy*.94,a[2]+dz*.94];
      quad(data,a,b,[b[0],b[1]+.024,b[2]],[a[0],a[1]+.024,a[2]],t.color);
    }
    drawDynamic(data,'moving');
    if(mode==='play'||mode==='pause') {
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(loc.local,1);
      const gun=heldMesh, x=Math.min(.26,.40*aspect)+Math.sin(sway*.5)*moving*.009;gun.length=0;
      const y=-.21+Math.cos(sway)*moving*.007-(p.reload>0?.12*Math.sin(Math.PI*p.reload/1.2):0)+flash*.17;
      const recoil=flash*.52;
      box(gun,x,y-.067,.55-recoil,.16,.131,.62,0x454b41);
      box(gun,x,y-.02,.91-recoil,.058,.061,.25,0x303833);
      box(gun,x,y+.06,1.01-recoil,.025,.044,.042,0x242e28);
      box(gun,x,y+.065,.46-recoil,.053,.05,.062,0x737964);
      box(gun,x+.052,y-.15,.44-recoil,.13,.12,.35,0x69664b);
      box(gun,x-.061,y-.117,.66-recoil,.115,.092,.19,0x7c7860);
      if(flash>0) rock(gun,x,y-.025,1.10-recoil,.12,.086,.17,0xffcf68);
      drawDynamic(gun,'held');
    }
  }

  function blocked(x,z,r) {
    if(Math.abs(x)>HALF-r||Math.abs(z)>HALF-r) return true;
    return solids.some(s=>s.y<1.55 && s.y+s.h>.15 && Math.abs(x-s.x)<s.w/2+r && Math.abs(z-s.z)<s.d/2+r);
  }
  function rayBox(o,v,s,max) {
    let near=0,far=max;
    for(const [i,c,h] of [[0,s.x,s.w/2],[1,s.y+s.h/2,s.h/2],[2,s.z,s.d/2]]) {
      if(Math.abs(v[i])<1e-7) {if(Math.abs(o[i]-c)>h)return Infinity;continue;}
      let a=(c-h-o[i])/v[i], b=(c+h-o[i])/v[i];
      if(a>b)[a,b]=[b,a]; near=Math.max(near,a);far=Math.min(far,b);
      if(near>far)return Infinity;
    }
    return near;
  }
  function occlusion(o,v,max) {
    let near=max;
    for(const s of solids) near=Math.min(near,rayBox(o,v,s,near));
    if(v[1]<0) near=Math.min(near,-o[1]/v[1]);
    return near;
  }
  function say(msg) { note=msg;noteTime=2.7; }
  function reload() {
    if(mode!=='play'||p.reload>0||p.reserve===0||p.ammo>=MAG)return;
    p.reload=1.2;
  }
  let audio, muted=false;
  function initAudio() {
    if(muted)return;
    try { const Audio=window.AudioContext||window.webkitAudioContext; if(Audio){audio ||= new Audio();audio.resume().catch(()=>{});} }
    catch { muted=true; }
  }
  function sound(freq,end,duration,volume,type='triangle') {
    if(!audio||audio.state!=='running')return;
    const t=audio.currentTime, osc=audio.createOscillator(), amp=audio.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+duration);
  }
  function shot() {
    if(p.cd>0||p.reload>0)return;
    if(!p.ammo){reload();if(!p.reserve){p.cd=.3;say('弹药耗尽，寻找橙色补给。');}return;}
    p.ammo--;p.cd=.155;shots++;flash=.061;
    const o=[p.x,EYE+Math.sin(sway)*moving*.025,p.z], v=view().f;
    let distance=occlusion(o,v,70), target=null;
    for(const d of drones) if(d.hp>0) {
      const len=rayBox(o,v,{x:d.x,z:d.z,y:d.y-.31,w:1.37,h:.65,d:.91},distance);
      if(len<distance){distance=len;target=d;}
    }
    if(target){
      hit=.15;target.flash=.13;target.alert=5;
      if(--target.hp===0){kills++;say('巡逻无人机已击落');sound(580,810,.16,.045);}
    }
    const r=view().r;
    tracers.push({from:[o[0]+r[0]*.29,o[1]-.19,o[2]+r[2]*.29],to:o.map((u,i)=>u+v[i]*distance),ttl:.055,color:0xffc06b});
    sound(135,34,.10,.075,'sawtooth');
  }
  function damage(amount) {
    p.hp=Math.max(0,p.hp-amount);hurt=Math.max(hurt,amount>=5?.72:.32);
    if(p.hp<=0) finish(false);
  }
  function update(dt) {
    time+=dt;radius=Math.max(17,64-Math.max(0,time-24)*.44);
    p.cd-=dt;noteTime-=dt;flash=Math.max(0,flash-dt);hit-=dt;hurt=Math.max(0,hurt-dt*1.4);
    if(p.reload>0){p.reload-=dt;if(p.reload<=0){const n=Math.min(MAG-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n;sound(280,120,.095,.055);}}
    let mx=stick.x+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    let mz=-stick.y+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    const m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m;}
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?7:5.25;
    const dx=(Math.cos(p.yaw)*mx+Math.sin(p.yaw)*mz)*speed*dt;
    const dz=(-Math.sin(p.yaw)*mx+Math.cos(p.yaw)*mz)*speed*dt;
    if(!blocked(p.x+dx,p.z,.32))p.x+=dx;
    if(!blocked(p.x,p.z+dz,.32))p.z+=dz;
    moving+=(Math.min(1,m)-moving)*Math.min(1,dt*12);sway+=dt*(speed+3)*Math.min(1,m);
    if(trigger||keys.has('Space'))shot();
    if(Math.hypot(p.x-zoneCenter.x,p.z-zoneCenter.z)>radius) {
      damage(dt*9);
      if(mode!=='play')return;
    }
    for(const l of loot){
      if(!l.active||Math.hypot(p.x-l.x,p.z-l.z)>1.25||l.type==='med'&&p.hp>=99)continue;
      l.active=false;
      if(l.type==='beacon'){count++;say(count===2?'信标齐全！前往橙色撤离点。':'已回收一个信标');}
      if(l.type==='med'){p.hp=Math.min(100,p.hp+36);say('急救包：生命 +36（上限 100）');}
      if(l.type==='ammo'){p.reserve+=32;say('弹药 +32');}
      sound(490,880,.18,.07);
    }
    if(count===2&&Math.hypot(p.x-exit.x,p.z-exit.z)<1.9){finish(true);return;}
    for(const d of drones) {
      if(d.hp<=0)continue;
      d.y=1.65+Math.sin(time*2+d.phase)*.13;d.flash-=dt;d.next-=dt;d.alert-=dt;
      const dx=p.x-d.x,dz=p.z-d.z,len=Math.hypot(dx,dz),o=[d.x,d.y,d.z];
      const target=[p.x,EYE-.15,p.z];const dist=Math.hypot(dx,dz,target[1]-d.y);
      const v=target.map((a,i)=>(a-o[i])/Math.max(.001,dist));
      const sees=(len<17||d.alert>0&&len<27)&&occlusion(o,v,dist)>=dist-.015;
      if(sees) {
        d.alert=2.3;
        if(d.next<=0){
          d.next=1.30+random()*.45;
          const miss=(random()-.5)*2*(m>.5?1.7:.96);
          tracers.push({from:o,to:[target[0]+miss,target[1],target[2]+miss*.6],ttl:.11,color:0xf8aa66});
          if(Math.abs(miss)<.52){damage(6);sound(88,47,.11,.035);if(mode!=='play')return;}
        }
      }
      const gx=sees&&len>5?p.x:d.homeX+Math.sin(time*.48+d.phase)*2.5;
      const gz=sees&&len>5?p.z:d.homeZ+Math.cos(time*.48+d.phase)*2.2;
      const distGoal=Math.hypot(gx-d.x,gz-d.z);
      if(distGoal>.3){
        const step=Math.min(distGoal,dt*(sees?1.65:.83))/distGoal;
        const x=d.x+(gx-d.x)*step,z=d.z+(gz-d.z)*step;
        if(!blocked(x,d.z,.54)&&Math.hypot(p.x-x,p.z-d.z)>.78)d.x=x;
        if(!blocked(d.x,z,.54)&&Math.hypot(p.x-d.x,p.z-z)>.78)d.z=z;
      }
    }
    tracers=tracers.filter(t=>(t.ttl-=dt)>0);
  }

  function clock(seconds){const s=Math.max(0,Math.ceil(seconds));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
  function drawRadar() {
    if(!radar)return;
    const S=156, k=S/113, X=x=>S/2+x*k, Z=z=>S/2-z*k;
    radar.fillStyle='#17211b';radar.fillRect(0,0,S,S);
    radar.strokeStyle='#ced9c320';radar.lineWidth=1;radar.beginPath();
    for(let i=13;i<S;i+=13){radar.moveTo(i,0);radar.lineTo(i,S);radar.moveTo(0,i);radar.lineTo(S,i);}radar.stroke();
    radar.fillStyle='#6b6c53';for(const b of radarBlocks)radar.fillRect(X(b.x-b.w/2),Z(b.z+b.d/2),b.w*k,b.d*k);
    radar.strokeStyle='#ee9569';radar.beginPath();radar.arc(X(zoneCenter.x),Z(zoneCenter.z),radius*k,0,TAU);radar.stroke();
    for(const l of loot) if(l.active&&l.type==='beacon'){radar.fillStyle='#6ce1c7';radar.fillRect(X(l.x)-2.5,Z(l.z)-2.5,5,5);}
    radar.strokeStyle=count===2?'#ffca65':'#a88a59';radar.lineWidth=2;radar.strokeRect(X(exit.x)-3.5,Z(exit.z)-3.5,7,7);
    radar.fillStyle='#ef9b76';for(const d of drones) if(d.hp>0&&d.alert>0){radar.fillRect(X(d.x)-1.5,Z(d.z)-1.5,3,3);}
    radar.save();radar.translate(X(p.x),Z(p.z));radar.rotate(p.yaw);radar.fillStyle='#fff7db';radar.beginPath();
    radar.moveTo(0,-6);radar.lineTo(4,5);radar.lineTo(0,3);radar.lineTo(-4,5);radar.fill();radar.restore();
    radar.fillStyle='#dedfc9';radar.font='bold 12px monospace';radar.fillText('N',73,13);
  }
  function hud() {
    $('hurt').style.opacity=hurt;
    $('reticle').classList.toggle('hit',hit>0);
    if(hudAt>=0&&time-hudAt<.075)return;
    hudAt=time;
    $('objective').textContent=count===2?'目标：前往橙色撤离点':`目标：回收信标 ${count} / 2`;
    const outside=Math.hypot(p.x-zoneCenter.x,p.z-zoneCenter.z)>radius;
    const status=outside?'警告：你在警戒区外！':noteTime>0?note:'';
    if($('status').textContent!==status)$('status').textContent=status;
    $('zone').textContent=time<24?`收缩倒计时 ${clock(24-time)}`:`警戒区 ${Math.ceil(radius)} 米`;
    const degrees=(Math.round(p.yaw*180/Math.PI)%360+360)%360;
    $('compass').textContent=`${['北','东北','东','东南','南','西南','西','西北'][Math.round(degrees/45)%8]}  /  ${String(degrees).padStart(3,'0')}°`;
    $('hp').textContent=Math.ceil(p.hp);$('hpBar').style.width=`${p.hp}%`;$('hpBar').classList.toggle('low',p.hp<30);
    $('ammo').textContent=String(p.ammo).padStart(2,'0');$('reserve').textContent=` / ${p.reserve}`;
    $('weaponState').textContent=p.reload>0?'换弹中…':p.ammo===0?'需要换弹':'';
    drawRadar();
  }

  function panel(title, detail, action) {
    $('title').textContent=title;$('detail').textContent=detail;
    $('start').replaceChildren(document.createTextNode(action+' '));
    const arrow=document.createElement('span');arrow.textContent='↗';$('start').append(arrow);
    $('overlay').hidden=false;
  }
  function stopInput() {
    clearInput();
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
  }
  function pause(message='游戏已暂停。点击继续后返回战区。') {
    if(mode!=='play')return;
    mode='pause';stopInput();panel('任务暂停',message,'继续任务');requestFrame();
  }
  function finish(win) {
    mode=win?'win':'loss';stopInput();$('hud').hidden=true;$('hurt').style.opacity=0;
    panel(win?'撤离成功':'任务失败',`信标 ${count} / 2 · 击落 ${kills} 架 · 发射 ${shots} 次 · 用时 ${clock(time)}。${win?'信标已送达。':'下次可以借助建筑掩护，并尽早搜集物资。'}`,'再次出发');
    sound(win?390:140,win?790:50,.6,.08);requestFrame();
  }
  function fallback() { if(mode==='play'&&!touchMode&&document.pointerLockElement!==canvas)say('鼠标未锁定：按住右键拖动瞄准，左键或空格开火。'); }
  function start() {
    if(gl.isContextLost())return;
    if(mode!=='pause')reset();
    mode='play';resetTiming();$('overlay').hidden=true;$('hud').hidden=false;hudAt=-1;hud();initAudio();requestFrame();
    if(!touchMode){
      try { if(canvas.requestPointerLock){const result=canvas.requestPointerLock();result?.catch(fallback);}else fallback(); }
      catch {fallback();}
    }
  }
  let locked=false;
  document.addEventListener('pointerlockchange',()=>{
    const now=document.pointerLockElement===canvas;
    if(locked&&!now&&!touchMode)pause(); locked=now;
  });
  document.addEventListener('pointerlockerror',fallback);
  $('start').addEventListener('pointerdown',e=>setTouch(e.pointerType==='touch'||e.pointerType==='pen'));
  $('start').addEventListener('click',start);$('pause').addEventListener('click',()=>pause());
  qualitySelect.addEventListener('change',()=>{
    if(!qualityValues.includes(qualitySelect.value))return;
    quality=qualitySelect.value;qualityStep=0;resetTiming();
    try {window.localStorage?.setItem('outpost07.quality',quality);}catch{}
    requestFrame();
  });
  window.addEventListener('blur',()=>pause());
  window.addEventListener('resize',()=>{if(stick.id!==null)stick.bounds=$('stick').getBoundingClientRect();requestFrame();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else requestFrame();});
  function aim(dx,dy,factor) {
    p.yaw=(p.yaw+dx*factor)%TAU;p.pitch=clamp(p.pitch-dy*factor,-1.21,1.21);
  }
  window.addEventListener('keydown',e=>{
    if(mode!=='play')return;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','Escape'].includes(e.code))e.preventDefault();
    if(e.code==='Escape'){pause();return;}
    keys.add(e.code);if(e.code==='KeyR'&&!e.repeat)reload();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='play'||touchMode||e.pointerType!=='mouse')return;
    if(e.button===0){trigger=true;shot();}if(e.button===2)dragMouse=true;
  });
  window.addEventListener('mouseup',e=>{if(e.button===0&&firing.id===null)trigger=false;if(e.button===2)dragMouse=false;});
  window.addEventListener('mousemove',e=>{if(mode==='play'&&!touchMode&&(document.pointerLockElement===canvas||dragMouse))aim(e.movementX,e.movementY,.00245);});
  function pointerControl(id,down,move,end) {
    const el=$(id);
    el.addEventListener('pointerdown',e=>{
      if(mode!=='play'||e.button!==0)return;
      e.preventDefault();if(down(e)!==false)el.setPointerCapture(e.pointerId);
    });
    if(move)el.addEventListener('pointermove',move);
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,end);
  }
  function stickMove(e) {
    if(stick.id!==e.pointerId)return;
    const s=stick.bounds, r=Math.max(1,s.width*.31);
    const x=e.clientX-s.left-s.width/2,y=e.clientY-s.top-s.height/2;
    const len=Math.hypot(x,y), power=clamp((len/r-.12)/.88,0,1);
    stick.x=len?x/len*power:0;stick.y=len?y/len*power:0;
    $('stick').firstElementChild.style.transform=`translate(${stick.x*r}px,${stick.y*r}px)`;
  }
  pointerControl('stick',e=>{if(stick.id!==null)return false;stick.id=e.pointerId;stick.bounds=$('stick').getBoundingClientRect();stickMove(e);},stickMove,e=>{
    if(stick.id===e.pointerId){stick.id=null;stick.bounds=null;stick.x=stick.y=0;$('stick').firstElementChild.style.transform='';}
  });
  pointerControl('look',e=>{if(look.id!==null)return false;Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY});},e=>{
    if(look.id!==e.pointerId)return;
    aim(e.clientX-look.x,e.clientY-look.y,.0061);look.x=e.clientX;look.y=e.clientY;
  },e=>{if(look.id===e.pointerId)look.id=null;});
  pointerControl('fire',e=>{if(firing.id!==null)return false;Object.assign(firing,{id:e.pointerId,x:e.clientX,y:e.clientY});trigger=true;shot();},e=>{
    if(firing.id!==e.pointerId)return;
    if(look.id===null)aim(e.clientX-firing.x,e.clientY-firing.y,.0061);
    firing.x=e.clientX;firing.y=e.clientY;
  },e=>{
    if(firing.id===e.pointerId){firing.id=null;trigger=false;}
  });
  $('reload').addEventListener('click',reload);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause('渲染已中断，请等待恢复后继续。');$('start').disabled=true;});
  canvas.addEventListener('webglcontextrestored',()=>{
    try {renderer=setup();uploadWorld();$('start').disabled=false;requestFrame();}
    catch(e){$('detail').textContent='3D 渲染器未能恢复，请重新加载游戏。';console.error(e);}
  });
  function requestFrame() {
    if(!framePending&&!document.hidden){framePending=true;requestAnimationFrame(frame);}
  }
  function frame(now) {
    framePending=false;
    if(document.hidden)return;
    const ms=last===undefined?0:now-last;last=now;
    if(mode==='play'){
      tuneQuality(ms);update(clamp(ms/1000,0,.045));if(mode==='play')hud();
    }
    render();if(mode==='play')requestFrame();
  }
  requestFrame();
})();
