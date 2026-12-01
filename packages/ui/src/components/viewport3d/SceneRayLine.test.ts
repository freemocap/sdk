import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SceneRayGroup,SceneRayLine} from './SceneRayLine';

test('left, right, left retains both source lines and changes only the new left endpoint',()=>{
    const group=new SceneRayGroup();
    const left={start:[10,0,0],end:[2,3,4],color:'#f00'},right={start:[20,0,0],end:[3,4,5],color:'#00f'};
    group.setRays({left});
    const first=group.children[0];
    group.setRays({left,right});
    const second=group.children[1] as SceneRayLine;
    const rightPositions=second.geometry.getAttribute('position') as import('three').BufferAttribute;
    const version=rightPositions.version;
    group.setRays({left:{...left,end:[11,12,13]},right:structuredClone(right)});
    assert.equal(group.children.length,2);assert.equal(group.children[0],first);assert.equal(group.children[1],second);
    assert.equal(rightPositions.version,version);assert.deepEqual(Array.from(rightPositions.array),[20,0,0,3,4,5]);
    assert.deepEqual(Array.from((first as SceneRayLine).geometry.getAttribute('position').array),[10,0,0,11,12,13]);
    group.setRays({right});assert.deepEqual(group.children.map(line=>line.name),['right']);
    group.setRays({});assert.equal(group.children.length,0);
});

test('last-click ray retains its GPU buffer, uses world mm directly, and clears invalid or absent rays',()=>{
    const line=new SceneRayLine();
    const positions=line.geometry.getAttribute('position');
    assert.equal(line.visible,false);
    line.setRay({start:[120,10,4],end:[-20,220,1003],color:'#ff00ff'});
    assert.equal(line.visible,true);
    assert.deepEqual(Array.from(positions.array),[120,10,4,-20,220,1003]);
    line.setRay({start:[0,0,0],end:[1,2,3],color:'#00ff00'});
    assert.equal(positions,line.geometry.getAttribute('position'));
    assert.equal(line.material.color.getHexString(),'00ff00');
    line.setRay(null);
    assert.equal(line.visible,false);
    line.setRay({start:[0,NaN,0],end:[1,2,3],color:'#00ff00'});
    assert.equal(line.visible,false);
    assert.ok(Array.from(positions.array).every(Number.isFinite));
    line.dispose();
});
