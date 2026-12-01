import {useEffect, useRef} from 'react';
import {useThree, useFrame} from '@react-three/fiber';
import {BufferAttribute, BufferGeometry, Color, DoubleSide, Matrix4, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, EdgesGeometry, LineSegments, LineBasicMaterial, Points, PointsMaterial, Object3D,
    OrthographicCamera, Quaternion, Scene, Vector3, Vector4, type Camera} from 'three';
import {TransformControls} from 'three/examples/jsm/controls/TransformControls.js';
import type {MeshBuffers, PlaybackEditing, ScenePose, SceneRay} from '../../playback-editing';
import {SceneRayGroup} from './SceneRayLine';

type Pose=ScenePose & Pick<PlaybackEditing,'mode'|'space'>;
type Size={width:number;height:number};
type Handler=(type:string,init:Record<string,unknown>,size:Size)=>boolean;
export const editableScene={
    display:null as PlaybackEditing['poseDisplay']|null,
    setDisplay(value:PlaybackEditing['poseDisplay']|null){this.display=value;this.update?.();},
    comparison:null as PlaybackEditing['comparison'],
    setComparison(value:PlaybackEditing['comparison']){this.comparison=value;this.update?.();},
    rays:{} as Readonly<Record<string,SceneRay>>, updateRays:null as (()=>void)|null,
    setRays(rays:Readonly<Record<string,SceneRay>>){this.rays=rays;this.updateRays?.();},
    mesh:null as MeshBuffers|null, pose:null as Pose|null, update:null as (()=>void)|null, pointer:null as Handler|null,
    setMesh(mesh:MeshBuffers|null){this.mesh=mesh;this.update?.();},
    setPose(pose:Pose|null){this.pose=pose;this.update?.();}
};

/** Both controls act on the same pivot. Once picked, one control owns the entire drag. */
export function createManipulator(scene:Scene,camera:Camera,domElement:HTMLElement,onChange:()=>void){
    const pivot=new Object3D();
    scene.add(pivot);
    const controls=(['translate','rotate'] as const).map(mode=>{
        const control=new TransformControls(camera);
        control.domElement=domElement;
        control.setMode(mode);
        control.setSpace('local');
        control.setSize(mode==='translate'?.75:1.05);
        control.addEventListener('objectChange',onChange);
        scene.add(control.getHelper());
        return control;
    });
    return {
        controls,pivot,
        update(mode:Pose['mode']|null){
            for(const control of controls){
                if(mode==='both'||mode===control.mode){if(!control.object)control.attach(pivot);}
                else control.detach();
            }
        },
        dispose(){
            for(const control of controls){
                control.removeEventListener('objectChange',onChange);control.detach();
                scene.remove(control.getHelper());control.dispose();
            }
            scene.remove(pivot);
        }
    };
}

function insetBounds(size:Size){
    const side=Math.min(184,Math.floor(size.width*.38),Math.floor(size.height*.40));
    return {left:size.width-side-8,top:8,side};
}

