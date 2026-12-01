import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import type {TaskOperation} from '@freemocap/client';
import {OperationRow} from './OperationRow';

const operation:TaskOperation={operation_id:'analyze',label:'Analyze recording',stage:'load_model',status:'running',progress_fraction:null,completed:null,total:null,unit:null,detail:'Loading selected checkpoint',elapsed_seconds:12,seconds_per_motion_frame:null,dependencies:[],waiting_for:[],files_read:[],files_written:[],items:[]};
test('unknown phase stays indeterminate and exposes the actual worker detail',()=>{
 const html=renderToStaticMarkup(createElement(OperationRow,{operation,title:'Loading model'}));
 assert.match(html,/role="progressbar"/);assert.doesNotMatch(html,/aria-valuenow|<details/);
 assert.match(html,/Loading selected checkpoint/);assert.match(html,/sub-progress-indeterminate/);
});
test('counted phase displays measured units without inventing aggregate progress',()=>{
 const html=renderToStaticMarkup(createElement(OperationRow,{operation:{...operation,stage:'inference',completed:12,total:48,unit:'images',progress_fraction:.25,detail:'Camera left'}}));
 assert.match(html,/aria-valuenow="25"/);assert.match(html,/12 \/ 48 images/);assert.match(html,/Analyze recording/);
 const stopped=renderToStaticMarkup(createElement(OperationRow,{operation:{...operation,status:'cancelled'}}));
 assert.match(stopped,/Stopped/);assert.doesNotMatch(stopped,/sub-progress-indeterminate/);
});
