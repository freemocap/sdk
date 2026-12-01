import type {Ref,ReactNode} from 'react';
import type {RecordingSelection} from './playback-resources';

/** Identity of an actually committed synchronized image group, not a seek request. */
export interface PresentedFrame {
    readonly recording: RecordingSelection;
    readonly mediaSource: string;
    readonly localFrameIndex: number;
    readonly sourceFrameNumber: number;
    readonly timestampSeconds: number;
    readonly presentationEpoch: string;
}
export interface PlaybackWorkspaceHandle {
    pause(): void;
    getPresentedFrame(): PresentedFrame | null;
    seekFrame(localFrameIndex:number): Promise<PresentedFrame | null>;
}
export interface FrameScoreBand {
    edge:'top'|'bottom';
    label:string;
    description:string;
    palette:'orange-green'|'red-blue';
    /** Keyed by the source frame number in the recording timeline. */
    scores:ReadonlyMap<number,number|null>;
}
export interface PlaybackPresentationProps {
    frameScoreBands?:readonly FrameScoreBand[];
    framePrefetch?:PlaybackFramePrefetch;
    /** Scores in the selected recording's local slider order. Null means unscored. */
    frameScores?:readonly (number|null)[];
    navigationGroups?:readonly PlaybackNavigationGroup[];
    renderImageControls?: (context:ImageControlContext)=>ReactNode;
    activeVideoId?:string;
    getTargetCrop?: TargetCropProvider;
    controlsRef?: Ref<PlaybackWorkspaceHandle>;
    onPresentedFrame?: (frame:PresentedFrame|null)=>void;
}

/** Source-image pixel bounds. The application owns projection, identity, and padding. */
export interface TargetCropBounds {readonly x:number; readonly y:number; readonly width:number; readonly height:number}
export interface TargetCropRequest extends PresentedFrame {
    readonly videoId:string;
    readonly filename:string;
    readonly imageWidth:number;
    readonly imageHeight:number;
}
/** Synchronous lookup of preloaded bounds for this exact camera/frame; null means unavailable. */
export type TargetCropProvider = (request:TargetCropRequest)=>TargetCropBounds|null;

export interface PresentedImage extends PresentedFrame {readonly videoId:string;readonly filename:string}
/** Prioritized local ordinals, resolved to exact per-camera original images. */
export interface PlaybackFramePrefetch {
    revision:string;
    localFrameIndices:readonly number[];
    getImageUrl:(frame:Omit<PresentedImage,'presentationEpoch'>)=>string|null;
}
export interface ImageControlContext {
    readonly videoId:string;
    readonly filename:string;
    pause():void;
    /** Read on click: null while seeking or before a committed image exists. */
    getPresentedFrame():PresentedImage|null;
}

/** Application-supplied navigation targets; the SDK does not infer labeled/included membership. */
export interface PlaybackNavigationGroup {
    id:string;label:string;previous?:()=>void;next?:()=>void;pending?:boolean;count?:number;
    /** Singular accessible target name, e.g. training frame, supplied by the application. */
    itemLabel?:string;detail?:string;
}
