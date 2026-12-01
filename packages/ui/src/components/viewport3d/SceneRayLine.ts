import {BufferAttribute, BufferGeometry, Group, Line, LineBasicMaterial} from 'three';
import type {SceneRay} from '../../playback-editing';

export class SceneRayLine extends Line<BufferGeometry, LineBasicMaterial> {
    constructor() {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(new Float32Array(6), 3));
        super(geometry, new LineBasicMaterial({toneMapped:false}));
        this.visible = false;
        this.frustumCulled = false;
    }

    setRay(ray: SceneRay | null) {
        if (!ray || ![ray.start,ray.end].every(point => point.length === 3 && point.every(Number.isFinite))) {
            this.visible = false;
            return;
        }
        const positions = this.geometry.getAttribute('position');
        if(ray.start.some((v,i)=>Math.fround(v)!==positions.array[i]) ||
           ray.end.some((v,i)=>Math.fround(v)!==positions.array[i+3])){
            positions.setXYZ(0, ray.start[0], ray.start[1], ray.start[2]);
            positions.setXYZ(1, ray.end[0], ray.end[1], ray.end[2]);
            positions.needsUpdate = true;
        }
        this.material.color.set(ray.color);
        this.visible = true;
    }

    dispose() {
        this.geometry.dispose();
        this.material.dispose();
    }
}

export class SceneRayGroup extends Group {
    private lines = new Map<string,SceneRayLine>();
    setRays(rays:Readonly<Record<string,SceneRay>>) {
        for(const [key,line] of this.lines) {
            if(Object.hasOwn(rays,key)) continue;
            this.remove(line);
            line.dispose();
            this.lines.delete(key);
        }
        for(const [key,ray] of Object.entries(rays)) {
            let line=this.lines.get(key);
            if(!line) {
                line=new SceneRayLine();
                line.name=key;
                this.lines.set(key,line);
                this.add(line);
            }
            line.setRay(ray);
        }
    }
}
