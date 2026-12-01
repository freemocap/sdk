import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PausedFrameCache} from './paused-frame-cache';

const target=(index:number)=>({index,images:['left','right'].map(id=>({id,url:id+index}))});
const drain=()=>new Promise<void>(resolve=>setImmediate(resolve));
test('prefetch admits complete camera groups only and releases partial, superseded and oversized images',async()=>{
    const closed:string[]=[];
    let release=()=>{};
    const cache=new PausedFrameCache(async url=>{
        if(url==='right1')await new Promise<void>(resolve=>{release=resolve;});
        if(url==='right4')throw Error('missing');
        return {width:4,height:4,close:()=>closed.push(url)} as ImageBitmap;
    },128);
    cache.update([target(1)]);await drain();
    assert.equal(cache.get(1),undefined);
    cache.update([target(2),target(3)]);release();await drain();
    assert.equal(cache.get(1),undefined);assert.equal(cache.get(2)?.size,2);assert.equal(cache.get(3),undefined);
    cache.update([target(4)]);await drain();
    assert.equal(cache.get(4),undefined);cache.clear();
    assert.deepEqual(closed.sort(),['left1','left2','left3','left4','right1','right2','right3'].sort());
});
