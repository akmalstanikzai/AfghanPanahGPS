import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as XLSX from 'xlsx';
import {parseAssignmentWorkbook} from '../src/lib/inventorySpreadsheet.js';

test('assignment input renders without a page-scoped saving variable',()=>{
 const source=readFileSync('src/features/branches/BranchPage.jsx','utf8');
 const component=source.slice(source.indexOf('function AssignmentInput'),source.indexOf('function Metric'));
 const code=transformSync(component,{loader:'jsx',jsxFactory:'React.createElement'}).code;
 const Input=new Function('React',code+';return AssignmentInput')(React);
 for(const label of ['Device IMEI','SIM number'])assert.match(renderToStaticMarkup(React.createElement(Input,{label,value:'123',onChange:()=>{}})),/123/);
});
const options=kind=>({kind,assigneeLabel:'Branch Name',assigneeNameKey:'branch_name',assigneeIdKey:'branch_id',assignees:[{id:'branch-1',branch_name:'Kabul',branch_code:'BR0001'}]});
function file(rows){const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(rows),'Assignments');const data=XLSX.write(book,{type:'buffer',bookType:'xlsx'});return {arrayBuffer:async()=>data};}
for(const kind of ['device','sim'])test(`${kind} bulk assignment parses multiple rows and preserves identifiers`,async()=>{
 const rows=['001234567890001','001234567890002'].map(id=>({'Branch Name':'BR0001',...(kind==='device'?{'Device Model':'FMC920','Device IMEI':id}:{'SIM Provider Name':'Provider','SIM Number':id}),Quantity:1,Date:'2026-09-12'}));
 const result=await parseAssignmentWorkbook(file(rows),options(kind));assert.deepEqual(result.errors,[]);assert.equal(result.valid.length,2);assert.equal(result.valid[0].branch_id,'branch-1');assert.equal(result.valid[0][kind==='device'?'device_imei':'sim_number'],'001234567890001');
 rows[0].Quantity=kind==='device'?2:1.5;const invalid=await parseAssignmentWorkbook(file(rows),options(kind));assert.equal(invalid.errors.length,1);
});
