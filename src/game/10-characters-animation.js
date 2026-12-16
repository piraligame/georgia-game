function person(color,hero=false){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const costume=mat(color);
  const pants=mat(0x35423f),boot=mat(0x41362d);
  cyl(body,.41,.49,.95,costume,0,1.04,0);
  // Layered leather jerkin, belt and light armour improve the character's silhouette.
  cube(body,.93,.16,.6,materials.wood,0,.77,0);
  const buckle=cube(body,.24,.18,.09,materials.gold,0,.78,.36);
  if(hero){
    cube(body,.83,.17,.62,materials.gold,0,1.45,-.12);
    cube(body,.46,.24,.35,materials.dark,0,1.12,-.42);
    for(const side of [-1,1])cube(body,.27,.35,.24,materials.wood,side*.46,1.34,0);
  }
  const head=new THREE.Group();head.position.set(0,1.73,0);body.add(head);
  sphere(head,.34,materials.skin);
  sphere(head,.35,hero?materials.dark:mat(0x583e39),0,.22,-.075);
  if(hero){
    cube(head,.4,.12,.24,materials.dark,0,.17,.19);
    sphere(head,.065,materials.dark,-.12,.025,.3);
    sphere(head,.065,materials.dark,.12,.025,.3);
  }
  const legs=[];
  for(const sign of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(sign*.24,.63,0);body.add(pivot);
    cube(pivot,.26,.54,.29,pants,0,-.28,0);
    cube(pivot,.29,.23,.42,boot,0,-.57,.075);
    legs.push(pivot);
  }
  body.userData.legs=legs;body.userData.head=head;
  if(hero){
    // Two-segment arms in body space. The hands are constrained to the bow grip and nock.
    function bowArm(side){
      const upper=cube(body,.25,1,.25,costume),lower=cube(body,.23,1,.23,costume);
      const hand=sphere(body,.145,materials.skin);
      return {upper,lower,hand,shoulder:new THREE.Vector3(side*.43,1.37,.02),side};
    }
    const leftArm=bowArm(1),rightArm=bowArm(-1);
    // +Z is the arrow's actual flight axis; the limbs lie in the YZ plane.
    const bow=new THREE.Group();body.add(bow);
    const wood=mat(0x754021,.69),lacquer=mat(0xc7954b,.4),cord=mat(0xffe6ae,.71);
    const outline=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,-.73,-.36),new THREE.Vector3(0,-.60,-.20),
      new THREE.Vector3(0,-.29,-.045),new THREE.Vector3(0,0,0),
      new THREE.Vector3(0,.29,-.045),new THREE.Vector3(0,.60,-.20),
      new THREE.Vector3(0,.73,-.36)
    ]);
    mesh(bow,new THREE.TubeGeometry(outline,28,.058,6,false),wood);
    const inner=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,-.62,-.23),new THREE.Vector3(0,-.28,-.08),
      new THREE.Vector3(0,0,-.045),new THREE.Vector3(0,.28,-.08),
      new THREE.Vector3(0,.62,-.23)
    ]);
    mesh(bow,new THREE.TubeGeometry(inner,20,.019,5,false),lacquer);
    for(const sign of [-1,1]){
      sphere(bow,.075,lacquer,0,sign*.73,-.36);
      cube(bow,.11,.14,.12,materials.gold,0,sign*.55,-.16);
    }
    cube(bow,.14,.23,.14,materials.dark,0,-.10,0);
    const stringA=cyl(bow,.016,.016,.75,cord),stringB=cyl(bow,.016,.016,.75,cord);
    const heldArrow=new THREE.Group();bow.add(heldArrow);
    const shaft=cyl(heldArrow,.025,.025,1.36,materials.wood,0,0,0);shaft.rotation.x=Math.PI/2;
    const arrowTip=cone(heldArrow,.09,.19,materials.wall,0,0,.75);arrowTip.rotation.x=Math.PI/2;
    for(const xx of [-.055,.055])cube(heldArrow,.045,.10,.18,materials.yellow,xx,0,-.56);
    // Reusable scratch vectors prevent per-frame allocation for the new constraints.
    const aimScratch={target:new THREE.Vector3(),forward:new THREE.Vector3(),side:new THREE.Vector3(),
      up:new THREE.Vector3(),grip:new THREE.Vector3(),nock:new THREE.Vector3(),hand:new THREE.Vector3(),
      tail:new THREE.Vector3(),elbow:new THREE.Vector3(),segment:new THREE.Vector3(),axis:new THREE.Vector3(0,1,0),
      worldQ:new THREE.Quaternion(),matrix:new THREE.Matrix4(),zero:new THREE.Vector3(),
      top:new THREE.Vector3(0,.73,-.36),bottom:new THREE.Vector3(0,-.73,-.36)};
    const quiver=cyl(body,.22,.25,.8,materials.wood,-.42,1.2,-.44);quiver.rotation.z=-.25;
    for(const xx of [-.51,-.36,-.23]){cyl(body,.025,.025,.70,materials.wall,xx,1.69,-.47)}
    const cape=mesh(body,new THREE.PlaneGeometry(.85,1.18),new THREE.MeshStandardMaterial({color:0x405953,side:THREE.DoubleSide,roughness:1}),0,1.1,-.46);
    cape.rotation.x=-.12;
    body.userData.rig={bow,leftArm,rightArm,stringA,stringB,heldArrow,aimScratch,draw:0,shotFlash:0,phase:rand(0,6),
      recoil:0,pose:'idle',poseTime:0,aimCharge:0,cape};
  }else{
    const leftArm=new THREE.Group();leftArm.position.set(-.39,1.4,.02);body.add(leftArm);
    cube(leftArm,.26,.68,.22,costume,-.05,-.32,.04);
    const rightArm=new THREE.Group();rightArm.position.set(.39,1.4,.02);body.add(rightArm);
    cube(rightArm,.26,.68,.22,costume,.05,-.32,.04);
    const spear=cyl(rightArm,.06,.06,1.5,materials.wood,.14,-.05,.23);spear.rotation.z=-.12;
    const spearTip=cone(rightArm,.14,.35,materials.wall,.25,.80,.23);
    body.userData.leftArm=leftArm;body.userData.rightArm=rightArm;
  }
  return {group:g,body};
}

