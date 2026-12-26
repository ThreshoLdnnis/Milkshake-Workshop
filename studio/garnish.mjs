// Offline food animation renderer. Node 20+ and FFmpeg 7.1.
// Run in studio with: node garnish.mjs avocado   or   node garnish.mjs mango
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const ff=process.env.FFMPEG||'ffmpeg',flavor=process.argv[2],av=flavor==='avocado';
if(!['avocado','mango'].includes(flavor))throw Error('choose avocado or mango');
const path='../media/'+flavor+'/';
function read(args){
 const p=spawnSync(ff,['-loglevel','error',...args],{maxBuffer:20000000});
 if(p.status!==0)throw Error(p.stderr?.toString()||'ffmpeg unavailable');
 return p.stdout;
}
const A=read(['-i','produce.png','-pix_fmt','rgba','-f','rawvideo','pipe:1']);
const src=read(['-ss','4','-i',path+'5.mp4','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1']);
const W=512,H=386,topX=696,halfW=W/2,S=2,width=W*S,height=H*S;
const plate=Buffer.alloc(W*H*3);
for(let y=0;y<H;y++)src.copy(plate,y*W*3,(1920*y+topX)*3,(1920*y+topX+W)*3);
const sin=Math.sin,cos=Math.cos,exp=Math.exp,rad=Math.PI/180;
const clamp=(x,lo=0,hi=1)=>x<lo?lo:x>hi?hi:x;
const ramp=(x,l,h)=>{const t=clamp((x-l)/(h-l));return t*t*(3-2*t)};
let seed=av?7023:9787;
function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
const shapes=[
 // Atlas window and depth profile. Screen-space y points down, z towards camera.
 [16,145,490,250], [550,50,420,435], [1031,36,494,456],
 [5,556,505,413], [536,610,440,321], [1056,598,455,362]
];
const objs=[];
function put(kind,x,y,w,angle,hit,tilt=0,turn=0,brightness=1,mirrored=false,phase=6){
 const [tx,ty,tw,th]=shapes[kind],small=kind===4||kind===5,leaf=kind===3;
 const h=w*th/tw,divs=w>60?26:10,vertices=[],faces=[];
 for(let j=0;j<=divs;j++)for(let i=0;i<=divs;i++){
  const a=i/divs,b=j/divs,u=a-.5,v=b-.5;
  const z=kind===0?.09*(1-4*u*u)+v*.1:
    kind===1?.36-Math.max(v*.83,Math.abs(u)*.92-v*.43):
    kind===2?.035*(1-4*u*u)+v*.06:
    kind===3?.089*sin(a*7)+.12*sin(b*5)-.42*u*v:
    kind===4?.32*Math.sqrt(Math.max(0,1-3.4*u*u-3.2*v*v)):
    .15*(1-4*u*u);
  const idx=vertices.length;
  vertices.push({x:u*w*(mirrored?-1:1),y:v*h,z:w*z,tx:tx+a*tw,ty:ty+b*th});
  if(i&&j)faces.push([idx-divs-2,idx-divs-1,idx],[idx-divs-2,idx,idx-1]);
 }
 objs.push({kind,x,y,w,h,vertices,faces,angle:angle*rad,hit,tilt:tilt*rad,turn:turn*rad,brightness,phase,
  bounce:leaf?3:small?10+rand()*12:kind===1?6:3.7,turns:(rand()-.5)*(small?9:leaf?1:1.7),
  fall:leaf?1.34:small?.62+rand()*.12:.81+rand()*.11,
  spin:(rand()-.5)*(small?5.8:1.22),tumble:(rand()-.5)*(small?5:1.42),
  offset:(rand()-.5)*(small?83:64),shake:(rand()-.5)*2,drift:leaf?24:5});
}
if(av){
 // Overlapping avocado fan. Each wedge lands on the one before it.
 put(0,8,256,161,93,.98,-25,28,.86,true);
 put(0,-16,252,186,83,1.32,-13,13,.94,true);
 put(0,-41,260,176,75,1.66,-20,-16,1.01,true);
 put(0,-69,271,164,61,2.04,5,-18,.95,true);
 put(0,-85,283,148,48,2.36,-6,19,1.04,true);
 put(0,49,279,153,108,2.72,-13,15,.89);
 put(0,72,287,151,122,3.07,-15,-6,1.01);
}else{
 // Mango and two fresh half-moons of blood orange.
 put(1,-47,264,86,9,.82,-6,11,.88);
 put(1,6,239,91,-18,1.03,-5,4,.96,true);
 put(2,82,250,126,157,1.29,-7,-8,.87);
 put(1,107,289,87,-31,1.55,10,4,.91);
 put(2,-85,245,129,205,1.81,4,-6,.99,true);
 put(1,-107,303,84,9,2.01,-6,-6,.92,true);
 put(1,52,307,90,19,2.27,-2,13,.99,true);
 put(1,-21,270,92,10,2.54,-15,-10,.97);
 put(1,7,240,94,-18,2.83,10,-10,.96,true);
 put(1,-52,317,75,-24,3.08,-15,4,.99,true);
}
for(let j=0;j<(av?24:10);j++){
 const x=(rand()-.5)*223;
 const y=av?254+.0028*x*x+rand()*31:255+Math.abs(x)*.27+rand()*37;
 const size=av?10+rand()*17:22+rand()*24;
 put(av?4:5,x,y,size,rand()*360,.76+j*(av?.084:.188),rand()*54-27,rand()*58-29,.75+rand()*.29,rand()>.5,7);
}
for(let j=0;j<(av?54:19);j++){
 const x=(rand()-.5)*224,y=(av?254:252)+.0036*x*x+rand()*48;
 put(j%3===0||!av?5:4,x,y,3+rand()*8,rand()*360,.79+j*(av?.038:.12),20,-15,.68+rand()*.23,true,7);
}
put(3,av?55:35,av?225:190,av?128:114,av?26:12,3.22,-5,5,.91,false,7);

