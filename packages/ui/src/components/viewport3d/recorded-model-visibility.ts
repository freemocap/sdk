/** A model shared by several sources stays visible while any of its sources is shown. */
export function hiddenRecordedModels(sources:Readonly<Record<string,string>>,hiddenSources:readonly string[]):Set<string> {
    const hidden=new Set<string>();
    const visible=new Set<string>();
    for(const [source,id] of Object.entries(sources)) {
        (hiddenSources.includes(source)?hidden:visible).add(id);
    }
    for(const id of visible) hidden.delete(id);
    return hidden;
}
