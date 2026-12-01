export interface FrameTarget {index:number; images:readonly {id:string;url:string}[]}
type Entry={key:string;images:Map<string,ImageBitmap>;bytes:number};
const release=(images:Map<string,ImageBitmap>)=>{for(const image of images.values())image.close();};
async function loadImage(url:string,signal:AbortSignal){
    const response=await fetch(url,{signal});
    if(!response.ok)throw new Error(`Frame image HTTP ${response.status}`);
    return createImageBitmap(await response.blob());
}

/** A single queue owns the decoded images, including cancellation during bitmap decode. */
export class PausedFrameCache {
    private entries=new Map<number,Entry>();
    private queue:{target:FrameTarget;key:string}[]=[];
    private plan='';
    private active:AbortController|null=null;
    private generation=0;
    constructor(private decode=loadImage,private maxBytes=96*1024*1024){}
    get(index:number){return this.entries.get(index)?.images;}
    update(targets:readonly FrameTarget[]){
        const next=targets.slice(0,6).map(target=>({target,key:JSON.stringify(target)}));
        const plan=JSON.stringify(next.map(item=>item.key));
        if(plan===this.plan)return;
        this.plan=plan;this.generation++;this.active?.abort();
        for(const [index,entry] of this.entries)if(!next.some(item=>item.key===entry.key)){
            release(entry.images);this.entries.delete(index);
        }
        this.queue=next.filter(item=>!this.entries.has(item.target.index));
        if(!this.active)void this.run();
    }
    private async run(){
        while(this.queue.length){
            const {target,key}=this.queue.shift()!;
            const generation=this.generation,abort=new AbortController();
            this.active=abort;
            const images=new Map<string,ImageBitmap>();
            let bytes=0;
            try{
                for(const {id,url} of target.images){
                    const image=await this.decode(url,abort.signal);
                    images.set(id,image);bytes+=image.width*image.height*4;
                    if(generation!==this.generation||bytes>this.maxBytes)break;
                }
                const retained=Array.from(this.entries.values()).reduce((n,e)=>n+e.bytes,0);
                if(generation===this.generation&&images.size===target.images.length&&bytes+retained<=this.maxBytes){
                    this.entries.set(target.index,{key,images,bytes});
                }else release(images);
            }catch{release(images);} // Cold video seek serves missing or failed groups.
            finally{this.active=null;}
        }
    }
    clear(){this.update([]);}
}