export function EditableScene(){
    const {scene,camera,invalidate,gl}=useThree();
    const tick=useRef<()=>void>(()=>{});
    const drawInset=useRef<(size:Size)=>void>(()=>{});
    useFrame(()=>tick.current());
    // BloomLayer draws the main scene at priority 1. Draw the inset into its own scissor afterwards.
    useFrame(state=>drawInset.current(state.size),2);
    useEffect(()=>{
        const rays=new SceneRayGroup();
        scene.add(rays);
        editableScene.updateRays=()=>{rays.setRays(editableScene.rays);invalidate();};
        editableScene.updateRays();
        return ()=>{editableScene.updateRays=null;scene.remove(rays);rays.setRays({});};
    },[scene,invalidate]);
    useEffect(()=>{
        const material=new MeshLambertMaterial({color:0x77efff,emissive:0x44bac5,toneMapped:false,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
        const mesh=new Mesh(new BufferGeometry(),material);
        const insetScene=new Scene();
        insetScene.background=new Color(0x162027);
        const insetCamera=new OrthographicCamera(-1,1,1,-1,.01,1000);
        const insetMesh=new Mesh(mesh.geometry,material);
        insetScene.add(insetMesh,new HemisphereLight(0xffffff,0x738e9b,1.4));
        const machineMaterial=new MeshLambertMaterial({color:0xff80d6,emissive:0xd050a3,toneMapped:false,transparent:true,opacity:.47,side:DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
        const comparison=new Mesh(mesh.geometry,machineMaterial);
        const insetComparison=new Mesh(mesh.geometry,machineMaterial);
        insetScene.add(insetComparison);
        const models=[mesh,insetMesh,comparison,insetComparison];
        const pointMaterials=[0xb7faff,0xffabe6].map(color=>new PointsMaterial({color,size:2,sizeAttenuation:false,toneMapped:false}));
        const vertexGeometry=new BufferGeometry();
        const vertices=models.map((parent,i)=>{
            const points=new Points(vertexGeometry,pointMaterials[i<2?0:1]);
            points.renderOrder=4;
            parent.add(points);
            return points;
        });
        const trails=[0x63eafa,0xff79d2].map(color=>{
            const line=new LineSegments(new BufferGeometry(),new LineBasicMaterial({color,toneMapped:false}));
            line.frustumCulled=false;
            scene.add(line);
            return line;
        });
        const samples=new Points(new BufferGeometry(),new PointsMaterial({color:0xff79d2,size:3,sizeAttenuation:false,toneMapped:false}));
        scene.add(samples);
        let lastDisplay:typeof editableScene.display;
        const edgeMaterial=new LineBasicMaterial({color:0x408590,toneMapped:false});
        const comparisonEdges=new LineBasicMaterial({color:0xff7ed8,toneMapped:false});
        // Fine triangle lines describe curvature; stronger crease lines keep structural details legible.
        const wireMaterial=new MeshBasicMaterial({color:0x14333a,wireframe:true,transparent:true,opacity:.055,depthWrite:false,toneMapped:false});
        const surfaces=models.map(parent=>{
            const wire=new Mesh(parent.geometry,wireMaterial);
            wire.renderOrder=1;
            parent.add(wire);
            return wire;
        });
        let edges=new BufferGeometry();
        const wires=models.map(parent=>{
            const lines=new LineSegments(edges,parent===comparison||parent===insetComparison?comparisonEdges:edgeMaterial);
            lines.renderOrder=2;
            parent.add(lines);
            return lines;
        });
        const dots=new Points(new BufferGeometry(),new PointsMaterial({color:0xffcc52,size:3,sizeAttenuation:false}));
        let previous:PlaybackEditing['comparison'];
        scene.add(mesh,comparison,dots);
        const main=createManipulator(scene,camera,gl.domElement,changed);
        const inset=createManipulator(insetScene,insetCamera,gl.domElement,changed);
        const offset=new Quaternion(),cameraRotation=new Quaternion(),forward=new Vector3();
        const oldViewport=new Vector4(),oldScissor=new Vector4();
        let sizeMm=1,buffers:MeshBuffers|null=null,key:string|undefined;
        let active:{rig:typeof main;control:TransformControls}|null=null;
        function updateViews(){
            if(!mesh.visible&&!comparison.visible)return;
            camera.getWorldQuaternion(cameraRotation);
            for(const rig of [main,inset]){
                if(active?.rig===rig)continue;
                rig.pivot.position.copy(mesh.position);
                if(editableScene.pose?.space==='view')rig.pivot.quaternion.copy(cameraRotation);
                else rig.pivot.quaternion.identity();
            }
            insetMesh.visible=mesh.visible;
            insetComparison.visible=comparison.visible;
            insetComparison.position.copy(comparison.position);
            insetComparison.quaternion.copy(comparison.quaternion);
            insetMesh.position.copy(mesh.position);
            insetMesh.quaternion.copy(mesh.quaternion);
            if(active?.rig!==inset){
                insetCamera.quaternion.copy(cameraRotation);
                forward.set(0,0,1).applyQuaternion(cameraRotation);
                insetCamera.position.copy(mesh.visible?mesh.position:comparison.position).addScaledVector(forward,sizeMm*5);
                insetCamera.updateMatrixWorld();
            }
        }
        function sync(){
            const {pose,mesh:data}=editableScene;
            mesh.visible=Boolean(pose&&data);
            if(buffers!==data){
                buffers=data;
                mesh.geometry.dispose();
                insetMesh.geometry=mesh.geometry=new BufferGeometry();
                if(data){
                    mesh.geometry.setAttribute('position',new BufferAttribute(data.vertices,3));
                    vertexGeometry.setAttribute('position',mesh.geometry.getAttribute('position'));
                    vertexGeometry.boundingSphere=null;
                    mesh.geometry.setIndex(new BufferAttribute(data.triangles,1));
                    mesh.geometry.computeVertexNormals();
                    mesh.geometry.computeBoundingSphere();
                    const sphere=mesh.geometry.boundingSphere!;
                    sizeMm=Math.max(1,sphere.radius+sphere.center.length())*1.55;
                    Object.assign(insetCamera,{left:-sizeMm,right:sizeMm,top:sizeMm,bottom:-sizeMm,far:sizeMm*12});
                    insetCamera.updateProjectionMatrix();
                }
                edges.dispose();
                edges=data?new EdgesGeometry(mesh.geometry,12):new BufferGeometry();
                for(const line of wires)line.geometry=edges;
                for(const wire of surfaces)wire.geometry=mesh.geometry;
            }
            insetComparison.geometry=comparison.geometry=mesh.geometry;
            const display=editableScene.display;
            for(const wire of surfaces)wire.visible=!!display?.wireframe;
            machineMaterial.opacity=mesh.visible ? .47 : 1;
            machineMaterial.depthWrite=!mesh.visible;
            comparisonEdges.color.setHex(mesh.visible ? 0xff7ed8 : 0x8c386d);
            for(const points of vertices)points.visible=!!display?.vertices;
            if(display!==lastDisplay){
                [display?.labeledTrail,display?.machineTrail].forEach((segments,i)=>{
                    const line=trails[i];
                    line.geometry.dispose();
                    line.geometry=new BufferGeometry();
                    line.visible=!!segments?.length;
                    if(segments?.length)line.geometry.setAttribute('position',new BufferAttribute(segments,3));
                });
                samples.geometry.dispose();
                samples.geometry=new BufferGeometry();
                samples.visible=!!display?.machineSamples?.length;
                if(display?.machineSamples?.length)samples.geometry.setAttribute('position',new BufferAttribute(display.machineSamples,3));
                lastDisplay=display;
            }
            const other=editableScene.comparison;
            comparison.visible=dots.visible=Boolean(other&&data);
            if(other&&previous!==other){
                const {rotation:r,position}=other.pose;
                comparison.position.fromArray(position);
                comparison.quaternion.setFromRotationMatrix(new Matrix4().set(...r[0] as [number,number,number],0,...r[1] as [number,number,number],0,...r[2] as [number,number,number],0,0,0,0,1));
                dots.geometry.dispose();
                dots.geometry=new BufferGeometry();
                dots.geometry.setAttribute('position',new BufferAttribute(new Float32Array(other.measured.flat()),3));
            }
            previous=other;
            if(key!==pose?.key||!mesh.visible){
                for(const control of [...main.controls,...inset.controls])control.dragging=false;
                active=null;key=pose?.key;
            }
            if(pose&&mesh.visible&&!active){
                const r=pose.rotation;
                mesh.position.fromArray(pose.position);
                mesh.quaternion.setFromRotationMatrix(new Matrix4().set(r[0][0],r[0][1],r[0][2],0,r[1][0],r[1][1],r[1][2],0,r[2][0],r[2][1],r[2][2],0,0,0,0,1));
            }
            for(const rig of [main,inset])rig.update(mesh.visible&&pose?pose.mode:null);
            updateViews();invalidate();
        }
        function changed(){
            if(!key||!active)return;
            mesh.position.copy(active.rig.pivot.position);
            mesh.quaternion.copy(active.rig.pivot.quaternion).multiply(offset);
            const m=new Matrix4().makeRotationFromQuaternion(mesh.quaternion).elements;
            self.postMessage({type:'poseEdited',data:{key,position:mesh.position.toArray(),rotation:[[m[0],m[4],m[8]],[m[1],m[5],m[9]],[m[2],m[6],m[10]]]}});
            updateViews();invalidate();
        }
        editableScene.pointer=(type,event,size)=>{
            if(!mesh.visible)return false;
            const x=Number(event.clientX),y=Number(event.clientY),box=insetBounds(size);
            const inside=x>=box.left&&x<box.left+box.side&&y>=box.top&&y<box.top+box.side;
            const rig=active?.rig??(inside?inset:main);
            const pointer={x:rig===inset?2*(x-box.left)/box.side-1:2*x/size.width-1,
                y:rig===inset?1-2*(y-box.top)/box.side:1-2*y/size.height,
                button:type==='pointermove'?-1:Number(event.button)} as PointerEvent;
            if(active){
                if(type==='pointermove')active.control.pointerMove(pointer);
                if(type==='pointerup'||type==='pointercancel'){
                    active.control.pointerUp({...pointer,button:0} as PointerEvent);
                    active=null;updateViews();
                }
                invalidate();return true;
            }
            if(type==='pointerdown'||(type==='pointermove'&&!event.buttons)){
                let winner:TransformControls|undefined;
                for(const control of rig.controls){
                    if(!control.object)continue;
                    const prior=control.axis;
                    control.pointerHover(pointer);
                    if(control.axis&&!winner)winner=control;
                    else if(winner)control.axis=null;
                    if(prior!==control.axis)invalidate();
                }
                if(type==='pointerdown'&&event.button===0&&winner){
                    offset.copy(rig.pivot.quaternion).invert().multiply(mesh.quaternion);
                    winner.getHelper().updateMatrixWorld(true);
                    winner.pointerDown(pointer);
                    if(winner.dragging)active={rig,control:winner};
                    invalidate();return !!active;
                }
            }
            return inside;
        };
        drawInset.current=size=>{
            if(!mesh.visible&&!comparison.visible)return;
            const {left,top,side}=insetBounds(size);
            if(side<1)return;
            gl.getViewport(oldViewport);gl.getScissor(oldScissor);
            const oldTest=gl.getScissorTest();
            gl.setViewport(left,size.height-top-side,side,side);
            gl.setScissor(left,size.height-top-side,side,side);
            gl.setScissorTest(true);
            gl.clearDepth();
            gl.render(insetScene,insetCamera);
            gl.setScissorTest(oldTest);gl.setScissor(oldScissor);gl.setViewport(oldViewport);
        };
        tick.current=updateViews;editableScene.update=sync;sync();
        return ()=>{
            editableScene.update=null;editableScene.pointer=null;
            tick.current=()=>{};drawInset.current=()=>{};
            main.dispose();inset.dispose();scene.remove(mesh,comparison,dots);dots.geometry.dispose();dots.material.dispose();machineMaterial.dispose();
            for(const line of trails){scene.remove(line);line.material.dispose();line.geometry.dispose();}
            scene.remove(samples);samples.geometry.dispose();samples.material.dispose();
            vertexGeometry.dispose();pointMaterials.forEach(m=>m.dispose());
            edges.dispose();edgeMaterial.dispose();comparisonEdges.dispose();wireMaterial.dispose();
            mesh.geometry.dispose();material.dispose();
        };
    },[scene,camera,invalidate,gl]);
    return null;
}
