import * as T from 'three'
import {Surface} from './gateCitadel'

const gold=0xffc462,bronze=0x995328,red=0x9d2717,dusk=0x312034
const {PI,sin,cos}=Math
// The doors sit just inside the stone arch, leaving the two flights of stairs clear.
export function trainingGate(){
 const root=new T.Group()
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.38,side:T.DoubleSide})
 const door=new Surface(),braces=new Surface(),armor=new Surface(),wards=new Surface()
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){
   const x=(i+.5)*.21,top=-2.68+Math.sqrt(2.11**2-x*x)+.08
   door.block(s*x,(top-5.9)/2,4.06,.206,5.9+top,.19,red,.85+.19*sin(i*44))
  }
  door.block(s*.062,-3.24,4.18,.099,5.28,.068,bronze)
  door.block(s*.055,-3.24,4.219,.021,5.28,.013,gold)
  for(let j=0;j<7;j++){
   const y=-5.54+j*.686
   for(let i=0;i<5;i++){
    const x=(.256+.396*i)*s
    if(y>-2.71+Math.sqrt(2.1**2-x*x))continue
    door.rod([x,y,4.16],[x,y,4.24],.065,gold,.026,8)
   }
  }
  const cx=.435*s
  door.rod([cx,-3.05,4.16],[cx,-3.05,4.29],.225,bronze,.171,10)
  for(let j=0;j<20;j++){
   const pt=(a:number):[number,number,number]=>[cx+.178*cos(a*PI/10),-3.226+.205*sin(a*PI/10),4.3]
   door.rod(pt(j),pt(j+1),.036,gold)
  }
  for(const y of [-5.2,-3.82,-2.46]){
   braces.block(s*1.09,y,4.186,1.94,.187,.07,dusk)
   for(const d of [-1,1])braces.block(s*1.09,y+d*.094,4.22,1.95,.028,.025,gold)
   braces.rod([s*2.06,y,4.24],[s*.35,y,4.24],.114,bronze,.01,6)
  }
  for(const y of [-4.74,-2.95,-1.16]){
   armor.block(3.37*s,y,4.39,.84,1.65,.09,dusk)
   for(const d of [-1,1]){
    armor.block(3.37*s+d*.41,y,4.46,.065,1.68,.11,gold)
    for(const a of [-1,1])armor.rod([3.37*s+a*.4,y,4.47],[3.37*s,y+.756*d,4.47],.063,bronze,.034)
    wards.rod([3.37*s,y+.39*d,4.51],[3.37*s,y,4.51],0,0x64fff5,.194,5)
   }
  }
  for(const y of [-4.8,-3.08,-1.36]){
   wards.rod([4.03*s,y-.11,4.39],[4.03*s,y+.11,4.39],.257,gold,.257,10)
  }
 }
 const tiers=[door,braces,armor,wards].map((surface,i)=>{
  const mesh=surface.mesh('Vermilion gates '+i,metal)
  mesh.receiveShadow=true
  root.add(mesh)
  return mesh
 })
 // An impact spreads over a hexagonal ward, then traces both wings in gold.
 const shield=new T.Mesh(new T.PlaneGeometry(43,13),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{progress:{value:0},victory:{value:0}},
  vertexShader:`
   varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec2 p;
   uniform float progress,victory;
   void main(){
    vec2 box=vec2(1.,1.732);
    vec2 q=p*1.36;
    vec2 a=mod(q,box)-.5*box,b=mod(q+box*.5,box)-.5*box;
    vec2 local=abs(dot(a,a)<dot(b,b)?a:b);
    float d=max(local.x,dot(local,vec2(.5,.866)));
    float line=smoothstep(.46,.495,d);
    float r=length(p);
    float wave=1.-smoothstep(.01,1.38,abs(r-progress*9.));
    float mask=1.-smoothstep(4.35,5.3,r);
    float wing=1.-smoothstep(.02,2.5,abs(abs(p.x)-progress*23.));
    float sweep=wing*exp(-abs(p.y-2.24)*3.)*(.4+line);
    float strength=mask*(.68*wave+(.75*wave+.39)*line)+sweep;
    vec3 tint=mix(vec3(1.,.52,.066),vec3(.3,1.,.78),victory*.7);
    gl_FragColor=vec4(tint+wave*.23,strength*sin(progress*3.14159));
    #include <colorspace_fragment>
   }`
 }))
 shield.position.set(0,-2.46,4.78)
 root.add(shield)
 return {root,pose(_time:number,rank:number,demo:number,success:number,quiet:boolean){
  tiers.forEach((m,i)=>m.visible=i<=rank)
  shield.visible=!quiet&&(demo>=0||success>=0)
  shield.material.uniforms.progress.value=Math.max(demo,success)
  shield.material.uniforms.victory.value=success>=0?1:0
 }}
}
