// Metres in a local frame. Visitors look toward -v, so their right is -u.
// Sources and the limits of the evidence are in notes.json.
export const white='#f3efdf', trim='#c2bba8', shadow='#494944', glass='#314953', stone='#d6c6a9',
  teal='#387d86', tile='#b7795f', iron='#43575b', base='#807b6b';
export function glazing(k,a,b,v,y,h,n,metal=white) {
  k.box(a,b,v,v+.08,y,y+h,glass);
  if (!k.lod) return;
  const w=(b-a)/n;
  for(let i=0;i<n;i++) k.box(a+i*w,a+(i+1)*w,v+.08,v+.095,y+.1,y+h-.08,
    ['#415760','#304349','#526872','#3a5053'][i%4]);
  for(let i=0;i<=n;i++) k.box(a+i*w-.038,a+i*w+.038,v+.09,v+.16,y,y+h,metal);
  for(const j of [0,.72,1]) k.box(a-.05,b+.05,v+.1,v+.17,y+j*h-.04,y+j*h+.04,metal);
}
export function mass(k,ring,holes,h,wall,roof=tile) {
  k.prism(ring,.02,.44,base,holes);
  k.prism(ring,.44,h,wall,holes);
  k.prism(ring,h,h+.12,roof,holes);
  function rim(len){
    k.box(0,len,-.18,0,h+.11,h+.48,wall);
    if(k.lod) k.box(-.03,len+.03,-.22,.045,h+.48,h+.55,white);
  }
  k.edges(ring,rim);
  for(const hole of holes){
    k.edges(hole,rim,{hole:true});
    k.flat(hole,.025,'#a2ae78');
  }
}
export function windows(k,len,levels,pitch,cap,deep=false){
  const n=Math.floor((len-.8)/pitch);
  if(!n) return;
  const w=(len-.8)/n;
  for(const y of levels){
    for(let j=0;j<n;j++){
      const x=.4+(j+.5)*w, a=x-w*.34,b=x+w*.34;
      glazing(k,a,b,0,y,1.9,k.lod===2?3:1,iron);
      if(k.lod) {
        k.box(a-.09,b+.09,0,.25,y-.11,y,cap);
        if(deep) k.box(a-.18,a,0,.53,y-.15,y+2.2,white);
      }
    }
    k.box(.15,len-.15,0,deep?.76:.43,y+1.96,y+2.1,cap);
  }
}
export function panels(k,x,y,n,m,h){
  if(!k.lod)return;
  for(let j=0;j<m;j++){
    const v=y-2.55*j;
    k.box(x,x+n*1.16,v-1.85,v,h,h+.16,'#c3c8c1');
    if(k.lod===1) k.box(x+.06,x+n*1.16-.06,v-1.8,v-.05,h+.16,h+.19,'#526979');
    else for(let i=0;i<n;i++){
      const u=x+1.16*i;
      k.box(u+.04,u+1.12,v-1.81,v-.04,h+.16,h+.2,i%3?'#42596a':'#536b7c');
      k.box(u+.04,u+1.12,v-.95,v-.91,h+.2,h+.21,'#a9bac0');
    }
  }
}
export function path(k,width,end,depth,hedge){
  const r=width/2;
  k.box(-r,r,end,depth,.005,.055,'#c6bca7');
  for(let i=0;i<3;i++) k.box(-r-.16,r+.16,end,end+1.2-i*.38,.055,.18+.13*i,'#b4aa96');
  if(!k.lod)return;
  for(let v=end+1.4;v<depth;v+=.9) k.box(-r,r,v,v+.022,.055,.061,'#968e80');
  for(const side of [-1,1]){
    const x=side*(r+1);
    k.box(x-.97,x+.97,end+1.2,depth,0,.1,'#8a9958');
    k.box(x-.84,x+.84,end+1.3,depth,.1,.41,hedge);
    if(k.lod===2) for(let i=0;i<(depth-end-1.6)/.59;i++)
      k.sphere(x+Math.sin(i*7)*.31,end+1.55+i*.59,.46,.46+.095*Math.sin(i*3.8),i%3?hedge:'#889f4d',6,4);
  }
}
export function courses(k,a,b,v,y,h){
  if(k.lod<2)return;
  for(let j=0;y+j*.33<h;j++){
    const z=y+j*.33;
    k.box(a,b,v,v+.018,z,z+.014,'#b7a688');
    for(let x=a+(j%2?.39:.78);x<b;x+=.78) k.box(x,x+.015,v,v+.015,z,Math.min(z+.33,h),'#b7a688');
  }
}
