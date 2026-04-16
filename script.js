// ── CURSOR ──
const cur=document.getElementById('cur'),curR=document.getElementById('curR');
let mx=0,my=0,rx=0,ry=0;
document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;cur.style.left=mx+'px';cur.style.top=my+'px';});
(function a(){rx+=(mx-rx)*.12;ry+=(my-ry)*.12;curR.style.left=(rx-17)+'px';curR.style.top=(ry-17)+'px';requestAnimationFrame(a);})();

// ── NAVIGATION ──
let threeStarted=false;
function go(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.getElementById('page-'+id).classList.add('on');
  document.querySelectorAll('nav a').forEach(a=>a.classList.remove('on'));
  const el=document.getElementById('n-'+id);if(el)el.classList.add('on');
  window.scrollTo({top:0,behavior:'smooth'});
  if(id==='config'&&!threeStarted){threeStarted=true;initThree();}
  if(id==='config'&&threeStarted&&threeRenderer){resizeThree();}
  return false;
}

// ── TOAST ──
function addCart(){const t=document.getElementById('toast');t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2800);}

// ══════════════════════════════════════
//  APERÇU STATIQUE — PAGE ACCUEIL
// ══════════════════════════════════════
(function initPreview(){
  const canvas=document.getElementById('preview-canvas');
  const w=canvas.offsetWidth||500, h=canvas.offsetHeight||460;
  const rdr=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  rdr.setSize(w,h);
  rdr.outputEncoding=THREE.sRGBEncoding;
  const sc=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(42,w/h,0.01,100);
  cam.position.set(0,0,3);
  sc.add(new THREE.AmbientLight(0xffffff,0.9));
  const d=new THREE.DirectionalLight(0xffffff,1.1);d.position.set(2,3,2);sc.add(d);
  const tl=new THREE.TextureLoader();
  const matF=new THREE.MeshStandardMaterial({color:new THREE.Color('#888'),roughness:0.8,metalness:0});
  const matD=new THREE.MeshStandardMaterial({color:new THREE.Color('#ffffff'),transparent:true,depthWrite:false,roughness:0.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-1});
  tl.load('t-shirt_vert.png',tex=>{tex.encoding=THREE.sRGBEncoding;tex.flipY=false;matD.map=tex;matD.needsUpdate=true;});
  new THREE.GLTFLoader().load('Tshirt_Mockup_BrockCreative_Final.glb',gltf=>{
    const model=gltf.scene;
    const box=new THREE.Box3().setFromObject(model);
    const center=box.getCenter(new THREE.Vector3());
    const size=box.getSize(new THREE.Vector3());
    const s=2/Math.max(size.x,size.y,size.z);
    model.scale.setScalar(s);
    model.position.sub(center.multiplyScalar(s));
    model.traverse(child=>{
      if(!child.isMesh)return;
      child.material=matF;
      const clone=child.clone();clone.material=matD;child.parent.add(clone);
    });
    sc.add(model);
    let angle=0.3;
    (function loop(){requestAnimationFrame(loop);angle+=0.005;model.rotation.y=angle;rdr.render(sc,cam);})();
  });
})();

// ══════════════════════════════════════
//  CONFIGURATEUR 3D
// ══════════════════════════════════════
let threeRenderer,threeScene,threeCamera;
let meshesBase=[],meshesDesign=[];
let currentDesign=1;
let isDragging=false,prevX=0,prevY=0;
const designColors={1:'#888',2:'#888'};
let mFond1,mFond2,mDesign1,mDesign2;
let modelNormal=null,modelLenti=null,lentiLoaded=false,currentView='normal';

