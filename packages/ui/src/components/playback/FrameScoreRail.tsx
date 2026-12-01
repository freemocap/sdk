import {useLayoutEffect,useRef} from 'react';

export function frameScore(scores:readonly (number|null)[], total:number,index:number):number|null {
    const value=scores.length===total?scores[index]:null;
    return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1?value:null;
}

/** Use the lower score when several frames share one display pixel so isolated bad fits stay visible. */
export function FrameScoreRail({scores,total,palette='red-blue',edge='top'}:{
    scores:readonly (number|null)[];total:number;palette?:'orange-green'|'red-blue';edge?:'top'|'bottom'
}) {
    const ref=useRef<HTMLCanvasElement>(null);
    useLayoutEffect(()=>{
        const canvas=ref.current;
        if(!canvas)return;
        const draw=()=>{
            const width=Math.round(canvas.clientWidth*devicePixelRatio);
            if(width<1)return;
            canvas.width=width;
            canvas.height=1;
            const ctx=canvas.getContext('2d');
            if(!ctx)return;
            const pixels=ctx.createImageData(width,1);
            const scale=(total-1)/Math.max(1,width-1);
            const [low,high]=palette==='orange-green'?[[242,146,65],[58,196,116]]:[[235,76,75],[59,144,247]];
            for(let x=0;x<width;x++){
                const start=Math.max(0,Math.ceil((x-.5)*scale));
                const end=Math.min(total-1,Math.max(start,Math.ceil((x+.5)*scale)-1));
                let value:number|null=null;
                if(scale<=1)value=frameScore(scores,total,Math.round(x*scale));
                else for(let i=start;i<=end;i++){
                    const score=frameScore(scores,total,i);
                    if(score!==null)value=value===null?score:Math.min(value,score);
                }
                const offset=x*4;
                for(let channel=0;channel<3;channel++){
                    pixels.data[offset+channel]=value===null?[70,76,84][channel]:low[channel]+(high[channel]-low[channel])*value;
                }
                pixels.data[offset+3]=255;
            }
            ctx.putImageData(pixels,0,0);
        };
        draw();
        const resize=new ResizeObserver(draw);resize.observe(canvas);
        return ()=>resize.disconnect();
    },[scores,total,palette]);
    return <canvas className="playback-frame-score-rail" data-edge={edge} ref={ref} aria-hidden="true"/>;
}
