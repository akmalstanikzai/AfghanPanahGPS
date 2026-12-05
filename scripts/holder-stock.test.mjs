import test from 'node:test';
import assert from 'node:assert/strict';
import {holderStock} from '../src/lib/installationStock.js';
for(const owner of ['branch','technician'])test(`${owner} matches exact IMEI and SIM rather than contract count`,()=>{
 const assignee={ [`${owner}_id`]:'one' };
 const devices=[{...assignee,device_imei:'001',quantity:1},{...assignee,device_imei:'002',quantity:1}];
 const sims=[{...assignee,sim_number:'071',quantity:1},{...assignee,sim_number:'072',quantity:1}];
 const contracts=[{...assignee,id:'c1',contract_number:'AP1',contract_data:{imei:'001',sim_number:'099'}},{...assignee,id:'c2',contract_number:'AP2',contract_data:{imei:'099',sim_number:'071'}}];
 let stock=holderStock(devices,sims,contracts,owner,'one');
 assert.deepEqual(stock.device,{assigned:2,installed:1,available:1});assert.deepEqual(stock.sim,{assigned:2,installed:1,available:1});
 assert.equal(stock.rows.find(r=>r.sim_number==='072').installed,0);
 assert.deepEqual(stock.unmatched.map(r=>r.identifier),['099','099']);
 assert.equal(stock.rows.find(r=>r.device_imei==='001').contracts[0].contract_number,'AP1');
 const wrongOwner={...contracts[0],[`${owner}_id`]:'other'};
 stock=holderStock(devices,sims,[wrongOwner,{...contracts[1],finance_active:false},{...contracts[0],contract_operation:'update'}],owner,'one');
 assert.equal(stock.device.installed,0);assert.equal(stock.sim.installed,0);
 contracts[0].contract_data.sim_number='072';stock=holderStock(devices,sims,contracts,owner,'one');assert.equal(stock.sim.installed,2);
});
