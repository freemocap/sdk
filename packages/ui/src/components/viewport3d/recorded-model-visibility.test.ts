import assert from 'node:assert/strict';
import {test} from 'node:test';
import {hiddenRecordedModels} from './recorded-model-visibility';

test('source visibility uses declared model IDs and retains shared models with a visible source',()=>{
    const sources={left:'shared',right:'shared',accepted:'first',rejected:'second'};
    assert.deepEqual([...hiddenRecordedModels(sources,['left','rejected','unknown'])],['second']);
    assert.deepEqual([...hiddenRecordedModels(sources,['left','right'])],['shared']);
    assert.deepEqual([...hiddenRecordedModels(sources,[])],[]);
});
