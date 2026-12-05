import test from 'node:test'
import assert from 'node:assert/strict'
import { verificationTimeline } from './verificationTimeline.js'
test('timeline uses the server date, clamps progress, and identifies complete month terms',()=>{
 const term={starts_on:'2026-01-01',expires_on:'2027-01-01',as_of:'2026-07-02'}
 assert.deepEqual(verificationTimeline(term),{percent:50,duration:12,unit:'months'})
 assert.equal(verificationTimeline({...term,as_of:'2025-12-01'}).percent,0)
 assert.equal(verificationTimeline({...term,as_of:'2027-02-01'}).percent,100)
 assert.deepEqual(verificationTimeline({starts_on:'2026-01-31',expires_on:'2026-02-28',as_of:'2026-01-31'}),{percent:0,duration:1,unit:'months'})
 assert.deepEqual(verificationTimeline({starts_on:'2026-01-01',expires_on:'2026-01-21',as_of:'2026-01-11'}),{percent:50,duration:20,unit:'days'})
 assert.deepEqual(verificationTimeline({starts_on:'bad',expires_on:'2026-01-21',as_of:'2026-01-11'}),{percent:0,duration:null,unit:'days'})
})
