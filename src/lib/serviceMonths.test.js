import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceMonths,serviceFeeLabel} from './serviceMonths.js'
test('fee heading derives six and twelve months for existing contracts',()=>{assert.equal(serviceMonths({starts_on:'2026-09-15',expires_on:'2027-03-15'}),6);assert.equal(serviceMonths({contract_term_months:12}),12)})
test('edited service months survive saved document data and override defaults',()=>{assert.equal(serviceMonths({contract_term_months:12,contract_data:{service_months:'6'}}),6);assert.equal(serviceMonths({contract_data:{service_months:3}}),3);assert.equal(serviceFeeLabel(6,'fa'),'فیس خدمات 6 ماهه');assert.equal(serviceMonths({}),12)})
