import type {ReactNode} from 'react';
import clsx from 'clsx';
import type {LayerSwatch} from './layer-catalog';

export interface ViewportLayerToggleProps {
    label:string; checked:boolean; onToggle:()=>void; description?:string; disabled?:boolean;
    nested?:boolean; swatch?:LayerSwatch|null; children?:ReactNode;
}
export function ViewportLayerToggle({label,checked,onToggle,description,disabled=false,nested=false,swatch=null,children}:ViewportLayerToggleProps) {
    const active = checked && !disabled;
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            title={description}
            className={clsx("vp-layer-row", nested && "is-nested", !active && "is-off")}
            onClick={onToggle}
        >
            <Swatch swatch={swatch} />
            <span className="vp-layer-label">{label}</span>
            {children}
            <span className={clsx("icon toggle-container", checked ? "on" : "off")} aria-hidden="true">
                <span className="icon toggle-circle" />
            </span>
        </button>
    );
}

function Swatch({ swatch }: { swatch: LayerSwatch | null }) {
    if (swatch === null) return <span className="vp-swatch is-empty" aria-hidden="true" />;
    const stops = swatch.colors.flatMap((color, i) => {
        const from = (i / swatch.colors.length) * 100;
        const to = ((i + 1) / swatch.colors.length) * 100;
        return [`${color} ${from}%`, `${color} ${to}%`];
    });
    return (
        <span
            className={clsx("vp-swatch", `is-${swatch.shape}`)}
            style={{ background: `linear-gradient(90deg, ${stops.join(", ")})` }}
            aria-hidden="true"
        />
    );
}