function pose(o,t){
 const dt=t-o.hit;
 const flying=dt<0,leaf=o.kind===3;
 const f=clamp(-dt/o.fall);
 const b=dt>=0?Math.abs(sin(16*dt))*exp(-6.8*dt):0;
 const lift=leaf?(1.1*f-.1*f*f):(2*f-f*f);
 const sway=leaf?sin(f*8)*sin(f*3.14):0;
 const x=o.x+halfW+o.offset*f+o.drift*sway+o.shake*b*6;
 const y=o.y-(o.y+o.w*.86+8)*lift-b*o.bounce*1.8+(dt>0?2.8*exp(-dt*15)*sin(30*dt):0);
 const r=o.angle+f*o.turns+o.shake*b*.2+sway*.31;
 const p=o.tilt+o.spin*f+.12*b;
 const q=o.turn+o.tumble*f+.09*b;
 const sr=sin(r),cr=cos(r),sp=sin(p),cp=cos(p),sq=sin(q),cq=cos(q);
 const light=o.brightness*(.945+.055*cp*cq+.125*sq-.085*sp);
 const points=o.vertices.map(v=>{
  const xx=v.x*cq+v.z*sq,zz=v.z*cq-v.x*sq;
  const yy=v.y*cp-zz*sp,depth=v.y*sp+zz*cp;
  const k=(1+depth/1750)*1.01;
  return [S*(x+(xx*cr-yy*sr)*k),S*(y+(xx*sr+yy*cr)*k),depth,v.tx,v.ty];
 });
 return {points,light,x,y,contact:1-ramp(o.y-y,0,o.w*.8+35)};
}

