import type {TargetCropBounds} from '../playback-presentation';

/** Use the mounted SVG's source-pixel viewBox and current pan, zoom and letterboxing.
 * Client coordinates are PointerEvent.clientX/clientY in CSS pixels. */
export function clientToImagePixel(svg: SVGSVGElement, clientX: number, clientY: number): DOMPoint | null {
    const matrix = svg.getScreenCTM();
    if (!svg.isConnected || !matrix) return null;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    const bounds = svg.viewBox.baseVal;
    if (!(point.x >= bounds.x && point.x < bounds.x + bounds.width &&
          point.y >= bounds.y && point.y < bounds.y + bounds.height)) return null;
    return point;
}

/** Screen position of a point in the same source-image pixel coordinates. */
export function imagePixelToClient(svg: SVGSVGElement, x: number, y: number): DOMPoint | null {
    const matrix = svg.getScreenCTM();
    if (!svg.isConnected || !matrix) return null;
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    return Number.isFinite(point.x) && Number.isFinite(point.y) ? point : null;
}

/** Prepared source-image pixel coordinates. Domain names and projection remain caller-owned. */
export interface ImageVectorLayer {
    id:string; positions:ArrayLike<number>; valid?:ArrayLike<number>; edges?:ArrayLike<number>;
    color:string; pointRadius?:number; lineWidth?:number;
}
export interface ImageVectorOverlay {
    imageWidth:number; imageHeight:number; layers:readonly ImageVectorLayer[]; crop?:TargetCropBounds;
}
export function vectorViewBox(frame:ImageVectorOverlay):string|null {
    const b=frame.crop??{x:0,y:0,width:frame.imageWidth,height:frame.imageHeight};
    return [frame.imageWidth,frame.imageHeight,b.x,b.y,b.width,b.height].every(Number.isFinite)&&
        frame.imageWidth>0&&frame.imageHeight>0&&b.width>0&&b.height>0?`${b.x} ${b.y} ${b.width} ${b.height}`:null;
}
/** Two paths per layer keep SVG DOM bounded independently of point count. */
export function vectorPaths(layer:ImageVectorLayer):{points:string;edges:string} {
    const p=layer.positions,n=Math.floor(p.length/2),r=layer.pointRadius??3;
    const valid=(i:number)=>Number.isInteger(i)&&i>=0&&i<n&&(!layer.valid||!!layer.valid[i])&&Number.isFinite(p[2*i])&&Number.isFinite(p[2*i+1]);
    let points='',edges='';
    if(Number.isFinite(r)&&r>0)for(let i=0;i<n;i++)if(valid(i)){
        const x=p[2*i],y=p[2*i+1];points+=`M${x-r},${y}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0`;
    }
    for(let e=0;e+1<(layer.edges?.length??0);e+=2){const a=layer.edges![e],b=layer.edges![e+1];
        if(valid(a)&&valid(b))edges+=`M${p[2*a]},${p[2*a+1]}L${p[2*b]},${p[2*b+1]}`;
    }
    return {points,edges};
}

/** Same renderer for committed video and React image surfaces; reuses existing path elements. */
export function updateVectorOverlay(svg:SVGSVGElement,frame:ImageVectorOverlay|null):void {
    const box=frame&&vectorViewBox(frame);
    if(!frame||!box){svg.replaceChildren();svg.style.visibility='hidden';return;}
    svg.style.visibility='visible';svg.setAttribute('viewBox',box);
    const ns='http://www.w3.org/2000/svg';
    // The outer SVG can include letterbox space. Clip at the actual image bounds.
    let viewport=svg.firstElementChild as SVGSVGElement|null;
    if(!viewport){viewport=document.createElementNS(ns,'svg');svg.appendChild(viewport);}
    const bounds=frame.crop??{x:0,y:0,width:frame.imageWidth,height:frame.imageHeight};
    viewport.setAttribute('viewBox',box);
    viewport.setAttribute('x',String(bounds.x));viewport.setAttribute('y',String(bounds.y));
    viewport.setAttribute('width',String(bounds.width));viewport.setAttribute('height',String(bounds.height));
    viewport.setAttribute('overflow','hidden');
    while(viewport.children.length>frame.layers.length*2)viewport.lastElementChild!.remove();
    frame.layers.forEach((layer,index)=>{
        const paths=vectorPaths(layer);
        for(let part=0;part<2;part++){
            let path=viewport.children[index*2+part] as SVGPathElement|undefined;
            if(!path){path=document.createElementNS(ns,'path');viewport.appendChild(path);}
            path.setAttribute('d',part?paths.points:paths.edges);path.setAttribute('data-layer',layer.id);
            path.setAttribute('fill',part?layer.color:'none');path.setAttribute('stroke',layer.color);
            path.setAttribute('stroke-width',String(layer.lineWidth??1.5));
            path.setAttribute('vector-effect','non-scaling-stroke');
        }
    });
}
