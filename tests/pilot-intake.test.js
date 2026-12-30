import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInput} from '../intake-worker.mjs';

const payload={
 requestId:'f430cd66-8f75-4c4d-b02a-2c309ea5b682',website:'',
 name:'VIVCO Test',email:'test@example.com',brand:'Island Brew',pack:'500 bottles, 12 oz',
 destination:'St. Croix',selling:'yes',timing:'90',budget:'yes',formula:'complete',
 production:'searching',run_budget:'$8,000 USD',approval:'yes',
 blocker:'Need a qualified bottling partner with capacity this quarter.'
};

test('qualifies a commercially ready pilot request',()=>{
 const result=checkInput(payload);
 assert.ok(result);
 assert.equal(result.qualified,true);
});

test('requires every qualification field',()=>{
 for(const key of ['formula','production','run_budget','blocker'])assert.equal(checkInput({...payload,[key]:''}),null);
});

test('does not qualify requests without production readiness or funding',()=>{
 for(const change of [{formula:'finalizing'},{production:'not_yet'},{budget:'partial'},{approval:'other'}]){
  const result=checkInput({...payload,...change});
  assert.ok(result);
  assert.equal(result.qualified,false);
 }
});
