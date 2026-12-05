import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {ministryVehicle,ministryProvince} from '../src/lib/ministry.js';
test('Ministry uses broad vehicle labels and only plate province',()=>{
assert.equal(ministryVehicle('هینو لاری'),'ل');assert.equal(ministryVehicle('بنز اکتروز'),'ل');assert.equal(ministryVehicle('بس مرسدس'),'ب');assert.equal(ministryVehicle('404'),'ب');assert.equal(ministryVehicle('580'),'ب');assert.equal(ministryVehicle('کاستر تویوتا'),'ب');assert.equal(ministryProvince('ل هرات'),'هرات');assert.equal(ministryProvince('ل. کابل 123'),'کابل');assert.equal(ministryProvince('ولایت فراه'),'فراه');
});
test('contract filenames include the plate and remove unsafe filename characters',()=>{
const source=readFileSync('src/lib/contractPdf.js','utf8').split('\n')[0].replace('export const ','const ');const filename=new Function(source+';return contractPdfFilename')();assert.equal(filename({contract_number:'AP0001080',contract_data:{plate_number:'98657'}},'فراه'),'AP0001080 - 98657 - فراه.pdf');assert.equal(filename({contract_number:'AP1',contract_data:{plate_number:'2/123'}}),'AP1 - 2-123.pdf');assert.equal(filename({contract_number:'AP1',contract_data:{}}),'AP1.pdf');
});

test('vehicle formatting preserves missing types and abbreviations across saved reports',()=>{assert.equal(ministryVehicle('هایس'),'ل');assert.equal(ministryVehicle('', 'hiace'),'ل');assert.equal(ministryVehicle('ل'),'ل');assert.equal(ministryVehicle('ب'),'ب');assert.equal(ministryVehicle('Unknown'),'Unknown');});
