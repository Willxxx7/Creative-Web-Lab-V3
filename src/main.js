import {drive} from './drive.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {gsap} from 'gsap';
import {wave} from './math.js';
const $=id=>document.getElementById(id);
const stage=$('stage'), controls=$('controls');
let cleanup=()=>{}, paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('motion').textContent=paused?'Resume motion':'Pause motion';
$('motion').onclick=()=>{paused=!paused;$('motion').textContent=paused?'Resume motion':'Pause motion'};
function slider(label,min,max,value,step,change){const l=document.createElement('label'),i=document.createElement('input');i.type='range';Object.assign(i,{min,max,value,step});const o=document.createElement('output');o.textContent=value;l.append(label,i,o);i.oninput=()=>{o.textContent=i.value;change(+i.value)};controls.append(l)}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;controls.append(b);return b}
function world(build,studio=false){let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{ $('status').textContent='WebGL unavailable. Try a hardware-accelerated browser.';return ()=>{}}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));stage.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080f20);
const camera=new THREE.PerspectiveCamera(48,1,.1,200);camera.position.set(13,10,17);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.25;
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),studio?0:.65,.55,1.05);
const dof=studio?new BokehPass(scene,camera,{focus:8,aperture:.004,maxblur:.004}):null;
if(dof)composer.addPass(dof);
composer.addPass(bloom);composer.addPass(new OutputPass());
slider('Bloom',0,1.8,studio?0:.65,.05,v=>bloom.strength=v);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;
const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment(), env=pmrem.fromScene(room);scene.environment=env.texture;room.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(studio?0xffffff:0xbdeaff,0x223344,studio?.65:2));const light=new THREE.DirectionalLight(0xffffff,studio?1.2:3);light.position.set(5,10,5);scene.add(light);
const resize=()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);composer.setSize(stage.clientWidth,stage.clientHeight);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(stage);resize();
let active=true,t=0,last=performance.now(),frames=0,mark=last;const tick=build({scene,camera,orbit,renderer,composer,dof,isActive:()=>active})||(()=>{});
renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;if(!paused){t+=dt;tick(t,dt)}orbit.update();tick.beforeRender?.();composer.render();frames++;if(now-mark>1000){$('fps').textContent=Math.round(frames*1000/(now-mark))+' FPS';frames=0;mark=now}});
return ()=>{active=false;tick.dispose?.();composer.passes.forEach(p=>p.dispose?.());composer.dispose();renderer.setAnimationLoop(null);ro.disconnect();orbit.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material))m.dispose()}});env.dispose();renderer.dispose();renderer.domElement.remove()}}
function mesh(g,c,metal=.2){return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:.24}))}
function particles(){return world(({scene,camera,orbit})=>{
camera.position.set(12,8,16);orbit.target.set(0,0,0);
let a=1.7,f=.65,mode='Wave',speed=1,phase=0;
slider('Amplitude',0,3,a,.1,v=>a=v);slider('Frequency',.1,2,f,.05,v=>f=v);slider('Speed',0,3,1,.1,v=>speed=v);
for(const name of ['Wave','Vortex','Globe','Galaxy'])button(name,()=>mode=name);
const count=1600,n=40;
const mat=new THREE.MeshStandardMaterial({color:0xffffff,metalness:.85,roughness:.16,emissive:0x124066,emissiveIntensity:.25});
const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,20,14),mat,count);m.frustumCulled=false;scene.add(m);
const dummy=new THREE.Object3D(), positions=Array.from({length:count},()=>new THREE.Vector3());
const color=new THREE.Color();
const stars=new Float32Array(2400*3);for(let i=0;i<stars.length;i++)stars[i]=(Math.random()-.5)*100;
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0x8bb9ff,size:.065,transparent:true,opacity:.65})));
const floor=new THREE.GridHelper(40,40,0x244c80,0x14243c);floor.position.y=-3.8;scene.add(floor);
for(const [c,x,z] of [[0x00cfff,7,4],[0xb44aff,-7,-4]]){const l=new THREE.PointLight(c,100,30);l.position.set(x,5,z);scene.add(l)}
for(const [name,c] of [['Chrome',0xffffff],['Ocean',0x46caff],['Gold',0xffb64a],['Amethyst',0xc57aff]])button(name,()=>mat.color.setHex(c));
function tick(t,dt){phase+=dt*speed;for(let i=0;i<count;i++){let x=(i%n-19.5)*.38,z=(Math.floor(i/n)-19.5)*.38,y=wave(x,z,phase,a,f);const u=i/count,theta=i*2.399963;
if(mode==='Globe'){const h=1-2*u,r=Math.sqrt(1-h*h)*5;x=r*Math.cos(theta+phase*.2);z=r*Math.sin(theta+phase*.2);y=h*5}
if(mode==='Vortex'){const r=1+u*6;x=r*Math.cos(theta+phase+u*5);z=r*Math.sin(theta+phase+u*5);y=(u-.5)*8}
if(mode==='Galaxy'){const r=Math.sqrt(u)*8,ang=theta+ r*.6+phase*.25;x=r*Math.cos(ang);z=r*Math.sin(ang);y=Math.sin(theta)*.45}
positions[i].lerp(new THREE.Vector3(x,y,z),dt===0?1:Math.min(1,dt*5));dummy.position.copy(positions[i]);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);color.setHSL(.53+.13*Math.sin(i*.017+phase*.3),.65,.55+.15*Math.sin(y));m.setColorAt(i,color)}
m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
tick(0,0);return tick})}
function solar(){return world(({scene})=>{let speed=1;slider('Orbit speed',0,3,1,.1,v=>speed=v);const sun=mesh(new THREE.SphereGeometry(1.5,48,32),0xffbb55);sun.material.emissive.setHex(0xff7711);scene.add(sun);const planets=Array.from({length:6},(_,i)=>{const p=mesh(new THREE.SphereGeometry(.25+i*.09,32,24),[0x9ca9ba,0xf0a760,0x32aaff,0xe35e44,0xc9a67b,0x8fe6de][i]);scene.add(p);return p});let phase=0;return(t,dt)=>{phase+=dt*speed;planets.forEach((p,i)=>{const r=2.5+i*1.25;p.position.set(Math.cos(phase/(i+1))*r,0,Math.sin(phase/(i+1))*r);p.rotation.y+=dt})}})}
function product(){return world(({scene,camera,orbit,isActive,renderer,composer,dof})=>{
camera.fov=35;camera.updateProjectionMatrix();camera.position.set(4.9,2.1,6.2);orbit.target.set(0,.75,0);renderer.toneMappingExposure=.8;scene.background=new THREE.Color(0x15171b);
const car=new THREE.Group();scene.add(car);
let autoFocus=true,manualFocus=8,focusOffset=0;
const focusPoint=new THREE.Vector3(),viewPoint=new THREE.Vector3(),focusBox=new THREE.Box3();
const focusUniform={value:1.5};
dof.materialBokeh.uniforms.focusWidth=focusUniform;
const shader=dof.materialBokeh.fragmentShader;
if(shader.includes('float factor = ( focus + viewZ );')){
dof.materialBokeh.fragmentShader=shader.replace('uniform float focus;', 'uniform float focus; uniform float focusWidth;').replace('float factor = ( focus + viewZ );','float delta = focus + viewZ; float factor = sign(delta) * max(abs(delta)-focusWidth,0.0);');
dof.materialBokeh.needsUpdate=true;
}
function updateFocus(){camera.updateMatrixWorld();car.updateWorldMatrix(true,true);focusBox.makeEmpty();car.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();focusBox.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse))}});if(focusBox.isEmpty())return;const near=-focusBox.max.z,far=-focusBox.min.z;dof.uniforms.focus.value=Math.max(.2,(autoFocus?(near+far)/2:manualFocus)+focusOffset);focusUniform.value=autoFocus?Math.max(.5,(far-near)/2+.25):.5}
button('Cinematic depth of field',()=>{dof.enabled=!dof.enabled});
button('Auto / manual focus',()=>{autoFocus=!autoFocus});
slider('Focus distance',1,30,8,.1,v=>{manualFocus=v;autoFocus=false});
slider('Focus offset',-3,3,0,.1,v=>focusOffset=v);
slider('Lens aperture (blur)',0,.05,.004,.001,v=>dof.uniforms.aperture.value=v);
slider('Maximum blur',0,.025,.004,.001,v=>dof.uniforms.maxblur.value=v);
button('Cinematic portrait',()=>{dof.enabled=true;autoFocus=true;focusOffset=0;dof.uniforms.aperture.value=.004;dof.uniforms.maxblur.value=.004});
button('Sharp inspection',()=>{dof.enabled=false});
let headlightsOn=true,tailLightsOn=true,headGlow=12,tailGlow=8;
const beamGroup=new THREE.Group();car.add(beamGroup);
const beams=[-1,1].map(side=>{const light=new THREE.SpotLight(0xe5efff,0,45,Math.PI/8,.55,2);const target=new THREE.Object3D();const rear=new THREE.PointLight(0xff0022,0,3.5,2);beamGroup.add(light,target,rear);light.target=target;return {light,target,rear,side}});
function aimBeams(axis='x',sign=-1){for(const {light,target,rear,side} of beams){light.position.set(axis==='x'?sign*2.35:side*.78,.62,axis==='x'?side*.78:sign*2.35);target.position.set(axis==='x'?sign*10:side*.95,-.02,axis==='x'?side*.95:sign*10);rear.position.set(axis==='x'?-sign*2.65:side*.78,.65,axis==='x'?side*.78:-sign*2.65)}}
aimBeams();
let beamAxis='x',beamSign=-1,beamPower=850,tailPower=6;
function refreshBeams(){for(const {light,rear} of beams){light.intensity=headlightsOn?beamPower:0;rear.intensity=tailLightsOn?tailPower:0}}
slider('Headlight power',20,3000,850,20,v=>{beamPower=v;refreshBeams()});refreshBeams();
button('Reverse beam direction',()=>{beamSign*=-1;aimBeams(beamAxis,beamSign)});
const paint=new THREE.MeshPhysicalMaterial({color:0xffa500,metalness:.65,roughness:.19,clearcoat:1,clearcoatRoughness:.1});
const black=new THREE.MeshStandardMaterial({color:0x11151b,roughness:.35,metalness:.3});
const glass=new THREE.MeshPhysicalMaterial({color:0x182a3a,metalness:.6,roughness:.12,clearcoat:1});
const lamp=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xcceeff,emissiveIntensity:3});
const red=new THREE.MeshStandardMaterial({color:0xff1122,emissive:0xff0011,emissiveIntensity:2});
function shell(sections,material){const v=[],idx=[];for(const [x,w,low,high,topW] of sections)v.push(x,low,-w,x,low,w,x,high,topW,x,high,-topW);for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){const p=i*4+j,q=i*4+(j+1)%4;idx.push(p,q,q+4,p,q+4,p+4)}const k=(sections.length-1)*4;idx.push(0,3,2,0,2,1,k,k+1,k+2,k,k+2,k+3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,material);material.side=THREE.DoubleSide;car.add(m);return m}
shell([[-2.65,.98,.32,.57,.85],[-2.25,1.12,.28,.75,.95],[-1.35,1.18,.32,.94,1.03],[.65,1.15,.32,.98,1.02],[1.65,1.22,.32,1.04,1.08],[2.48,1.12,.35,.86,.97]],paint);
shell([[-1.42,.82,.88,.91,.8],[-.55,.84,.94,1.61,.65],[.65,.84,.98,1.65,.65],[1.48,.91,1.0,1.05,.82]],glass);
shell([[-.55,.65,1.60,1.65,.64],[.65,.65,1.64,1.69,.64]],paint);
function box(x,y,z,w,h,d,mat,rot=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.y=rot;car.add(m);return m}
box(-2.48,.29,0,.48,.13,2.16,black);box(2.39,.32,0,.45,.22,2.12,black);
for(const side of [-1,1]){
box(-2.38,.67,side*.77,.48,.065,.32,lamp,side*.28);
box(2.49,.78,side*.76,.055,.11,.55,red);
box(.68,.65,side*1.14,.75,.29,.045,black,side*.08);
box(-.75,1.12,side*1.04,.28,.13,.35,paint);
for(const x of [-1.72,1.65]){
const wheel=new THREE.Group();wheel.position.set(x,.53,side*1.16);car.add(wheel);
const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.53,.53,.38,48),black);tyre.rotation.x=Math.PI/2;wheel.add(tyre);
const rim=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.04,48),new THREE.MeshStandardMaterial({color:0xadb6c2,metalness:1,roughness:.23}));rim.rotation.x=Math.PI/2;rim.position.z=side*.205;wheel.add(rim);
for(let i=0;i<10;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.055,.68,.035),black);spoke.rotation.z=i*Math.PI/10;spoke.position.z=side*.233;wheel.add(spoke)}
const hub=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12),paint);hub.position.z=side*.25;wheel.add(hub);
}}
box(2.02,1.12,-.68,.13,.45,.12,black);box(2.02,1.12,.68,.13,.45,.12,black);box(2.05,1.36,0,.48,.085,2.02,paint);
const platform=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.7,.24,96),new THREE.MeshStandardMaterial({color:0x202b3b,metalness:.65,roughness:.28}));platform.position.y=-.13;scene.add(platform);platform.visible=false;
const ring=new THREE.Mesh(new THREE.TorusGeometry(4.35,.035,12,128),new THREE.MeshStandardMaterial({color:0x66ccff,emissive:0x33aaff,emissiveIntensity:0}));ring.rotation.x=Math.PI/2;ring.position.y=.015;scene.add(ring);ring.visible=false;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x25272b,roughness:.85,metalness:0}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;scene.add(floor);
const roadGroup=new THREE.Group();scene.add(roadGroup);
const roadCanvas=document.createElement('canvas');roadCanvas.width=roadCanvas.height=512;const rc=roadCanvas.getContext('2d');const pixels=rc.createImageData(512,512);let seed=12345;for(let i=0;i<pixels.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=48+(seed>>>28);pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v;pixels.data[i+3]=255}rc.putImageData(pixels,0,0);
const asphalt=new THREE.CanvasTexture(roadCanvas);asphalt.colorSpace=THREE.SRGBColorSpace;asphalt.wrapS=asphalt.wrapT=THREE.RepeatWrapping;asphalt.repeat.set(4,40);
const road=new THREE.Mesh(new THREE.PlaneGeometry(10,100),new THREE.MeshStandardMaterial({map:asphalt,roughness:.92,metalness:0}));road.rotation.x=-Math.PI/2;road.position.y=-.012;roadGroup.add(road);
const marking=new THREE.MeshStandardMaterial({color:0xc4c4b5,roughness:.85});
function stripe(x,z,w,l){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),marking);m.rotation.x=-Math.PI/2;m.position.set(x,-.006,z);roadGroup.add(m)}
stripe(-4.7,0,.12,100);stripe(4.7,0,.12,100);for(let z=-48;z<50;z+=7)stripe(0,z,.13,3);
const studioLights=scene.children.filter(o=>o.isLight);const studioIntensities=studioLights.map(o=>o.intensity);
let night=false;
function environment(){roadGroup.visible=night;floor.material.color.setHex(night?0x111317:0x25272b);scene.background.setHex(night?0x080b12:0x15171b);scene.environmentIntensity=night?.45:1;studioLights.forEach((l,i)=>l.intensity=studioIntensities[i]*(night?.25:1));renderer.toneMappingExposure=night?1:.8;for(const l of accentLights)l.intensity=night?0:8;}
const city=new THREE.Group();scene.add(city);city.visible=false;
const cityRoad=new THREE.MeshStandardMaterial({color:0x555b63,roughness:.48,metalness:.12,map:asphalt,bumpMap:asphalt,bumpScale:.035});
const originalRoad=road.material;
const signs=['東京','夜景','カタナ','ホテル','ラーメン','新宿'];
function signTexture(word,color){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#10121b';x.fillRect(0,0,256,128);x.strokeStyle=color;x.lineWidth=5;x.strokeRect(5,5,246,118);x.font='bold 52px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.fillText(word,128,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const cityMaterials=[0x303642,0x45414b,0x242b36].map(color=>new THREE.MeshStandardMaterial({color,roughness:.8}));
function block(w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);city.add(m);return m}
const windowCanvas=document.createElement('canvas');windowCanvas.width=256;windowCanvas.height=512;const wc=windowCanvas.getContext('2d');wc.fillStyle='#161c28';wc.fillRect(0,0,256,512);for(let y=12;y<500;y+=38)for(let x=10;x<245;x+=38){wc.fillStyle=((x*13+y*7)%11<5)?'#d9b77b':'#303c50';wc.fillRect(x,y,24,23)}const wt=new THREE.CanvasTexture(windowCanvas);wt.colorSpace=THREE.SRGBColorSpace;
const facade=new THREE.MeshStandardMaterial({map:wt,emissiveMap:wt,emissive:0xffffff,emissiveIntensity:.65,roughness:.8});
const streetDetail=new THREE.MeshStandardMaterial({color:0x252c35,roughness:.55,metalness:.25});
const shopGlass=new THREE.MeshStandardMaterial({color:0x657d91,roughness:.22,metalness:.25,emissive:0x344052,emissiveIntensity:.45});
const shopLight=new THREE.MeshStandardMaterial({color:0xffe0b5,emissive:0xffc88a,emissiveIntensity:2});
for(const side of [-1,1])for(let i=0;i<9;i++){const z=-40+i*10;block(.18,3.1,7.5,side*6.39,1.55,z,streetDetail);for(let j=-2;j<=2;j++){block(.06,2.25,1.25,side*6.27,1.4,z+j*1.4,shopGlass);block(.08,2.5,.07,side*6.22,1.4,z+j*1.4+.65,streetDetail)}block(.8,.13,7.5,side*6.05,2.85,z,streetDetail);block(.08,.08,6.8,side*5.72,2.75,z,shopLight);block(.22,.19,9.8,side*5.05,.08,z,streetDetail)}
const cityAssetInput=document.createElement('input');cityAssetInput.type='file';cityAssetInput.accept='.glb';cityAssetInput.setAttribute('aria-label','Import detailed city environment GLB');controls.append(cityAssetInput);
let importedCity=null;
cityAssetInput.onchange=async()=>{const file=cityAssetInput.files[0];if(!file)return;const url=URL.createObjectURL(file);try{const g=await new GLTFLoader().loadAsync(url);if(!isActive())return;if(importedCity)city.remove(importedCity);importedCity=g.scene;city.add(importedCity);for(const o of city.children)if(o!==importedCity&&o!==rain)o.visible=false;if(!tokyo)cityMode();$('status').textContent='Imported city — '+file.name}catch(e){$('status').textContent='City import failed: '+e.message}finally{URL.revokeObjectURL(url)}};
button('Restore procedural city',()=>{if(importedCity){city.remove(importedCity);importedCity=null}for(const o of city.children)o.visible=true;rain.visible=raining;});
const pavement=new THREE.MeshStandardMaterial({color:0x45454b,roughness:.8});
for(const side of [-1,1]){block(2,.16,90,side*6,.02,0,pavement);for(let i=0;i<9;i++){const z=-40+i*10,h=8+(i*7%13);block(7,h,8,side*10,h/2,z,facade);block(7.3,.22,8.2,side*10,h,z,cityMaterials[i%3]);const color=['#ff427e','#54dfff','#ffb65c'][i%3];const tex=signTexture(signs[i%signs.length],color);const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.4),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));sign.position.set(side*6.42,3.1,z);sign.rotation.y=-side*Math.PI/2;city.add(sign);if(i%2===0){const pole=block(.09,4.8,.09,side*5.3,2.4,z,cityMaterials[0]);block(.8,.12,.3,side*4.95,4.75,z,new THREE.MeshBasicMaterial({color:0xffe2b1}));const l=new THREE.PointLight(0xffd6a0,35,12,2);l.position.set(side*4.95,4.6,z);city.add(l)}}}
const rainCount=1400,rainPos=new Float32Array(rainCount*6);for(let i=0;i<rainCount;i++){const x=(Math.random()-.5)*22,y=Math.random()*13,z=(Math.random()-.5)*65;rainPos.set([x,y,z,x+.025,y+.23,z],i*6)}const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0x9ab6d1,transparent:true,opacity:.25,depthWrite:false}));rain.frustumCulled=false;city.add(rain);
let tokyo=false,raining=true;
function cityMode(){gallery.visible=false;floor.visible=true;galleryMode=false;tokyo=!tokyo;night=tokyo;environment();city.visible=tokyo;road.material=tokyo?cityRoad:originalRoad;scene.fog=tokyo?new THREE.FogExp2(0x101523,.025):null;rain.visible=raining;city.rotation.y=roadGroup.rotation.y;city.position.copy(roadGroup.position);if(tokyo){scene.background.setHex(0x101523);scene.environmentIntensity=.85}$('status').textContent=tokyo?'Tokyo night — wet street environment':'Studio — vehicle configurator';}
button('Tokyo night',cityMode);button('Rain on / off',()=>{raining=!raining;rain.visible=raining});
const gallery=new THREE.Group();scene.add(gallery);gallery.visible=false;gallery.scale.setScalar(2.5);
let galleryModel=null,galleryMode=false,environmentMap=null;
const mirror=new Reflector(new THREE.PlaneGeometry(10,100),{textureWidth:1024,textureHeight:1024,color:0x555555});mirror.rotation.x=-Math.PI/2;mirror.position.y=-.009;roadGroup.add(mirror);mirror.visible=false;
button('Wet road reflections',()=>{mirror.visible=!mirror.visible;road.visible=!mirror.visible});
const galleryInput=document.createElement('input');galleryInput.type='file';galleryInput.accept='.glb';galleryInput.setAttribute('aria-label','Load showroom gallery GLB');controls.append(galleryInput);
async function loadGallery(file){const url=file?URL.createObjectURL(file):import.meta.env.BASE_URL+'models/metallic_showroom_gallery.glb';try{const g=await new GLTFLoader().loadAsync(url);if(!isActive())return;if(galleryModel)gallery.remove(galleryModel);galleryModel=g.scene;const b=new THREE.Box3().setFromObject(galleryModel),sz=b.getSize(new THREE.Vector3());galleryModel.scale.multiplyScalar(24/Math.max(sz.x,sz.z));b.setFromObject(galleryModel);const c=b.getCenter(new THREE.Vector3());galleryModel.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));gallery.add(galleryModel);showGallery();}catch(e){if(isActive())$('status').textContent='Gallery unavailable: select metallic_showroom_gallery.glb using the gallery file picker.'}finally{if(file)URL.revokeObjectURL(url)}}
function frameGalleryCar(){orbit.target.set(0,.7,0);camera.position.set(5.8,2.5,6.5);orbit.maxPolarAngle=Math.PI/2-.06;orbit.minDistance=3;orbit.maxDistance=18;orbit.update()}
function showGallery(){if(tokyo)cityMode();night=false;environment();galleryMode=true;gallery.visible=true;floor.visible=true;roadGroup.visible=false;scene.fog=null;scene.environmentIntensity=1.1;frameGalleryCar();$('status').textContent='Metallic Showroom Gallery — floor aligned to vehicle ground plane';}
slider('Gallery scale',.5,4,2.5,.05,v=>{gallery.scale.setScalar(v)});
slider('Gallery X offset',-15,15,0,.25,v=>{gallery.position.x=v});
slider('Gallery Z offset',-15,15,0,.25,v=>{gallery.position.z=v});
slider('Gallery floor height',-5,0,0,.1,v=>{gallery.position.y=v});
button('Reset gallery camera',frameGalleryCar);
galleryInput.onchange=()=>{if(galleryInput.files[0])loadGallery(galleryInput.files[0])};
button('Metallic gallery',()=>{if(galleryModel)showGallery();else loadGallery(null)});
button('Return to studio',()=>{galleryMode=false;gallery.visible=false;floor.visible=true;if(tokyo)cityMode();night=false;environment();$('status').textContent='Studio — vehicle configurator'});
const hdrInput=document.createElement('input');hdrInput.type='file';hdrInput.accept='.hdr';hdrInput.setAttribute('aria-label','Load HDR environment');controls.append(hdrInput);
hdrInput.onchange=async()=>{const file=hdrInput.files[0];if(!file)return;const url=URL.createObjectURL(file);try{const tex=await new RGBELoader().loadAsync(url);if(!isActive()){tex.dispose();return}tex.mapping=THREE.EquirectangularReflectionMapping;environmentMap?.dispose();environmentMap=tex;scene.environment=tex;$('status').textContent='HDR environment loaded: '+file.name}catch(e){$('status').textContent='HDR load failed: '+e.message}finally{URL.revokeObjectURL(url)}};
button('Tokyo daylight',()=>{gallery.visible=false;floor.visible=true;galleryMode=false;if(!tokyo)cityMode();scene.background.setHex(0x9bb7d0);scene.fog=new THREE.FogExp2(0x9bb7d0,.012);scene.environmentIntensity=1.1;studioLights.forEach((l,i)=>l.intensity=studioIntensities[i]);rain.visible=false;$('status').textContent='Tokyo daylight — vehicle configurator'});
const accentLights=[];
button('Night road / studio',()=>{gallery.visible=false;floor.visible=true;galleryMode=false;if(tokyo){cityMode();return}night=!night;environment()});

