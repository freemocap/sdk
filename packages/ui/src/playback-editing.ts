import {createContext, useContext, useEffect, useRef, type ReactNode} from 'react';
import type {ImageControlContext} from './playback-presentation';

export interface MeshBuffers {vertices:Float32Array; triangles:Uint32Array}
export interface ScenePose {key:string; position:number[]; rotation:number[][]}
/** Endpoints already expressed in the displayed scene's world coordinates (mm). */
export interface SceneRay {start:number[];end:number[];color:string}
export interface PlaybackEditing {
    renderImageOverlay(context:ImageControlContext):ReactNode;
    renderCropOverlay?(context:ImageControlContext):ReactNode;
    /** Interactive actions in the lower-left corner of this camera's close-up. */
    renderCropControls?(context:ImageControlContext):ReactNode;
    renderCameraInset?(context:ImageControlContext):ReactNode;
    rays?:Readonly<Record<string,SceneRay>>;
    ray?:SceneRay|null;
    comparison?:{pose:ScenePose; measured:number[][]}|null;
    sceneControls?:ReactNode;
    /** Pairs of endpoints in scene millimeters, with gaps omitted. */
    poseDisplay?:{vertices:boolean; wireframe?:boolean; labeledTrail:Float32Array; machineTrail:Float32Array; machineSamples?:Float32Array};
    focusFrom?:number[];
    /** Hide recorded models by the source names declared in PlaybackRun.model_sources. */
    hiddenModelSources?:readonly string[];
    mesh:MeshBuffers|null;
    pose:ScenePose|null;
    space:'world'|'view';
    mode:'translate'|'rotate'|'both';
    onPoseChange(pose:ScenePose):void;
}
export const PlaybackEditingContext=createContext<PlaybackEditing|null>(null);

export function useEditingBridge(worker:Worker) {
    const editor=useContext(PlaybackEditingContext);
    useEffect(()=>{worker.postMessage({type:'comparisonPose',data:editor?.comparison??null});},[worker,editor?.comparison]);
    useEffect(()=>{worker.postMessage({type:'poseDisplay',data:editor?.poseDisplay??null});},[worker,editor?.poseDisplay]);
    const latest=useRef(editor);
    latest.current=editor;
    useEffect(()=>{
            worker.postMessage({type:'editableRays',data:editor?.rays??(editor?.ray?{primary:editor.ray}:{})});
    },[worker,editor?.rays,editor?.ray]);
    useEffect(()=>()=>worker.postMessage({type:'editableRays',data:{}}),[worker]);
    useEffect(()=>{
        worker.postMessage({type:'editableMesh',data:editor?.mesh??null});
        return ()=>worker.postMessage({type:'editableMesh',data:null});
    },[worker,editor?.mesh]);
    useEffect(()=>{
        worker.postMessage({type:'editablePose',data:editor?.pose?{...editor.pose,space:editor.space,mode:editor.mode}:null});
    },[worker,editor?.pose,editor?.space,editor?.mode]);
    useEffect(()=>{
        function receive(event:MessageEvent) {
            if(event.data?.type==='poseEdited' && latest.current?.pose?.key===event.data.data.key)
                latest.current?.onPoseChange(event.data.data);
        }
        worker.addEventListener('message',receive);
        return ()=>worker.removeEventListener('message',receive);
    },[worker]);
}
