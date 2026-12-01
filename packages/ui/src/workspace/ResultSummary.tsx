import {useId, type ReactNode} from 'react';
import AnchoredInfo from '../components/ui-components/AnchoredInfo';

export interface StatisticsColumn {id:string; label:string}
export interface StatisticsRow {id:string; label:string; unit?:string; precision?:number; values:Record<string,number|null|undefined>}
export interface SummaryFact {label:string; value:ReactNode; unit?:string}
export function formatStatistic(value:number|null|undefined, precision=3):string {
    return value==null||!Number.isFinite(value)?'—':value.toLocaleString('en-US',{minimumFractionDigits:precision,maximumFractionDigits:precision});
}
/** Presentation only: applications own measurement meaning and action behavior. */
export function StatisticsTable({caption,columns,rows}:{caption:string;columns:StatisticsColumn[];rows:StatisticsRow[]}) {
    return <div className="sdk-statistics-scroll" role="region" aria-label={caption} tabIndex={0}><table className="sdk-statistics-table">
        <caption>{caption}</caption><thead><tr><th scope="col">Metric</th><th scope="col">Unit</th>{columns.map(c=><th scope="col" key={c.id}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.id}><th scope="row">{row.label}</th><td className="sdk-statistics-unit">{row.unit??'—'}</td>{columns.map(c=>{const value=row.values[c.id];const missing=value==null||!Number.isFinite(value);return <td key={c.id} className={missing?'sdk-statistics-missing':undefined} aria-label={missing?'Not recorded':undefined}>{formatStatistic(value,row.precision??3)}</td>;})}</tr>)}</tbody>
    </table></div>;
}
export interface ResultSummaryProps {title:string;status?:string;facts?:SummaryFact[];actions?:ReactNode;children:ReactNode;details?:ReactNode;className?:string}
export function ResultSummary({title,status,facts=[],actions,children,details,className=''}:ResultSummaryProps) {
    const id=useId();
    return <section className={`sdk-result-summary ${className}`} aria-labelledby={id}>
        <header><div className="sdk-result-title"><h3 id={id}>{title}</h3>{status&&<span className="sdk-result-status">{status}</span>}{details&&<AnchoredInfo title={`${title} measurement details`} text={details}/>}</div>{actions&&<div className="sdk-result-actions">{actions}</div>}</header>
        {!!facts.length&&<dl className="sdk-result-facts">{facts.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.value??<span aria-label="Not recorded">{'\u2014'}</span>}{f.unit&&<small>{f.unit}</small>}</dd></div>)}</dl>}
        {children}
    </section>;
}
