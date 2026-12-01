import {useContext} from 'react';
import {PlaybackEditingContext} from '../../../playback-editing';
import AnchoredInfo from "@/components/ui-components/AnchoredInfo";
import IconButton from "@/components/ui-components/IconButton";

import { ViewportPanel } from "./ViewportPanel";
import "./viewport-overlay.css";
interface ViewportOverlayProps {
    onFitCamera: () => void;
    onFocusTarget?:()=>void;
    onResetCamera: () => void;
}
/** DOM chrome drawn over the 3D canvas: the viewport panel (top-left), camera actions
 *  (bottom-right) and the mouse-controls hint (bottom-left). */
export function ViewportOverlay({ onFitCamera, onResetCamera,onFocusTarget }: ViewportOverlayProps) {

    const editing=useContext(PlaybackEditingContext);
    return (
        <>
            <ViewportPanel />
            {editing?.sceneControls}
            <div className="vp-actions">{onFocusTarget&&<button type="button" onClick={onFocusTarget}>Focus target</button>}
                <IconButton
                    icon="frame-icon"
                    onClick={onFitCamera}
                    ariaLabel="Frame the subject"
                    tooltip={true}
                    tooltipText="Frame the subject (F)"
                    tooltipPosition="pos-top"
                />
                <IconButton
                    icon="rotate-icon"
                    onClick={onResetCamera}
                    ariaLabel="Reset camera"
                    tooltip={true}
                    tooltipText="Reset camera"
                    tooltipPosition="pos-top-right"
                />
            </div>
            <div className="vp-controls-hint" style={{pointerEvents:'auto'}}><AnchoredInfo title="3D navigation" text="Drag to orbit, right-drag to pan, scroll to zoom. Click a point or bone to inspect it."/></div>
        </>
    );
}
