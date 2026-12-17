// Small orthographic depth renderer shared by the offline gallery and the proof sheet.
// Axes in metres: x right along the frontage, y up, z out towards the viewer.
function axes(a,e){
  const c=Math.cos(a),s=Math.sin(a),u=Math.cos(e),v=Math.sin(e);
  return [[c,0,-s],[-s*v,u,-c*v],[s*u,v,c*u]];
}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function raster(tris,basis,center,scale,w,h,pixels){
  const depth=new Float32Array(w*h).fill(-1e6), [r,u,f]=basis;
  const p=new Float64Array(9);
  for(let i=0;i<tris.length;i+=12){
    for(let j=0;j<9;j+=3){
      const x=tris[i+j]-center[0],y=tris[i+j+1]-center[1],z=tris[i+j+2]-center[2];
      p[j]=w*.5+(x*r[0]+y*r[1]+z*r[2])*scale;
      p[j+1]=h*.5-(x*u[0]+y*u[1]+z*u[2])*scale;
      p[j+2]=x*f[0]+y*f[1]+z*f[2];
    }
    const ax=p[0],ay=p[1],bx=p[3]-ax,by=p[4]-ay,cx=p[6]-ax,cy=p[7]-ay;
    const det=bx*cy-by*cx;
    if(det>=-1e-7)continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,p[3],p[6]))),x1=Math.min(w-1,Math.floor(Math.max(ax,p[3],p[6])));
    const y0=Math.max(0,Math.ceil(Math.min(ay,p[4],p[7]))),y1=Math.min(h-1,Math.floor(Math.max(ay,p[4],p[7])));
    if(x0>x1||y0>y1)continue;
    let red,green,blue;
    if(pixels){
      const dx=tris[i+3]-tris[i],dy=tris[i+4]-tris[i+1],dz=tris[i+5]-tris[i+2];
      const ex=tris[i+6]-tris[i],ey=tris[i+7]-tris[i+1],ez=tris[i+8]-tris[i+2];
      const n=[dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex];
      const k=.74+(.35*Math.max(0,dot(n,sun[2]))+.09*n[1])/Math.hypot(...n);
      red=tris[i+9]*k;green=tris[i+10]*k;blue=tris[i+11]*k;
    }
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const a=((x-ax)*cy-(y-ay)*cx)/det,b=((y-ay)*bx-(x-ax)*by)/det;
      if(a<-.00001||b<-.00001||a+b>1.00001)continue;
      const z=p[2]+a*(p[5]-p[2])+b*(p[8]-p[2]),j=y*w+x;
      if(z<=depth[j])continue;
      depth[j]=z;
      if(pixels){pixels[4*j]=red;pixels[4*j+1]=green;pixels[4*j+2]=blue;}
    }
  }
  return depth;
}
const sun=axes(-.7,.84);
export function render(tris,w,h,camera,quick=false){
  const {a,e,center,span}=camera, view=axes(a,e),scale=Math.min(w/span,h/(span*.55));
  const pixels=new Uint8ClampedArray(w*h*4),depth=raster(tris,view,center,scale,w,h,pixels);
  const n=quick?0:1536,ss=n/Math.max(span*1.48,44);
  const light=n?raster(tris,sun,center,ss,n,n):null;
  const rot=sun.map(axis=>view.map(b=>dot(b,axis)));
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
    const px=(x-w/2)/scale,py=(h/2-y)/scale,t=j*4;
    let z=depth[j],ao=0;
    if(z<-1e5){
      z=(-center[1]-py*view[1][1])/view[2][1];
      pixels[t]=235;pixels[t+1]=234;pixels[t+2]=220;
    }else if(!quick&&x>=3&&y>=3&&x<w-3&&y<h-3){
      for(const d of [-3,3,-3*w,3*w]){
        const dz=depth[j+d]-z;
        if(dz>.1&&dz<2.5)ao+=.055;
      }
    }
    if(light){
      const u=Math.round(n/2+ss*(px*rot[0][0]+py*rot[0][1]+z*rot[0][2]));
      const v=Math.round(n/2-ss*(px*rot[1][0]+py*rot[1][1]+z*rot[1][2]));
      if(u>0&&v>0&&u<n-1&&v<n-1){
        const s=px*rot[2][0]+py*rot[2][1]+z*rot[2][2]+2.8/ss;
        const k=v*n+u;
        ao+=.06*((light[k]>s)+(light[k+1]>s)+(light[k-1]>s)+(light[k-n]>s)+(light[k+n]>s));
      }
    }
    pixels[t]*=1-ao;pixels[t+1]*=1-.92*ao;pixels[t+2]*=1-.76*ao;pixels[t+3]=255;
  }
  return pixels;
}
export function framing(key,preset){
  const [x,z,size]=({dese:[-13,-14,106],ee:[73,-28,180],spl:[0,-13,65]})[key];
  if(preset==='door') return {a:key==='dese'?-.075:key==='ee'?-.34:.29,e:key==='dese'?.065:.108,center:[0,key==='dese'?5.15:4,1],span:key==='spl'?28:26};
  if(preset==='roof') return {a:0,e:Math.PI/2,center:[x,3,z],span:Math.max(size,key==='spl'?103:key==='dese'?110:size)};
  return {a:key==='ee'?-.34:.53,e:.58,center:[x,3,z],span:size*1.21};
}