function alignRod(obj,a,b){
  obj.position.copy(a).add(b).multiplyScalar(.5);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
  obj.scale.y=b.distanceTo(a)/.75;
}
function moveActorLegs(body,time,moving,dt,speed=1){
  const legs=body.userData.legs;
  if(!legs)return;
  const stride=moving?Math.sin(time*.014*speed)*.63:0;
  legs[0].rotation.x=THREE.MathUtils.lerp(legs[0].rotation.x,stride,Math.min(1,dt*14));
  legs[1].rotation.x=THREE.MathUtils.lerp(legs[1].rotation.x,-stride,Math.min(1,dt*14));
}
function turnActor(g,desired,dt,sharpness=13){
  const delta=Math.atan2(Math.sin(desired-g.rotation.y),Math.cos(desired-g.rotation.y));
  g.rotation.y+=delta*Math.min(1,dt*sharpness);
}
function poseBowArm(arm,hand,scratch){
  const elbow=scratch.elbow.copy(arm.shoulder).lerp(hand,.52);
  elbow.x+=arm.side*.15;elbow.y-=.14;elbow.z-=.055;
  function segment(obj,a,b){
    const v=scratch.segment.subVectors(b,a);
    obj.position.copy(a).add(b).multiplyScalar(.5);
    obj.scale.y=Math.max(.06,v.length());
    obj.quaternion.setFromUnitVectors(scratch.axis,v.normalize());
  }
  segment(arm.upper,arm.shoulder,elbow);
  segment(arm.lower,elbow,hand);
  arm.hand.position.copy(hand);
}
function animateArcher(body,time,targetWorld,dt,moving=false,dashing=false,willFire=false){
  const rig=body.userData.rig;if(!rig)return;
  const hasTarget=!!targetWorld,s=rig.aimScratch;
  const isHero=body===hero.body;
  const cooldown=isHero?state.attackCd:(body.userData.attackCd??.6);
  const reload=isHero?state.shotInterval:.60;
  const recoil=willFire?0:rig.shotFlash;
  const canAim=hasTarget&&(willFire||recoil<.70);
  const charge=willFire?1:canAim?THREE.MathUtils.clamp(1-Math.max(0,cooldown)/reload,0,1):0;
  const desired=canAim?(charge>.35?'draw':'aim'):recoil>.2?'release':moving?'run':'idle';
  if(rig.pose!==desired){rig.pose=desired;rig.poseTime=0}else rig.poseTime+=dt;
  const smooth=willFire?1:1-Math.exp(-dt*17);
  const drawTarget=canAim?charge*charge*(3-2*charge):0;
  rig.draw=willFire?1:THREE.MathUtils.lerp(rig.draw,drawTarget,1-Math.exp(-dt*24));
  const walk=moving?Math.sin(time*.016+rig.phase):0,breath=Math.sin(time*.0028+rig.phase);
  moveActorLegs(body,time,moving,dt,dashing?2:1);
  body.position.y=moving?Math.abs(walk)*.095:breath*.02;
  body.rotation.z=THREE.MathUtils.lerp(body.rotation.z,moving?walk*.045:breath*.014,smooth);
  body.rotation.x=THREE.MathUtils.lerp(body.rotation.x,hasTarget?-.035:0,smooth);
  body.updateWorldMatrix(true,false);
  // Convert the target and upright axis into body space, even with a rotated parent.
  body.getWorldQuaternion(s.worldQ).invert();
  s.up.set(0,1,0).applyQuaternion(s.worldQ);
  if(hasTarget){
    body.worldToLocal(s.target.copy(targetWorld));
    s.forward.set(s.target.x,0,s.target.z);
    if(s.forward.lengthSq()<1e-8)s.forward.set(0,0,1);
    s.forward.normalize();s.side.set(s.forward.z,0,-s.forward.x);
    s.grip.set(0,1.30,0).addScaledVector(s.forward,.66).addScaledVector(s.side,.25);
    // Align bow +Z to the target, independent of screen direction or arm rotation.
    s.forward.subVectors(s.target,s.grip);
    if(s.forward.lengthSq()<1e-8)s.forward.set(0,0,1);
    s.forward.normalize();
    // LookAt's +Z axis points from the second argument to the first.
    if(Math.abs(s.forward.dot(s.up))>.985)s.up.set(1,0,0);
    s.matrix.lookAt(s.forward,s.zero,s.up);
    rig.bow.quaternion.setFromRotationMatrix(s.matrix);
    rig.bow.position.copy(s.grip);
  }else{
    rig.bow.position.set(.49,.90,.30+walk*.06);
    rig.bow.quaternion.setFromEuler(new THREE.Euler(.57,0,-.34));
  }
  const pull=rig.draw*.55;
  const nockZ=-.36-pull+Math.sin(recoil*24)*recoil*.035;
  s.nock.set(0,0,nockZ);
  rig.heldArrow.position.set(0,0,nockZ+.68);
  rig.heldArrow.visible=hasTarget&&(willFire||recoil<.58);
  alignRod(rig.stringA,s.top,s.nock);
  alignRod(rig.stringB,s.nock,s.bottom);
  // Both hands track actual bow points; no compounded Euler rotation or detached grip.
  s.hand.set(0,-.10,0).applyQuaternion(rig.bow.quaternion).add(rig.bow.position);
  poseBowArm(rig.leftArm,s.hand,s);
  if(hasTarget){
    s.tail.copy(s.nock).applyQuaternion(rig.bow.quaternion).add(rig.bow.position);
    // Release the string, then settle back into the next draw.
    s.tail.z-=recoil*.12;
  }else s.tail.set(-.49,.78,.18-walk*.11);
  poseBowArm(rig.rightArm,s.tail,s);
  body.userData.head.rotation.y=hasTarget?0:Math.sin(time*.0018+rig.phase)*.10;
  if(rig.cape)rig.cape.rotation.x=-.17+(moving?walk*.09:breath*.025);
  rig.shotFlash=willFire?0:Math.max(0,recoil-dt*6.8);
}