const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const ctx=shadowCanvas.getContext('2d');const gradient=ctx.createRadialGradient(64,64,5,64,64,64);gradient.addColorStop(0,'rgba(0,0,0,0.85)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(6.6,4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.005;car.add(shadow);
for(const [c,x,z] of [[0x66bbff,5,5],[0xff9955,-5,-4]]){const l=new THREE.PointLight(0xffffff,8,25);l.position.set(x,5,z);scene.add(l);accentLights.push(l)}
environment();
let imported=null,mixer=null,selectedMaterials=[],objectUrl=null;
const bodyMaterials=()=>selectedMaterials.filter(m=>/^(Material_001|body.?paint)$/i.test(m.name));
function setPaint(c){if(!imported){paint.color.setHex(c);return}const mats=bodyMaterials();if(!mats.length){$('status').textContent='Select a body material using the imported material menu.';return}for(const m of mats){if(!m.userData.originalPaint)m.userData.originalPaint={map:m.map,metalnessMap:m.metalnessMap,roughnessMap:m.roughnessMap,color:m.color.clone(),metalness:m.metalness,roughness:m.roughness};m.map=null;m.metalnessMap=null;m.roughnessMap=null;m.color.setHex(c);m.metalness=.65;m.roughness=.24;m.needsUpdate=true}}
for(const [n,c] of [['Arancio orange',0xff8500],['Verde green',0x79e000],['Giallo yellow',0xffd000],['Rosso red',0xe51c30],['Nero black',0x15151b],['Bianco white',0xf5f5f5]])button(n,()=>setPaint(c));
slider('Paint roughness',.05,.8,.24,.01,v=>{paint.roughness=v;for(const m of bodyMaterials()){if(!m.userData.originalPaint)m.userData.originalPaint={map:m.map,metalnessMap:m.metalnessMap,roughnessMap:m.roughnessMap,color:m.color.clone(),metalness:m.metalness,roughness:m.roughness};m.roughnessMap=null;m.roughness=v;m.needsUpdate=true}});
const input=document.createElement('input');input.type='file';input.accept='.glb';input.setAttribute('aria-label','Load licensed GLB supercar');controls.append(input);
const materialSelect=document.createElement('select');materialSelect.setAttribute('aria-label','Imported paint material');controls.append(materialSelect);
const option=document.createElement('option');option.textContent='Select body paint material';option.value='';materialSelect.append(option);
async function loadCar(file){const url=file?URL.createObjectURL(file):import.meta.env.BASE_URL+'models/aventador.glb';try{const gltf=await new GLTFLoader().loadAsync(url);if(!isActive())return; if(imported)car.remove(imported); imported=gltf.scene;const bounds=new THREE.Box3().setFromObject(imported),size=bounds.getSize(new THREE.Vector3());const scale=5.2/Math.max(size.x,size.z);imported.scale.multiplyScalar(scale);bounds.setFromObject(imported);const center=bounds.getCenter(new THREE.Vector3());imported.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));for(const child of car.children)if(child!==shadow&&child!==beamGroup)child.visible=false;car.add(imported);const longX=size.x>=size.z;beamAxis=longX?'x':'z';beamSign=-1;roadGroup.rotation.y=longX?Math.PI/2:0;roadGroup.position.set(longX?0:-2.4,0,longX?2.4:0);aimBeams(beamAxis,beamSign);refreshBeams();shadow.rotation.z=longX?0:Math.PI/2;orbit.target.set(0,.65,0);camera.position.set(longX?4.6:6.2,2.0,longX?6.2:4.6);orbit.update();selectedMaterials=[];materialSelect.replaceChildren(option);imported.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){if(!selectedMaterials.includes(m)&&m.color){selectedMaterials.push(m);const opt=document.createElement('option');opt.value=String(selectedMaterials.length-1);opt.textContent=m.name||'Material '+selectedMaterials.length;materialSelect.append(opt)}}});applyVehicleLights();const body=selectedMaterials.findIndex(m=>/^Material_001$/i.test(m.name));if(body>=0)materialSelect.value=String(body);mixer=new THREE.AnimationMixer(imported);for(const clip of gltf.animations)button('Play '+clip.name,()=>{mixer.stopAllAction();mixer.clipAction(clip).reset().play()});$('status').textContent='Imported '+(file?.name||'Aventador SVJ')+' — choose the body paint material to customise.';}catch(e){$('status').textContent='Model load failed: '+e.message}finally{if(file)URL.revokeObjectURL(url)}}
input.onchange=()=>{if(input.files[0])loadCar(input.files[0])};
loadCar(null);
for(const [n,c] of [['Orange',0xff8500],['Green',0x79e000],['Yellow',0xffd000],['Red',0xe51c30],['Black',0x15151b],['White',0xf5f5f5]])button('Imported '+n,()=>{if(materialSelect.value!=='')(()=>{const m=selectedMaterials[+materialSelect.value];if(m){if(bodyMaterials().includes(m))setPaint(c);else m.color.setHex(c)}})()});
button('Solid orange paint',()=>setPaint(0xff7900));button('Restore livery',()=>{for(const m of bodyMaterials()){const p=m.userData.originalPaint;if(p){m.map=p.map;m.metalnessMap=p.metalnessMap;m.roughnessMap=p.roughnessMap;m.color.copy(p.color);m.metalness=p.metalness;m.roughness=p.roughness;m.needsUpdate=true}}});button('Front view',()=>view(0));button('Rear view',()=>view(Math.PI));button('Full screen',()=>stage.requestFullscreen?.());
const panel=document.createElement('div');panel.style.cssText='display:flex;flex-wrap:wrap;gap:12px;align-items:center;width:100%;padding:12px 0';controls.append(panel);
function picker(label,initial,apply){const l=document.createElement('label');l.textContent=label+' ';const i=document.createElement('input');i.type='color';i.value=initial;i.oninput=()=>apply(new THREE.Color(i.value));l.append(i);panel.append(l)}
picker('Body paint','#ff7900',c=>setPaint(c.getHex()));
picker('Alloy wheels','#30343a',c=>{for(const m of selectedMaterials.filter(m=>/^JANTE(?:\\.\\d+)?$/i.test(m.name))){m.color.copy(c);m.map=null;m.needsUpdate=true}});
picker('Brake callipers','#e51c30',c=>{for(const m of selectedMaterials.filter(m=>/^CARROSSERIE(?:\\.\\d+)?$/i.test(m.name))){m.color.copy(c);m.needsUpdate=true}});
for(const [name,v] of [['Gloss',.12],['Satin',.4],['Matt',.75]])button(name,()=>{for(const m of bodyMaterials()){m.roughnessMap=null;m.roughness=v;m.needsUpdate=true}});
let cameraTween=null;
function view(angle,height=2.1,distance=7.4){const front=beamAxis==='x'?new THREE.Vector3(beamSign,0,0):new THREE.Vector3(0,0,beamSign);front.applyAxisAngle(new THREE.Vector3(0,1,0),car.rotation.y+angle);cameraTween?.kill();cameraTween=gsap.to(camera.position,{x:front.x*distance,y:height,z:front.z*distance,duration:1.2,ease:'power2.inOut'})}
button('Front three-quarter',()=>view(Math.PI/4));button('Side profile',()=>view(Math.PI/2));button('Rear three-quarter',()=>view(Math.PI*3/4));button('Overhead',()=>view(Math.PI/4,8,3));
let inspect=false;const inspectButton=button('Inspect component',()=>{inspect=!inspect;inspectButton.textContent=inspect?'Exit inspection':'Inspect component';$('status').textContent=inspect?'Click any visible part to identify its material.':'Inspection off.'});
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{if(!inspect||!imported||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObject(imported,true)[0];if(!hit)return;const m=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;const index=selectedMaterials.indexOf(m);if(index>=0)materialSelect.value=String(index);$('status').textContent='Component: '+(hit.object.name||'Unnamed mesh')+' | Material: '+(m?.name||'Unnamed')});
button('Screenshot',()=>{const link=document.createElement('a');orbit.update();updateFocus();composer.render();link.href=renderer.domElement.toDataURL('image/png');link.download='aventador-showroom.png';link.click()});

