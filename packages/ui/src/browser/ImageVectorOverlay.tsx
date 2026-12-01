import {useLayoutEffect,useRef} from 'react';
import {updateVectorOverlay,type ImageVectorOverlay as Overlay} from './image-vector-overlay';

export function ImageVectorOverlay({overlay,visible=true}:{overlay:Overlay;visible?:boolean}) {
    const ref=useRef<SVGSVGElement>(null);
    useLayoutEffect(()=>{if(ref.current)updateVectorOverlay(ref.current,visible?overlay:null);},[overlay,visible]);
    return <svg ref={ref} aria-hidden="true" className="sdk-image-vector-overlay" preserveAspectRatio="xMidYMid meet"
        style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}/>;
}
