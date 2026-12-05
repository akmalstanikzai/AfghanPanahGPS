import test from 'node:test'
import assert from 'node:assert/strict'
import {readRecoveryState,markRecoveryUrl} from './recoveryState.js'
test('dashboard recovery callback is recognized before fragment is cleared',()=>{const url=new URL('https://example.test/#access_token=test&refresh_token=test&type=recovery');const state=readRecoveryState(url);let result;markRecoveryUrl(url,{replaceState:(_,__,value)=>result=value});assert.equal(state.active,true);assert.equal(state.error,'');assert.equal(new URL(result,url).searchParams.get('auth'),'recovery');assert.equal(readRecoveryState(new URL('https://example.test/?auth=recovery')).active,true)})
test('expired callbacks display an error instead of ordinary login',()=>{const state=readRecoveryState(new URL('https://example.test/#error=access_denied&error_description=Link+expired'));assert.equal(state.active,true);assert.equal(state.error,'Link expired')})
test('ordinary sign-in and email confirmation do not trigger recovery',()=>{for(const href of ['https://example.test/','https://example.test/#type=signup','https://example.test/#type=email_change'])assert.equal(readRecoveryState(new URL(href)).active,false)})