let rotate=false;button('Toggle turntable',()=>rotate=!rotate);button('Toggle headlights',()=>{headlightsOn=!headlightsOn;applyVehicleLights()});button('Toggle tail lights',()=>{tailLightsOn=!tailLightsOn;applyVehicleLights()});slider('Headlight glow',0,25,12,.5,v=>{headGlow=v;applyVehicleLights()});slider('Tail light glow',0,20,8,.5,v=>{tailGlow=v;applyVehicleLights()});slider('Rear light spill',0,80,6,1,v=>{tailPower=v;refreshBeams()});function applyVehicleLights(){refreshBeams();lamp.emissiveIntensity=headlightsOn?headGlow:0;red.emissiveIntensity=tailLightsOn?tailGlow:0;for(const m of selectedMaterials){if(!m.emissive)continue;const front=/LightEmissiveWhite|headlight.*emissive/i.test(m.name),rear=/GlassRedLights|tail.?light|rear.*emissive|brake.?light|LightEmissiveRed/i.test(m.name);if(!front&&!rear)continue;m.emissive.setHex(rear?0xff0022:0xffffff);m.emissiveIntensity=rear?(tailLightsOn?tailGlow:0):(headlightsOn?headGlow:0);m.needsUpdate=true}};const productTick=(t,dt)=>{if(rotate)car.rotation.y+=dt*.24;mixer?.update(dt);if(tokyo&&raining){for(let i=0;i<rainPos.length;i+=6){rainPos[i+1]-=dt*11;rainPos[i+4]-=dt*11;if(rainPos[i+1]<0){rainPos[i+1]+=13;rainPos[i+4]+=13}}rainGeo.attributes.position.needsUpdate=true}};productTick.beforeRender=updateFocus;return productTick;
},true)}
function shader(){return world(({scene})=>{const uniforms={time:{value:0},strength:{value:.2}};const m=new THREE.Mesh(new THREE.SphereGeometry(3,96,64),new THREE.ShaderMaterial({uniforms,vertexShader:'uniform float time; uniform float strength; varying vec3 v; void main(){v=position; vec3 p=position+normal*sin(position.y*5.0+time)*strength; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',fragmentShader:'varying vec3 v; uniform float time; void main(){gl_FragColor=vec4(0.5+0.5*cos(v.xyx*2.0+time+vec3(0.,2.,4.)),1.0);}' }));scene.add(m);slider('Distortion',0,.8,.2,.01,v=>uniforms.strength.value=v);return t=>uniforms.time.value=t})}
function network(){return world(({scene})=>{const nodes=[];for(let i=0;i<12;i++){const n=mesh(new THREE.BoxGeometry(.8,1.2,.8),0x44ddee);n.position.set(Math.cos(i*Math.PI/6)*5,0,Math.sin(i*Math.PI/6)*5);scene.add(n);nodes.push(n)}const hub=mesh(new THREE.SphereGeometry(1,32,24),0x77ffaa);scene.add(hub);for(const n of nodes){scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([hub.position,n.position]),new THREE.LineBasicMaterial({color:0x557799})))}button('Simulate incident',()=>{nodes[3].material.color.setHex(0xff3344);$('status').textContent='Simulated incident: node 4 flagged'});button('Resolve',()=>{nodes[3].material.color.setHex(0x44ddee);$('status').textContent='Simulation resolved'});return t=>hub.rotation.y=t})}
function physics(){return world(({scene,isActive})=>{let step=()=>{},dispose=()=>{};import('@dimforge/rapier3d-compat').then(async({default:R})=>{await R.init();if(!isActive())return;const w=new R.World({x:0,y:-9.81,z:0});const floor=mesh(new THREE.BoxGeometry(16,.4,16),0x223344);floor.position.y=-.2;scene.add(floor);w.createCollider(R.ColliderDesc.cuboid(8,.2,8).setTranslation(0,-.2,0));const items=[];const spawn=()=>{if(items.length>=60)return;const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((Math.random()-.5)*4,5+Math.random()*3,(Math.random()-.5)*4));w.createCollider(R.ColliderDesc.cuboid(.45,.45,.45).setRestitution(.5),b);const m=mesh(new THREE.BoxGeometry(.9,.9,.9),Math.random()*0xffffff);scene.add(m);items.push([b,m])};button('Drop cube',spawn);for(let i=0;i<12;i++)spawn();step=()=>{w.step();for(const [b,m] of items){m.position.copy(b.translation());m.quaternion.copy(b.rotation())}};dispose=()=>w.free()}).catch(e=>{if(isActive())$('status').textContent=e.message});const timer=()=>step();timer.dispose=()=>dispose();return timer})}
function animation(){const card=document.createElement('div');card.className='demo-card';card.textContent='WELCOME TO THE ARCADE';stage.append(card);let tween;button('Play entrance',()=>{tween?.kill();if(paused){gsap.set(card,{x:0,opacity:1,scale:1});return}tween=gsap.fromTo(card,{x:-100,opacity:0,scale:.7},{x:0,opacity:1,scale:1,duration:1.2,ease:'power3.out'})});return ()=>tween?.kill()}
const labs=[
['Particle waves','Intermediate','Instanced meshes and trigonometric wave functions.','Change the wave formula to create a radial ripple.',particles],
['Solar system','Intermediate','Procedural spheres orbit using sine and cosine. Distances are illustrative.','Add a moon with its own orbit.',solar],
['Product configurator','Advanced','An Aventador-inspired procedural supercar uses custom mesh geometry, physical paint and showroom lighting.','Add a licensed glTF supercar model and compare its geometry with the procedural version.',product],
['Physics playground','Advanced','Rapier rigid bodies and colliders drive Three.js meshes.','Add a restitution control and compare bounce heights.',physics],
['Shader laboratory','Advanced','GLSL vertex displacement and fragment colour calculations run on the GPU.','Change the frequency and colour formula.',shader],
['Cyber command centre','Advanced','A simulated network graph displays incident state. No real scanning occurs.','Add a second incident and a status legend.',network],
['GSAP entrance','Foundation','GSAP interpolates CSS transforms and opacity.','Add a second card and stagger the entrances.',animation],['Driving simulator','Advanced','Keyboard-controlled kinematic vehicle simulation with GLB import.','Investigate acceleration, steering and camera smoothing.',()=>{paused=false;$('motion').textContent='Pause motion';return world(ctx=>drive({...ctx,stage,controls,status:$('status')}))}]];
function select(i){cleanup();stage.replaceChildren();controls.replaceChildren();$('fps').textContent='';$('status').textContent='';const [name,level,explain,challenge,run]=labs[i];$('name').textContent=name;$('level').textContent=level;$('explain').textContent=explain;$('challenge').textContent=challenge;$('source').textContent=run.toString();document.querySelectorAll('#labs button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));cleanup=run()||(()=>{})}
labs.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);$('labs').append(b)});select(0);
