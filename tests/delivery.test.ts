import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverReply, submitContactOnce } from '../src/lib/delivery.ts';
import { attachmentPath } from '../src/lib/attachmentPath.ts';

test('parallel reply requests send only once when the durable claim is atomic', async () => {
  let claimed = false; let sends = 0;
  const actions = {
    claim: async () => { if (claimed) return false; claimed = true; return true; },
    send: async () => { sends++; }, finish: async () => true,
  };
  const outcomes = await Promise.all([deliverReply(actions), deliverReply(actions)]);
  assert.equal(sends, 1); assert.deepEqual(outcomes.sort(), ['blocked','sent']);
});
test('provider timeout leaves uncertainty and never retries delivery', async () => {
  let sends = 0; const completions: boolean[] = [];
  assert.equal(await deliverReply({claim: async () => true, send: async () => { sends++; throw new Error('timeout'); }, finish: async value => { completions.push(value); return true; }}), 'uncertain');
  assert.equal(sends,1); assert.deepEqual(completions,[false]);
});
test('provider success plus failed database update never sends a second email', async () => {
  let sends=0; let claimed=false;
  const actions={claim:async()=>{if(claimed)return false;claimed=true;return true;},send:async()=>{sends++;},finish:async()=>{throw new Error('database offline');}};
  assert.equal(await deliverReply(actions),'uncertain');
  assert.equal(await deliverReply(actions),'blocked'); assert.equal(sends,1);
});
test('claim failure prevents any provider call',async()=>{
  let sends=0; await assert.rejects(deliverReply({claim:async()=>{throw new Error('offline');},send:async()=>{sends++;},finish:async()=>true})); assert.equal(sends,0);
});
test('duplicate contact does not re-notify',async()=>{
  let sends=0; assert.equal(await submitContactOnce({insert:async()=>({code:'23505'}),notify:async()=>{sends++;}}),'duplicate'); assert.equal(sends,0);
});
test('saved contact survives email failure',async()=>{
  assert.equal(await submitContactOnce({insert:async()=>null,notify:async()=>{throw new Error('offline');}}),'saved');
});
test('database failure never sends contact notification',async()=>{
  let sends=0; await assert.rejects(submitContactOnce({insert:async()=>({code:'42501',message:'denied'}),notify:async()=>{sends++;}})); assert.equal(sends,0);
});
test('legacy URLs convert to paths only for this project and bucket',()=>{
  const base='https://example.supabase.co';
  assert.equal(attachmentPath(base+'/storage/v1/object/public/cotizaciones/file%20name.pdf',base),'file name.pdf');
  assert.equal(attachmentPath('contact/a/file.pdf',base),'contact/a/file.pdf');
  for(const value of ['https://evil.example/file.pdf',base+'/storage/v1/object/public/other/file.pdf','../secret.pdf','/absolute.pdf','file.pdf?token=bad','file\\path.pdf']) assert.throws(()=>attachmentPath(value,base));
});