function initThree(){
  const canvas=document.getElementById('three-canvas');
  threeRenderer=new THREE.WebGLRenderer({canvas,antialias:true});
  threeRenderer.outputEncoding=THREE.sRGBEncoding;
  resizeThree();
  threeScene=new THREE.Scene();
  threeCamera=new THREE.PerspectiveCamera(45,canvas.clientWidth/canvas.clientHeight,0.01,100);
  threeCamera.position.set(0,0,3);
  threeScene.add(new THREE.AmbientLight(0xffffff,0.8));
  const dir=new THREE.DirectionalLight(0xffffff,1);dir.position.set(2,3,2);threeScene.add(dir);
  const tl=new THREE.TextureLoader();
  mFond1=new THREE.MeshStandardMaterial({color:new THREE.Color(designColors[1]),roughness:0.8,metalness:0});
  mFond2=new THREE.MeshStandardMaterial({color:new THREE.Color(designColors[2]),roughness:0.8,metalness:0});
  mDesign1=new THREE.MeshStandardMaterial({color:new THREE.Color('#ffffff'),transparent:true,depthWrite:false,roughness:0.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-1});
  mDesign2=new THREE.MeshStandardMaterial({color:new THREE.Color('#ffffff'),transparent:true,depthWrite:false,roughness:0.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-1});
  tl.load('t-shirt_vert.png',tex=>{tex.encoding=THREE.sRGBEncoding;tex.flipY=false;mDesign1.map=tex;mDesign1.needsUpdate=true;});
  tl.load('t-shirt_rouge.png',tex=>{tex.encoding=THREE.sRGBEncoding;tex.flipY=false;mDesign2.map=tex;mDesign2.needsUpdate=true;});
  new THREE.GLTFLoader().load('Tshirt_Mockup_BrockCreative_Final.glb',gltf=>{
    const model=gltf.scene;
    const box=new THREE.Box3().setFromObject(model);
    const center=box.getCenter(new THREE.Vector3());
    const size=box.getSize(new THREE.Vector3());
    const s=2/Math.max(size.x,size.y,size.z);
    model.scale.setScalar(s);model.position.sub(center.multiplyScalar(s));
    model.traverse(child=>{
      if(!child.isMesh)return;
      child.material=mFond1;meshesBase.push(child);
      const clone=child.clone();clone.material=mDesign1;child.parent.add(clone);meshesDesign.push(clone);
    });
    threeScene.add(model);modelNormal=model;
    applyDesign3D(1);
    document.getElementById('cfg-loading').style.display='none';
  });
  canvas.addEventListener('mousedown',e=>{isDragging=true;prevX=e.clientX;prevY=e.clientY;});
  window.addEventListener('mouseup',()=>isDragging=false);
  window.addEventListener('mousemove',e=>{
    if(!isDragging)return;
    threeScene.rotation.y+=(e.clientX-prevX)*0.01;
    threeScene.rotation.x+=(e.clientY-prevY)*0.01;
    prevX=e.clientX;prevY=e.clientY;
  });
  (function render(){requestAnimationFrame(render);threeRenderer.render(threeScene,threeCamera);})();
}

function resizeThree(){
  if(!threeRenderer)return;
  const canvas=document.getElementById('three-canvas');
  const w=canvas.parentElement.clientWidth,h=canvas.parentElement.clientHeight;
  threeRenderer.setSize(w,h);
  if(threeCamera){threeCamera.aspect=w/h;threeCamera.updateProjectionMatrix();}
}
window.addEventListener('resize',resizeThree);

function applyDesign3D(num){
  const fond=num===1?mFond1:mFond2;
  const design=num===1?mDesign1:mDesign2;
  meshesBase.forEach(m=>m.material=fond);
  meshesDesign.forEach(m=>m.material=design);
}

function switchDesign(num,btn){
  currentDesign=num;
  document.querySelectorAll('#page-config .zb').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
  const c=designColors[num];
  syncColorUI(c);
  (num===1?mFond1:mFond2).color.set(c);
  applyDesign3D(num);
}

function syncColorUI(hex){
  document.getElementById('hx').textContent=hex.toUpperCase();
  try{document.getElementById('cpick').value=hex;}catch(e){}
  document.querySelectorAll('.sw').forEach(s=>s.classList.remove('on'));
}

function applyC(sw){
  const c=sw.dataset.c;
  designColors[currentDesign]=c;
  (currentDesign===1?mFond1:mFond2).color.set(c);
  syncColorUI(c);
  document.querySelectorAll('.sw').forEach(s=>s.classList.remove('on'));
  sw.classList.add('on');
}

function applyCustom(picker){
  const c=picker.value;
  designColors[currentDesign]=c;
  (currentDesign===1?mFond1:mFond2).color.set(c);
  document.getElementById('hx').textContent=c.toUpperCase();
  document.querySelectorAll('.sw').forEach(s=>s.classList.remove('on'));
}

function setView(view,btn){
  if(view===currentView)return;
  currentView=view;
  document.querySelectorAll('.view-btn').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
  if(modelNormal)modelNormal.visible=(view==='normal');
  if(modelLenti)modelLenti.visible=(view==='lenti');
  if(view==='lenti'&&!lentiLoaded){
    lentiLoaded=true;
    document.getElementById('cfg-loading').style.display='flex';
    document.querySelector('#cfg-loading p').textContent=`Chargement de l'effet...`;
    new THREE.GLTFLoader().load('Untitled.glb',gltf=>{
      modelLenti=gltf.scene;
      const box=new THREE.Box3().setFromObject(modelLenti);
      const center=box.getCenter(new THREE.Vector3());
      const size=box.getSize(new THREE.Vector3());
      const s=2/Math.max(size.x,size.y,size.z);
      modelLenti.scale.setScalar(s);modelLenti.position.sub(center.multiplyScalar(s));
      threeScene.add(modelLenti);
      document.getElementById('cfg-loading').style.display='none';
    },undefined,err=>{
      console.error(err);
      document.querySelector('#cfg-loading p').textContent='Erreur de chargement';
    });
  }
}
