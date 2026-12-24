import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.js';
import {scanResult,chatResult,validMode,validImage} from '../shared/ai.js';
const req=(path,body)=>new Request('https://app.invalid'+path,body===undefined?undefined:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
test('scan and chat do not return default diagnosis when unconfigured',async()=>{
 assert.equal((await worker.fetch(req('/api/scan',{category:'auto'}),{})).status,503);
 assert.equal((await worker.fetch(req('/api/chat',{message:'test'}),{})).status,503);
});
test('admin requires secret and weather requires location',async()=>{
 assert.equal((await worker.fetch(req('/api/admin/status'),{})).status,401);
 assert.equal((await worker.fetch(req('/api/weather'),{})).status,400);
});
test('valid mode and image required',()=>{assert.equal(validMode('weed'),'auto');assert.equal(validImage('sample'),false);assert.equal(scanResult('bad json','plant','model',''),null)});
test('valid model data is returned with no invented confidence or treatment',()=>{
 const r=scanResult(JSON.stringify({crop:'wheat',diseaseName:'unknown',severity:'unknown',tips:[]}), 'auto','configured-test-model','');
 assert.equal(r.report.severity,'unknown');assert.equal(r.report.confidence,undefined);assert.equal(r.report.chemical,undefined);
 assert.equal(chatResult('hello','test').reply,'hello');
});
test('unknown paths fail explicitly',async()=>assert.equal((await worker.fetch(req('/api/community'),{})).status,404));
import {retrieveReferences} from '../shared/knowledge.js';
import {modelCandidates} from '../shared/ai.js';
test('source retrieval yields specific MANAGE link without inventing an answer',()=>{
 assert.equal(retrieveReferences('बीजामृत seed')[0].id,'manage-beejamrit');
 assert.equal(retrieveReferences('unrelated xyz').length,0);
});
test('model fallback uses only configured models, up to three',()=>{
 assert.deepEqual(modelCandidates('primary','primary,vision2,vision3,vision4'),['primary','vision2','vision3']);
});
