import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const ff=process.env.FFMPEG||'ffmpeg'
const clamp=(x,m=0,M=1)=>Math.min(M,Math.max(m,x))
function smooth(x,a,b){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function grade(r,g,b,style){
 const green=style==='avocado',floor=style.endsWith('base'),mango=style.startsWith('mango')
 const d=r-g,h=g-b,l=.265*r+.59*g+.145*b
 const chroma=d-.8*Math.max(h-1,0),key=smooth(chroma,1,23)*(1-smooth(h,0,30))
 const accent=smooth(d-.98*Math.max(h,0),35,72)*smooth(d,26,58)
 const sat=1-smooth(l,218,274)
 let c=[r,g,b]
 if(style==='cream'){
   const amount=Math.max(1-smooth(l,12,45),smooth(d-.24*Math.max(h,0),8,76))
   const light=clamp((.41*r+.5*g+.09*b)/255)
   const texture=mix([108,124,58],[238,239,167],Math.pow(light,.79))
   const green=mix(texture,[255,254,242],(g/255)**1.7)
   const neutral=[l+6,l+3,l-5]
   c=mix(c,neutral,smooth(d,4,18))
   return mix(c,green,amount)
 }
 if(floor){
   let tint=mango?[l+17,l+3,l-11]:[l+7,l+4,l-5]
   let tile=mango?[l+30,l-7,l-19]:[l-18,l-3,l-26]
   tint=mix(tint,tile,smooth(d,38,70))
   return mix(c,tint,key*smooth(l,10,78))
 }
 const p=green?[l-21*sat,l-5*sat,l-24*sat]:[l+20*sat,l-1*sat,l-23*sat]
 c=mix(c,p,key*(1-smooth(h,3,22)))
 let z=clamp((.43*r+.57*g)/255)
 const fruit=green ?
   mix([108,121,42],[230,233,171],Math.pow(z,.77)):
   mix([163,60,0],[255,184,6],Math.pow(z,.6))
 const body=green?[fruit[0],fruit[1],fruit[2]]:[Math.min(255,fruit[0]+10),fruit[1],fruit[2]]
 const light=green?[255,255,240]:[255,249,209]
 return mix(c,mix(body,light,(g/255)**1.75),accent)
}
for(const flavour of ['avocado','mango','avobase','mangobase','cream']){
 const size=65,out=['TITLE "'+flavour+'"','LUT_3D_SIZE '+size]
 for(let b=0;b<size;b++)for(let g=0;g<size;g++)for(let r=0;r<size;r++){
   out.push(grade(...[r,g,b].map(c=>255*c/(size-1)),flavour).map(c=>clamp(c/255).toFixed(5)).join(' '))
 }
 writeFileSync(flavour+'.cube',out.join('\n')+'\n')
}
const filters={
  "avocado": [
    "[0:v]split=2[u][b];[u]crop=1920:656:0:0,lut3d=file=avocado.cube[a];[b]crop=1920:424:0:656,lut3d=file=avobase.cube[base];[a][base]vstack=2,format=yuv420p",
    "[0:v]split=3[u][b][q];[u]lut3d=file=avocado.cube,split=2[top][c];[top]crop=1920:656:0:0[a];[c]crop=376:58:764:656[glaze];[b]crop=1920:424:0:656,lut3d=file=avobase.cube[surface];[surface][glaze]overlay=764:0[base];[a][base]vstack=2,format=yuv420p[main];[q]crop=378:206:762:514,lut3d=file=cream.cube,format=yuva420p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*min(min(1,min(X,W-X)/9),min(1,min(Y,H-Y)/28))'[body];[main][body]overlay=762:514,format=yuv420p"
  ],
  "mango": [
    "[0:v]split=2[u][b];[u]crop=1920:656:0:0,lut3d=file=mango.cube[a];[b]crop=1920:424:0:656,lut3d=file=mangobase.cube[base];[a][base]vstack=2,format=yuv420p",
    "[0:v]split=2[u][b];[u]lut3d=file=mango.cube,split=2[top][c];[top]crop=1920:656:0:0[a];[c]crop=376:58:764:656[glaze];[b]crop=1920:424:0:656,lut3d=file=mangobase.cube[surface];[surface][glaze]overlay=764:0[base];[a][base]vstack=2,format=yuv420p"
  ]
}
for(const flavor of ['avocado','mango']){
 for(let n=1;n<=5;n++){
  const fx=filters[flavor][n<3?0:1]
  execFileSync(ff,['-nostdin','-loglevel','error','-y','-i','../media/strawberry/'+n+'.mp4','-filter_complex',fx,
  '-an','-c:v','libx264','-preset','fast','-crf','16','-threads','6','-g','50','-movflags','+faststart','../media/'+flavor+'/'+n+'.mp4'])
 }
 execFileSync(process.execPath,['garnish.mjs',flavor],{stdio:'inherit'})
 execFileSync(ff,['-loglevel','error','-ss','4','-i','../media/'+flavor+'/7.mp4','-vf','crop=546:568:680:115,scale=270:280','-frames:v','1','-quality','90','-y','../media/'+flavor+'/taste.webp'])
}
