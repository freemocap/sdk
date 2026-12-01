import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {formatStatistic,StatisticsTable,ResultSummary} from './ResultSummary';
test('statistics preserve zero and distinguish unavailable measurements',()=>{
 assert.equal(formatStatistic(0,3),'0.000');assert.equal(formatStatistic(2288,0),'2,288');assert.equal(formatStatistic(6.8051,3),'6.805');
 for(const value of [null,undefined,NaN,Infinity])assert.equal(formatStatistic(value),'—');
});
test('shared summary exposes named table, column headers, units and action slot',()=>{
 const html=renderToStaticMarkup(createElement(ResultSummary,{title:'Recording complete',actions:createElement('button',null,'Open playback'),children:createElement(StatisticsTable,{caption:'Timing statistics',columns:[{id:'mean',label:'Mean'},{id:'std',label:'Std'}],rows:[{id:'fps',label:'Frame rate',unit:'Hz',values:{mean:30,std:null}}]})}));
 assert.match(html,/<caption>Timing statistics<\/caption>/);assert.match(html,/scope="col">Mean/);assert.match(html,/scope="row">Frame rate/);assert.match(html,/30.000/);assert.match(html,/Not recorded/);assert.match(html,/Open playback/);
});
test('measurement explanations stay behind the existing named info control',()=>{
 const html=renderToStaticMarkup(createElement(ResultSummary,{title:'Run results',details:'Private measurement explanation',facts:[{label:'Count',value:0},{label:'Missing',value:null}],children:null}));
 assert.match(html,/Run results measurement details/);assert.doesNotMatch(html,/Private measurement explanation|<details/);
 assert.match(html,/>0<\/dd>/);assert.match(html,/Not recorded/);assert.doesNotMatch(html,/\uFFFD/);
});