const N=width*height;
const buf=new Uint8ClampedArray(N*3),base=new Uint8ClampedArray(N*3);
const depth=new Float32Array(N),rgb=new Uint8ClampedArray(N*3);
const shade=new Float32Array(N),tmp=new Float32Array(N);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 let a=((y>>1)*W+(x>>1))*3,k=(y*width+x)*3;
 base[k]=plate[a];base[k+1]=plate[a+1];base[k+2]=plate[a+2];
}
function draw(o,t){
 if(t<o.hit-o.fall)return;
 const {points,light,x,y,contact}=pose(o,t);
 const left=Math.max(0,Math.floor(S*(x-o.w))),right=Math.min(width,Math.ceil(S*(x+o.w)));
 const top=Math.max(0,Math.floor(S*(y-o.w))),bottom=Math.min(height,Math.ceil(S*(y+o.w)));
 if(bottom<1)return;
 for(let j=top;j<bottom;j++)depth.fill(-1e4,j*width+left,j*width+right);
 let x0=right,y0=bottom,x1=left,y1=top;
 for(let f=0;f<o.faces.length;f++){
   const tri=o.faces[f],a=points[tri[0]],b=points[tri[1]],c=points[tri[2]];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],div=dx*ey-dy*ex;
   if(Math.abs(div)<.001)continue;
   const l=Math.max(left,Math.floor(Math.min(a[0],b[0],c[0]))),r=Math.min(right,Math.ceil(Math.max(a[0],b[0],c[0])));
   const u=Math.max(top,Math.floor(Math.min(a[1],b[1],c[1]))),d=Math.min(bottom,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let j=u;j<d;j++)for(let i=l;i<r;i++){
    let h=i+.5-a[0],v=j+.5-a[1];
    const m=(h*ey-v*ex)/div,n=(dx*v-dy*h)/div;
    if(m<0||n<0||m+n>1)continue;
    const w=1-m-n,p=j*width+i,z=a[2]*w+b[2]*m+c[2]*n;
    if(z<=depth[p])continue;
    const s=((a[4]*w+b[4]*m+c[4]*n)|0)*1536+((a[3]*w+b[3]*m+c[3]*n)|0),idx=s*4;
    if(A[idx+3]<130)continue;
    depth[p]=z;x0=Math.min(i,x0);x1=Math.max(i,x1);y0=Math.min(j,y0);y1=Math.max(j,y1);
    const factor=light*clamp(.98+z/o.w*.27-(j/S-y)/o.w*.18-.14*contact*ramp(j/S,264,319),.6,1.13);
    const k=3*p;
    const soft=o.kind===1?.945:o.kind===2?.91:.98;
    const ambient=(A[idx]*.3+A[idx+1]*.6+A[idx+2]*.1)*(1-soft);
    rgb[k]=(A[idx]*soft+ambient)*factor+2;rgb[k+1]=(A[idx+1]*soft+ambient)*factor+1;rgb[k+2]=(A[idx+2]*soft+ambient)*factor+2;
   }
 }
 if(y0>y1)return;
 if(contact>.025){
  // Soft shadow with penumbra broadening with distance to the yogurt surface.
  const radius=Math.ceil(S*(.8+o.w*.033+(1-contact)*6)),rw=radius*2+1;
  const offX=Math.round(S*(.5+o.w*.028)),offY=Math.round(S*(1.5+o.w*.035));
  const xl=x0-radius,xr=x1+radius;
  for(let j=y0;j<=y1;j++){
    let sum=0;
    for(let i=xl;i<=xr;i++){
     if(i+radius<=x1&&depth[j*width+i+radius]>-9999)sum++;
     if(i-radius>x0&&depth[j*width+i-radius-1]>-9999)sum--;
     tmp[j*width+i]=sum;
    }
  }
  for(let i=xl;i<=xr;i++){
   let sum=0;
   for(let j=y0-radius;j<=y1+radius;j++){
    if(j+radius<=y1)sum+=tmp[(j+radius)*width+i];
    if(j-radius>y0)sum-=tmp[(j-radius-1)*width+i];
    if(sum<=0)continue;
    const v=(j+offY)*width+i+offX;
    const k=v*3,cover=buf[k]!==base[k]||buf[k+1]!==base[k+1]||buf[k+2]!==base[k+2];
    const tonality=cover?.43:.43*ramp(j/S,248,282);
    const s=tonality*contact*sum/(rw*rw);
    buf[k]*=1-s*.87;buf[k+1]*=1-s;buf[k+2]*=1-s*1.15;
   }
  }
 }
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const p=j*width+i,k=p*3;
   if(depth[p]<-9999)continue;
   if(o.kind===3&&j/S>y+.226*o.w&&(i/S-x)<.06*o.w&&contact>.9)continue;
   buf[k]=rgb[k];buf[k+1]=rgb[k+1];buf[k+2]=rgb[k+2];
 }
}
const glass=new Float32Array(W*H);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=(i-halfW)/158,dy=j-(281+25*Math.sqrt(Math.max(0,1-x*x)));
  glass[j*W+i]=dy< -4?1:(1-ramp(dy,-4,0))+.94*ramp(dy,0,3)*(1-ramp(dy,20,58))*(.87+.116*Math.cos(dy*.46));
}
const working=Buffer.alloc(W*H*3);
function sample(frame,step){
 buf.set(base);
 for(let ii=0;ii<objs.length;ii++){
   const o=objs[ii];
   if(o.phase>step)continue;
   draw(o,o.phase===step?frame/25:4.24);
   if(ii===(av?6:7)){
    // The spiral's front edge partly occludes the fruit that has sunk into it.
    for(let x=125*S;x<=392*S;x++){
      const dx=x/S-262;
      const edge=250+.55*Math.abs(dx)+8*Math.abs(Math.sin(dx*.064))+4;
      for(let y=Math.ceil(edge*S);y<357*S;y++){
        const k=(y*width+x)*3;
        if(buf[k]===base[k]&&buf[k+1]===base[k+1])continue;
        const a=ramp(y/S-edge,0,2)*ramp(Math.abs(dx),118,70);
        const mul=.98-.16*exp(-.11*(y/S-edge));
        for(let c=0;c<3;c++)buf[k+c]=buf[k+c]*(1-a)+base[k+c]*mul*a;
      }
    }
   }
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const p=y*W+x,k=p*3,m=glass[p],q=(y*2*width+x*2)*3;
   for(let c=0;c<3;c++){
    const a=q+c;
    working[k+c]=Math.round(plate[k+c]*(1-m)+m*(buf[a]+buf[a+3]+buf[a+width*3]+buf[a+width*3+3])*.25);
   }
 }
 return working;
}
function render(frame,step){
 const anyMoving=objs.some(o=>o.phase===step&&frame/25<o.hit+.2&&frame/25>o.hit-o.fall);
 if(!anyMoving)return sample(frame,step);
 const v1=Buffer.from(sample(frame-.145,step)),v2=Buffer.from(sample(frame+.145,step)),v=sample(frame,step);
 for(let i=0;i<v.length;i++)v[i]=(v[i]*2+v1[i]+v2[i]+2)>>2;
 return v;
}
if(process.argv[3]==='study'){
  mkdirSync('study',{recursive:true});
  for(const [s,f] of [[6,45],[6,100],[7,100]]){
    const top=sample(f,s);
    const io=spawnSync(ff,['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',W+'x'+H,'-i','pipe:0','-frames:v','1','study/'+flavor+s+'-'+f+'.png'],{input:top});
    if(io.status)throw Error(io.stderr?.toString());
  }
}else{
 for(let s=6;s<=7;s++){
  const child=spawn(ff,['-nostdin','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size','1920x1080','-framerate','25','-i','pipe:0','-pix_fmt','yuv420p','-frames:v','106','-an','-c:v','libx264','-preset','fast','-crf','15','-g','50','-threads','4','-movflags','+faststart',path+s+'.mp4'],{stdio:['pipe','inherit','inherit']});
  const done=once(child,'exit');
  for(let frame=0;frame<106;frame++){
   const top=render(frame,s);
   for(let r=0;r<H;r++)top.copy(src,(r*1920+topX)*3,r*W*3,(r+1)*W*3);
   if(!child.stdin.write(Buffer.from(src)))await once(child.stdin,'drain');
  }
  child.stdin.end();const [code]=await done;
  if(code)throw Error(flavor+' '+s+' encoding failed');
  console.log(flavor,s,'encoded');
 }
}
