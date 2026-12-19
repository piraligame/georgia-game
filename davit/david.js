import * as T from './vendor/three.module.js';
// Assemble the costume per joint, baking static shapes into a single coloured mesh per joint.
const V=T.Vector3, gold=0xeeb552, dark=0x29181a, leather=0x61331f, burgundy=0xa31524, skin=0xcb8052, ink=0x21161b;
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
function sculpt(node){
 const points=[],colors=[],normals=[];
 function add(geo,color,x,y,z,rx=0,ry=0,rz=0){
  const c=new T.Color(color),g=geo.index?geo.toNonIndexed():geo;
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  for(const n of g.attributes.position.array)points.push(n);
  for(const n of g.attributes.normal.array)normals.push(n);
  for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b);
 }
 function oval(c,x,y,z,w,h,d,rz=0){add(new T.SphereGeometry(1,14,10).scale(w,h,d),c,x,y,z,0,0,rz)}
 function band(c,y,w,h,d,top=w,x=0,z=0,rz=0,rx=0){add(new T.CylinderGeometry(top,w,h,20).scale(1,1,d/w),c,x,y,z,rx,0,rz)}
 function cord(c,r,...path){add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new V(...p))),path.length*3,r,7),c,0,0,0)}
 function done(){
  const g=new T.BufferGeometry();
  for(const [k,v] of Object.entries({position:points,normal:normals,color:colors}))g.setAttribute(k,new T.Float32BufferAttribute(v,3));
  if(node.isMesh){node.geometry=g;node.material=finish;return}
  const m=new T.Mesh(g,finish);m.castShadow=true;node.add(m);
 }
 return {oval,band,cord,done};
}
function cloak(body){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,'#8e091c');grad.addColorStop(.45,'#dc1733');grad.addColorStop(1,'#930b21');
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);ctx.strokeStyle='#edb455';ctx.lineWidth=7;ctx.strokeRect(10,0,492,499);ctx.lineWidth=2;ctx.strokeRect(18,0,476,490);
 ctx.translate(256,266);ctx.fillStyle='#ffe9bb';
 for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-26,1);ctx.lineTo(-26,-83);ctx.quadraticCurveTo(-28,-105,-51,-115);ctx.lineTo(-51,-126);ctx.lineTo(51,-126);ctx.lineTo(51,-115);ctx.quadraticCurveTo(28,-105,26,-83);ctx.lineTo(26,1);ctx.fill()}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const geo=new T.PlaneGeometry(1,1,18,14),p=geo.attributes.position,uv=geo.attributes.uv;
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:1}));body.add(m);m.frustumCulled=false;
 let lift=0;
 return (t,moving,dash,dt)=>{
  lift+=((dash?.85:moving?.48:.08)-lift)*(1-Math.exp(-dt*6));
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i)*2-1,v=1-uv.getY(i),q=v*v;
   const ripple=Math.sin(10*u+3*v+.45*Math.sin(t*3+v*2));
   p.setXYZ(i,u*(.33+.19*v)+q*.095*Math.sin(t*3)+v*.09,
    1.57-1.35*v+q*(lift*.45+.065*u*u+.035*Math.sin(t*5+u*4)),
    -.16-.10*Math.min(1,v*10)-.12*Math.sin(v*1.8)-lift*q-.052*ripple-.08*Math.cos(u*2)+.074*q*Math.sin(t*4-6*v));
  }p.needsUpdate=true;geo.computeVertexNormals()
 };
}
export function dress(body){
 const {rig:r,head,legs}=body.userData;
 const keep=new Set([head,...legs,r.bow,...[r.leftArm,r.rightArm].flatMap(a=>[a.upper,a.lower,a.hand])]);
 for(const m of [...body.children])if(!keep.has(m))body.remove(m);
 head.clear();head.position.y=1.776;r.cape=null;r.flow=cloak(body);
 let s=sculpt(body);
 s.band(dark,.79,.327,.34,.244,.24);s.band(gold,.63,.334,.024,.25,.33);
 s.band(leather,1.21,.249,.54,.192,.362);s.band(0x3a2020,1.45,.35,.14,.24,.27);
 s.band(dark,.984,.276,.143,.217,.28);s.oval(gold,0,.99,.222,.086,.061,.027);s.oval(leather,0,.99,.24,.053,.039,.014);
 s.band(skin,1.585,.123,.24,.12);s.oval(burgundy,0,1.526,0,.422,.114,.291);
 s.oval(0x731526,0,1.57,0,.348,.076,.247);
 s.cord(gold,.014,[-.4,1.51,.085],[-.25,1.466,.214],[.025,1.445,.275],[.32,1.5,.159]);
 s.cord(dark,.047,[-.265,1.045,.094],[-.08,1.21,.232],[.245,1.485,.23]);s.oval(gold,.23,1.49,.238,.07,.074,.034);
 s.oval(0xa12522,.23,1.49,.269,.036,.037,.016);
 for(const side of [-1,1]){
  s.cord(gold,.009,[side*.03,.64,.25],[side*.012,.85,.22],[side*.012,.96,.218]);
  for(let j=0;j<4;j++)s.oval(gold,side*.176,1.11+j*.08,.18+j*.012,.013,.013,.014);
 }
 // Slanted leather quiver, opening behind right shoulder
 s.band(0x66321d,1.39,.094,.78,.088,.126,-.345,-.49,.46);
 s.band(gold,1.723,.135,.033,.125,.135,-.51,-.49,.46);
 for(let j=0;j<5;j++){
  let x=-.52+(j-2)*.036,z=-.49+.058*Math.sin(j*3.8),y=1.912+.035*(j%3),a=.5-.056*(j-2);
  s.band(0xd8ae68,y,.013,.54,.013,.013,x-.088,z,a);
  s.oval(0xffedc1,x-.16,y+.144,z,.027,.088,.018,a);
 }
 s.done();
 s=sculpt(head);
 s.oval(skin,0,0,.008,.204,.25,.205);s.oval(ink,0,.064,-.057,.239,.266,.222);
 s.oval(0x38201b,0,-.136,.091,.184,.15,.145);
 s.oval(skin,0,-.025,.154,.149,.101,.053);
 for(const side of [-1,1]){
  s.oval(skin,side*.196,-.018,.01,.04,.069,.041);
  s.oval(ink,side*.082,.004,.201,.022,.016,.01);
  s.oval(ink,side*.083,.045,.195,.063,.014,.015,side*.15);
  s.oval(ink,side*.055,-.112,.229,.072,.023,.022,-side*.23);
  s.oval(ink,side*.176,-.094,-.1,.069,.142,.118);
 }
 s.oval(skin,0,-.042,.211,.032,.061,.042);
 for(let j=-3;j<=3;j++)s.oval(j%2?0x302025:ink,j*.057,.223-.007*j*j,.025,.079,.102,.179,-.24);
 s.band(gold,.133,.234,.058,.223,.228,0,-.014);s.oval(gold,0,.13,.209,.045,.043,.016);s.oval(burgundy,0,.13,.222,.021,.024,.009);s.done();
 for(const a of [r.leftArm,r.rightArm]){
  a.shoulder.set(.337*a.side,1.43,0);
  s=sculpt(a.upper);s.oval(0x49515b,0,0,0,.113,.586,.115);s.band(dark,-.18,.14,.54,.135,.119);s.band(gold,.08,.122,.055,.12);s.oval(burgundy,0,-.465,0,.151,.29,.15);s.done();
  s=sculpt(a.lower);s.oval(0x505254,0,0,0,.092,.61,.092);s.band(leather,.043,.109,.79,.108,.078);for(let j of [-.326,.35])s.band(gold,j,j<0?.112:.088,.044,j<0?.112:.088);s.done();
  s=sculpt(a.hand);
  if(a.side<0){
   s.oval(0x482519,0,-.013,0,.078,.091,.058);
   for(let k=0;k<4;k++)s.oval(skin,(k-1.5)*.034,-.087+.006*Math.abs(k-1),.026,.02,.051,.029);
   s.oval(skin,-.068,-.039,.045,.026,.055,.027,.34);
  }else{
   s.oval(0x472314,.035,.005,-.01,.079,.108,.081);
   for(let k=0;k<4;k++)s.oval(skin,-.013,(k-1.5)*.039,.06,.066,.024,.039);
   s.oval(skin,-.069,.018,-.001,.036,.064,.038,-.25);
  }
  s.done();
 }
 for(let i=0;i<2;i++){
  const leg=legs[i];leg.clear();leg.position.set(i?.145:-.145,.783,0);
  s=sculpt(leg);s.oval(0x30242a,0,-.19,0,.137,.26,.14);s.done();
  const shin=new T.Group();leg.add(shin);leg.userData.shin=shin;shin.position.y=-.37;
  s=sculpt(shin);s.band(0x46271b,-.179,.083,.354,.09,.113);s.band(0x96502a,-.052,.122,.067,.121);s.band(gold,-.089,.115,.013,.114);
  s.oval(0x442319,0,-.335,.056,.107,.097,.171);s.oval(ink,0,-.399,.067,.112,.035,.184);s.done()
 }
 for(const obj of r.bow.children)if(obj.geometry?.type==='BoxGeometry')obj.visible=false;
 s=sculpt(r.bow);s.band(dark,-.04,.063,.22,.063);for(const sign of [-1,1])s.band(gold,sign*.11-.04,.068,.032,.068);s.done();
}
