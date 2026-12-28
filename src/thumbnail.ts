// WebGL starts at the lower left. Canvas starts at the upper left.
// Measure opaque bodywork while copying rows so the contact shadow cannot
// shift the framing. The camera and vehicle axes stay identical for all cars.
export function uprightFrame(pixels:Uint8Array,width:number,height:number){
 const image=new Uint8ClampedArray(width*height*4)
 let left=width,right=-1,top=height,bottom=-1
 for(let y=0;y<height;y++){
  const offset=(height-1-y)*width*4
  image.set(pixels.subarray(offset,offset+width*4),y*width*4)
  for(let x=0;x<width;x++){
   if(pixels[offset+x*4+3]<230)continue
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.min(top,y);bottom=y
  }
 }
 if(right<left)throw Error('Empty vehicle preview')
 const scale=.9*Math.min(width/(right-left+1),height/(bottom-top+1))
 const x=(width-(left+right+1)*scale)/2
 const y=(height-(top+bottom+1)*scale)/2
 return {image,x,y,scale}
}
