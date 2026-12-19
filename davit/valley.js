import * as T from './vendor/three.module.js';
const PI=Math.PI,tau=2*PI;
function paint(n){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 return canvas.getContext('2d',{alpha:false});
}
function texture(ctx){
 const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function landscape(scene,castle,floor,lanes,slots,plots){
 let seed=728529;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const stoneColor=paint(512);
 stoneColor.fillStyle='#796959';stoneColor.fillRect(0,0,512,512);
 for(let row=0;row<12;row++)for(let col=-1;col<9;col++){
  let x=col*64+32*(row%2),y=row*512/12;
  stoneColor.fillStyle=pick(['#e7d7be','#ede2d4','#fff3dc','#f1e1ca','#dfcebe']);
  stoneColor.beginPath();stoneColor.roundRect(x+1,y+1,62,40,3);stoneColor.fill();
  stoneColor.fillStyle='#fff7dfaf';stoneColor.fillRect(x+3,y+1,58,3)
 }
 const stone=()=>texture(stoneColor);
 // One ground atlas, with contact shadows and painted stone lanes baked before upload.
 const n=2048,ctx=paint(n),scale=n/128;
 ctx.fillStyle='#699653';ctx.fillRect(0,0,n,n);ctx.translate(n/2,n/2);ctx.scale(scale,scale);
 function shade(x,z,w,h,color,turn=0){
  ctx.save();ctx.translate(x,z);ctx.rotate(turn);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,.12,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(let i=0;i<1700;i++)shade(rnd()*132-66,rnd()*132-66,1+rnd()*7,1+rnd()*5,pick(['#d4ce5255','#a9ca6240','#225c4855','#394e322e','#b7ca5066']));
 for(let i=0;i<68000;i++){
  ctx.fillStyle=pick(['#f6e7823d','#42682b42','#345e344a','#daf88c48']);
  ctx.fillRect(rnd()*128-64,rnd()*128-64,.05+rnd()*.21,.055+rnd()*.1)
 }
 const roads=[];
 function lane(points,width){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));

  let count=Math.ceil(curve.getLength()/.38);
  const path=curve.getSpacedPoints(count);
  roads.push(...path);
  ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
  for(const p of path)ctx.lineTo(p.x,p.z);
  for(const [w,c] of [[1.38,'#ab95594d'],[1.14,'#be9c60aa'],[.96,'#b69260'],[.82,'#bb9d70']]){
   ctx.strokeStyle=c;ctx.lineWidth=width*w;ctx.stroke()
  }
  for(let i=0;i<count;i++){
   const p=path[i],b=path[i+1];ctx.save();ctx.translate(p.x,p.z);ctx.rotate(Math.atan2(b.z-p.z,b.x-p.x));
   for(let j=-2;j<=2;j++){
    if(rnd()<(Math.abs(j)===2?.64:.2))continue;
    ctx.fillStyle=pick(['#d9bf94','#ceb286','#c6a97e','#dfc59c','#b49976']);
    ctx.beginPath();ctx.roundRect(-.16+.08*rnd(),width*j*.2-.12,.24+.12*rnd(),.18*width,.065);ctx.fill()
   }
   ctx.restore()
  }
 }
 lanes.forEach(({points,width})=>lane(points,width));
 lane([[0,1.9],[0,4.7],[4,5],[4,9]],1.68);
 lane([[0,4.6],[-3,3.3],[-4,-2],[-8,-8]],1.17);
 lane([[1.9,0],[4,-1],[8,-5],[14,-7]],1.35);
 shade(0,0,6,5,'#6d5328da');shade(1.8,-1.35,4.9,3.5,'#13212ade',-.54);
 shade(0,0,4.6,4.6,'#1f251ce6');
 // Batch coloured geometry by neighbourhood so offscreen groups can be culled.
 const chunks=new Map(),matrix=new T.Matrix4(),norm=new T.Matrix3(),v=new T.Vector3(),color=new T.Color();
 const cache=new Map(),box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5,0);
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
 const scaleVec=new T.Vector3(),at=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler();
 function add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=Math.floor((x+10)/20)+':'+Math.floor((z+10)/20);
  if(!chunks.has(key))chunks.set(key,{p:[],n:[],c:[],i:[]});
  const batch=chunks.get(key),base=batch.p.length/3;
  matrix.compose(at.set(x,y,z),q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),scaleVec.set(w,h,d));
  norm.getNormalMatrix(matrix);color.setHex(c);
  const a=geo.attributes;
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);batch.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();batch.n.push(v.x,v.y,v.z);
   const f=.9+.17*a.position.getY(i);batch.c.push(color.r*f,color.g*f,color.b*f);
   if(!geo.index)batch.i.push(i+base);
  }
  if(geo.index)for(const i of geo.index.array)batch.i.push(i+base)
 }
 const block=(...args)=>add(box,...args);
 function drum(c,x,y,z,r,h,t=r,n=16){
  const key=n+':'+(t/r).toFixed(3);
  if(!cache.has(key))cache.set(key,new T.CylinderGeometry(t/r,1,1,n,1,false,0,tau));
  add(cache.get(key),c,x,y,z,r,h,r)
 }
 const limestone=0xddbf91,trim=0xf3dbaf,umber=0x694031,voidColor=0x231f28,red=0xb52327,brass=0xffc352;
 const ashlar=new T.MeshStandardMaterial({color:0xebcfa5,map:stone()});
 function wall(geo,x,y,z){
  const m=new T.Mesh(geo,ashlar);m.position.set(x,y,z);castle.add(m);m.receiveShadow=true;m.castShadow=true
 }
 drum(0x695d48,0,.08,0,3.24,.27,3.1,16);
 drum(0xa8916c,0,.25,0,3.1,.17,2.99);
 wall(new T.BoxGeometry(3.56,2.88,3.56),0,1.73,0);
 for(let side=0;side<4;side++){
  const a=side*PI/2;
  const face=(c,u,y,dep,w,h,d,tilt=0)=>block(c,u*Math.cos(a)+dep*Math.sin(a),y,dep*Math.cos(a)-u*Math.sin(a),w,h,d,0,a,tilt);
  face(0x93714e,0,2.87,1.8,3.36,.11,.13);face(trim,0,3.1,1.8,3.4,.17,.23);
  for(let j=-2;j<=2;j++)face(limestone,j*.51,3.36,1.72,.32,.42,.35);
  if(side===0){
   face(voidColor,0,1.09,1.80,1.22,1.62,.09);
   for(let i=-3;i<=3;i++){
    const h=1.32+Math.sqrt(.55**2-(i*.15)**2);
    face(i%2?umber:0x895134,i*.15,.33+h/2,1.87,.14,h,.09)
   }
   for(let j=-1;j<=1;j+=2){
    face(trim,j*.645,1.005,1.875,.19,1.36,.22);
    for(let y of [.63,1.42])face(0x382c26,j*.286,y,1.94,.48,.075,.065);
    face(brass,j*.095,1.09,1.955,.067,.097,.07)
   }
   for(let i=0;i<=10;i++){
    const r=PI*i/10;face(i%2?trim:limestone,.65*Math.cos(r),1.67+.65*Math.sin(r),1.88,.26,.196,.25,r)
   }
   for(let k=0;k<3;k++)face(0xbba580,0,.25-k*.09,2.12+k*.36,1.69+k*.18,.155,.42)
  }else{
   for(let j of [-.64,.64])face(voidColor,j,1.89,1.798,.13,.58,.05);
   face(red,0,2,1.84,.72,1.49,.08);face(brass,0,2.77,1.87,.9,.081,.1);
   face(0xffefca,0,2.1,1.9,.115,.77,.04);face(0xffefca,0,2.16,1.904,.49,.107,.04)
  }
 }
 for(const x of [-1.6,1.6])for(const z of [-1.6,1.6]){
  wall(new T.CylinderGeometry(.765,.88,3.58,16),x,2.07,z);
  drum(0xb19974,x,.52,z,.97,.47,.89);drum(trim,x,.81,z,.92,.105);
  drum(0x9c7956,x,3.21,z,.82,.16,.93);drum(trim,x,3.34,z,.94,.14);
  for(let j=0;j<8;j++){
   const a=j*PI/4;
   for(const [y,r,w,h,c] of [[1.85,.842,.115,.49,voidColor],[3.66,.763,.19,.39,voidColor],[3.04,.82,.14,.24,limestone]])
    block(c,x+Math.sin(a)*r,y,z+Math.cos(a)*r,w,h,.095,0,a)
  }
  drum(umber,x,3.92,z,1.054,.14);
  for(let j=0;j<6;j++){
   const r=1.06-.163*j;
   drum(j%2?0xb7492a:0xd35932,x,4.095+j*.239,z,r,.265,r-.192,12)
  }
  drum(brass,x,5.5,z,.082,.33,.009,8)
 }
 drum(0x8e6748,0,3.68,0,.93,1.07,.89,8);drum(0x3d6470,0,4.59,0,1.17,1.13,.06,8);
 const houses=[[15,5,1],[14,-9,.83],[-15,5,1.08],[-14,-9,.84],[1,15,.94]];
 for(const [x,z,s] of houses){
  const B=(c,i,y,j,w,h,d,t=0)=>block(c,x+i*s,y*s,z+j*s,w*s,h*s,d*s,0,0,t);
  const roof=z<0?0x426378:0xb1472c;
  shade(x+.95*s,z-.63*s,4.3*s,2.8*s,'#122530dc',-.32);
  shade(x,z,3.6*s,2.9*s,'#273120ea');
  B(0xa18b70,0,.22,0,3.63,.43,2.94);B(0xf5d39b,0,1.41,0,3.4,2.09,2.7);
  B(umber,0,2.43,0,3.72,.17,3.12);
  for(let j=0;j<7;j++)B(0xecc591,0,2.52+j*.14,0,3.36-j*.45,.15,2.71);
  for(const side of [-1,1]){
   B(0x573228,side*.975,2.97,0,2.27,.16,3.64,-side*.494);
   for(let j=0;j<5;j++){
    B(roof,side*(.235+j*.396),3.47-j*.212,0,.484,.142,3.64,-side*.494);
    B(z<0?0x557583:0xe57b4b,side*(.40+j*.396),3.42-j*.212,0,.065,.133,3.67,-side*.494)
   }
   for(let j of [-1.35,1.35])B(umber,1.64*side,1.43,j,.15,2.12,.15);
   B(umber,side,1.55,1.38,.61,.84,.08);B(0xffba54,side,1.55,1.43,.44,.66,.04);
   B(umber,side,1.55,1.46,.07,.73,.044);B(umber,side,1.55,1.46,.5,.08,.044);
   B(0x336264,side*1.7,1.51,.18,.1,.86,1.16);
   for(let j of [-.1,.45])B(0xffc579,side*1.77,1.5,j,.06,.66,.35);
   B(0x534032,side*1.74,1, .18,.25,.12,1.31);
   B(umber,side*1.52,1.42,1.93,.12,2.37,.12);
   for(let j=0;j<5;j++)B(0x477874,side*(.56+j*.23),.78,1.92,.08,.68,.08);
   B(0x426964,side*1.03,1.13,1.92,1.1,.1,.13);
  }
  B(0xc57245,0,3.59,0,.21,.17,3.72);B(0xad9173,-.81,3.57,-.72,.48,1.12,.5);
  B(umber,-.81,4.16,-.72,.62,.15,.63);B(0x336264,0,1.19,1.4,.72,1.65,.1);
  B(0xbb9673,0,.31,1.68,3.55,.23,.83);B(0xb69c7c,0,.14,2.19,1,.27,.32);
  B(0x396766,0,2.37,1.82,3.65,.145,.86);
  for(let j=-2;j<=2;j++)B(umber,j*.75,.42,-2.3,.115,.85,.12);
  for(let h of [.33,.65])B(0xa66c42,0,h,-2.3,3.19,.085,.092);
 }
 const overlaps=(list,x,z,d)=>list.some(({group:{position:p}})=>(x-p.x)**2+(z-p.z)**2<d*d);
 function tree(x,z,h,pine){
  if(overlaps(slots,x,z,2.05)||overlaps(plots,x,z,3.1)||roads.some(p=>(x-p.x)**2+(z-p.z)**2<2.8))return;
  shade(x+.31*h,z-.22*h,h*.73,h*.34,'#142c32be',-.6);shade(x,z,h*.32,h*.23,'#243d25cf');
  drum(0x583729,x,h*.19,z,h*.059,h*.41,h*.03,7);
  if(pine){
   for(let j=0;j<4;j++){
    drum([0x184438,0x24604a,0x398457,0x72a548][j],x,h*(.42+j*.136),z,h*(.288-j*.045),h*.37,0,9);
   }
  }else{
   const warm=rnd()<.28;
   for(let j=0;j<5;j++){
    const u=j*2.4,r=j===4?0:.157*h;
    add(rock,warm?[0xb05b2d,0xd47829,0xf7ac32,0xe79625,0xffcb54][j]:[0x2a6540,0x447b36,0x548e3f,0x85a938,0x9bbd49][j],x+r*Math.sin(u),h*(.49+.067*j),z+r*Math.cos(u),.55*h,.56*h,.52*h,u*.1,u);
   }
  }
 }
 for(const t of [[-5,-4,3.9,0],[-10.7,-5,4.3,1],[4,-5,4.25,1],[5.6,-5.65,2.85,0],[-10.7,4,3.25,0],[5.35,1,3.6,1],[-4,-11,5,1],[-5,11,3,0],[10.5,7.5,3.25,0]])tree(...t);
 for(let i=0;i<153;i++){
  const a=rnd()*tau,r=14+rnd()*78,x=r*Math.sin(a),z=r*Math.cos(a);
  if(Math.abs(x-45)<7||houses.some(([u,v])=>Math.hypot(u-x,v-z)<4))continue;
  tree(x,z,2.8+rnd()*3.2,i%3===0)
 }
 for(let i=0;i<520;i++){
  const r=3.45+Math.pow(rnd(),1.7)*45,a=rnd()*tau,x=r*Math.sin(a),z=r*Math.cos(a);
  if(Math.abs(x)<2&&z>0||Math.abs(x-45)<6)continue;
  if(overlaps(slots,x,z,1.25)||overlaps(plots,x,z,1.8)||roads.some(p=>(x-p.x)**2+(z-p.z)**2<2.6))continue;
  if(i%9===0){
   shade(x,z,1.21,.72,'#34412a98');
   for(let j=0;j<3;j++){
    const w=.28+rnd()*.64;
    add(rock,pick([0xa2967a,0x938b77,0x817961]),x+j*.36,.115,z+j*.09,w,w*.78,w,.4,rnd()*3,.29)
   }
  }else{
   for(let j=0;j<5;j++){
    const y=.065+rnd()*.107;
    ctx.fillStyle=pick(['#cad767','#38743b','#659931']);ctx.fillRect(x+rnd()*.4,z+rnd()*.26,.092,.2);
    if(j<3)add(rock,pick([0x658d30,0x33723c,0x9bb234]),x+j*.124,y*.42,z,.12,y*2.7,.13,0,a,j*.45-.54);
    if(j===3&&i%3===0)add(rock,pick([0xffc240,0xffedcc,0xd64330]),x+.11,.21,z,.135,.15,.14)
   }
  }
 }
 // Fade to a uniform verge before the texture reaches its clamped border.
 ctx.resetTransform();for(let j=0;j<4;j++){ctx.translate(n,0);ctx.rotate(PI/2);const border=ctx.createLinearGradient(0,0,0,94);border.addColorStop(0,"#699653");border.addColorStop(1,"#69965300");ctx.fillStyle=border;ctx.fillRect(0,0,n,94)}
 const field=texture(ctx);field.wrapS=field.wrapT=T.ClampToEdgeWrapping;
 field.repeat.set(420/128,420/128);field.offset.set(.5-210/128,.5-210/128);
 floor.material=new T.MeshStandardMaterial({map:field,roughness:1});
 for(const batch of chunks.values()){
  const g=new T.BufferGeometry();
  for(const [attr,data] of [['position',batch.p],['normal',batch.n],['color',batch.c]])g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
  g.setIndex(batch.i);g.computeBoundingSphere();
  const obj=new T.Mesh(g,material);scene.add(obj);
 }
 for(const geo of [box,rock,...cache.values()])geo.dispose();
 return {stone};
}
