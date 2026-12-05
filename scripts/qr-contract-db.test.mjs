import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

test('QR contract attachment validates stock and ownership, follows renewals, and publicly returns only selected fields', async () => {
  const db = new PGlite()
  const owner=crypto.randomUUID(), other=crypto.randomUUID(), tech=crypto.randomUUID(), secondTech=crypto.randomUUID(), foreignTech=crypto.randomUUID()
  try {
    await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
      grant usage on schema auth to authenticated,anon;
      alter default privileges in schema public grant select,insert,update,delete on tables to authenticated;
      alter default privileges in schema public grant usage,select on sequences to authenticated;`)
    for (const file of readdirSync('supabase/migrations').filter(file => file.endsWith('.sql')).sort()) {
      await db.exec(readFileSync('supabase/migrations/'+file,'utf8').replace(/create extension if not exists pgcrypto;/gi,''))
    }
    await db.exec(`insert into auth.users values('${owner}'),('${other}');set test.actor='${owner}';
      insert into technicians(id,full_name,father_name,phone_number,assigned_location,nid) values('${tech}','Tech','Father','123','Kabul','111'),('${secondTech}','Other Tech','Father','124','Kabul','112');
      insert into inventory_stock(kind,device_model,device_brand,device_imei,quantity) values('device','M','B','001',1);
      insert into inventory_stock(kind,sim_provider_name,sim_number,quantity) values('sim','P','099',1);
      insert into technician_device_assignments(technician_id,device_model,device_imei,quantity) values('${tech}','M','001',1);
      insert into technician_sim_assignments(technician_id,sim_provider_name,sim_number,quantity) values('${tech}','P','099',1);
      insert into technicians(id,owner_id,full_name,father_name,phone_number,assigned_location,nid) values('${foreignTech}','${other}','Other account','Father','125','Kabul','113');
      set role authenticated;`)
    const code = async number => (await db.query('insert into qr_codes(number,url) values($1,$2) returning id', [number,`https://sahil-gps.vercel.app/scan/${number}`])).rows[0].id
    const qr = await code('12345678'), wrongQr = await code('23456789')
    const held = (await db.query('insert into technician_qr_assignments(qr_code_id,technician_id) values($1,$2) returning id',[qr,tech])).rows[0].id
    await db.query('insert into technician_qr_assignments(qr_code_id,technician_id) values($1,$2)',[wrongQr,secondTech])
    const data = {contract_type:'new',imei:'001',sim_number:'099',owner_name:'Owner Name',owner_phone:'0700000001',nid:'NID-123',owner_address:'Kabul',driver_name:'Driver Name',driver_phone:'0700000002',driver_route:'North',driver_terminal:'Terminal',company_name:'Company',company_owner:'Representative',company_phone:'0700000003',company_address:'Company address',plate_number:'ABC-123',plate_issue:'Kabul',vehicle_type:'Truck',vehicle_model:'2024',vehicle_color:'White',capacity:'20 tons',chassis_number:'CHASSIS',total_amount_number:'5400',secret_note:'PRIVATE-NOTE',provider_phone:'INTERNAL-PHONE',provider_address:'Sample office address'}
    const insert = (codeId=qr, parent=null, renewal=false) => db.query(`insert into contracts(technician_id,qr_code_id,parent_contract_id,starts_on,expires_on,contract_data) values($1,$2,$3,(now() at time zone 'Asia/Kabul')::date + $4::integer,(now() at time zone 'Asia/Kabul')::date + $5::integer,$6) returning *`,[tech,codeId,parent,renewal?20:-10,renewal?200:20,JSON.stringify({...data,...(renewal?{contract_type:'renewal',history_action:'renewal',driver_name:'Renewed Driver'}:{})})])
    await assert.rejects(insert(wrongQr),/QR_CONTRACT_ASSIGNEE/)
    const original = (await insert()).rows[0]
    await assert.rejects(insert(),/QR_CONTRACT_CONFLICT/)
    await assert.rejects(db.query("update technician_qr_assignments set returned_on=(now() at time zone 'Asia/Kabul')::date where id=$1",[held]),/QR_CONTRACT_IN_USE/)
    await db.exec(`set test.actor='${other}'`)
    await assert.rejects(db.query("insert into contracts(technician_id,qr_code_id,starts_on,expires_on,contract_data) values($1,$2,current_date,current_date+30,$3)",[foreignTech,qr,JSON.stringify({...data,contract_type:'renewal'})]),/RELATED_RECORD_NOT_OWNED/)
    await db.exec('reset role;set role anon')
    const lookup = async number => (await db.query('select lookup_qr_contract($1) as details',[number])).rows[0].details
    let publicData = await lookup('12345678')
    assert.equal(publicData.status,'active');assert.equal(publicData.remaining_days,20)
    assert.equal(publicData.owner.name,'Owner Name');assert.equal(publicData.owner.nid,'NID-123')
    assert.equal(publicData.driver.route,'North');assert.equal(publicData.company.owner,'Representative');assert.equal(publicData.vehicle.chassis_number,'CHASSIS')
    assert.deepEqual(Object.keys(publicData).sort(),['number','contract_number','starts_on','expires_on','as_of','status','remaining_days','days_until_start','owner','driver','company','vehicle','device','remaining_balance','provider_address'].sort())
    assert.equal(publicData.device.imei,'001');assert.equal(publicData.device.model,'M');assert.equal(publicData.device.sim_number,'099')
    assert.equal(publicData.remaining_balance,5400);assert.equal(publicData.provider_address,'Sample office address')
    const serialized=JSON.stringify(publicData)
    for(const forbidden of [owner,tech,original.id,'PRIVATE-NOTE','INTERNAL-PHONE','contract_data'])assert.ok(!serialized.includes(forbidden),forbidden)
    for(const invalid of ['00000000','123','12345678 OR 1=1','99999999','23456789'])assert.equal(await lookup(invalid),null)
    await assert.rejects(db.query('select * from qr_codes'),/permission denied/)
    await assert.rejects(db.query('select * from contracts'),/permission denied/)
    await db.exec(`reset role;set role authenticated;set test.actor='${owner}'`)
    const renewed=(await insert(qr,original.id,true)).rows[0]
    assert.equal((await lookup('12345678')).contract_number,original.contract_number,'future term must not hide current coverage')
    await assert.rejects(insert(qr,original.id,true),/QR_CONTRACT_CONFLICT/)
    await db.query("update contracts set starts_on=(now() at time zone 'Asia/Kabul')::date-1 where id=$1",[renewed.id])
    publicData=await lookup('12345678')
    assert.equal(publicData.contract_number,renewed.contract_number);assert.equal(publicData.remaining_days,200);assert.equal(publicData.driver.name,'Renewed Driver')
    await db.query("update contracts set contract_data=contract_data||'{\"driver_name\":\"Edited driver\"}' where id=$1",[renewed.id])
    assert.equal((await lookup('12345678')).driver.name,'Edited driver')
    await db.query("update contracts set expires_on=(now() at time zone 'Asia/Kabul')::date where id=$1",[renewed.id])
    assert.equal((await lookup('12345678')).status,'active');assert.equal((await lookup('12345678')).remaining_days,0)
    await db.query("update contracts set starts_on=(now() at time zone 'Asia/Kabul')::date-2,expires_on=(now() at time zone 'Asia/Kabul')::date-1 where id=$1",[renewed.id])
    publicData=await lookup('12345678');assert.equal(publicData.status,'expired');assert.equal(publicData.remaining_days,0)
    await db.exec("update contracts set starts_on=(now() at time zone 'Asia/Kabul')::date+10,expires_on=(now() at time zone 'Asia/Kabul')::date+40")
    publicData=await lookup('12345678');assert.equal(publicData.status,'pending');assert.equal(publicData.remaining_days,30);assert.equal(publicData.days_until_start,10)
    await db.exec('update contracts set finance_active=false')
    assert.equal(await lookup('12345678'),null)
    await db.query("update technician_qr_assignments set returned_on=(now() at time zone 'Asia/Kabul')::date where id=$1",[held])
    await assert.rejects(db.query('update contracts set finance_active=true where id=$1',[original.id]),/QR_CONTRACT_ASSIGNEE/)
    const {rows:security}=await db.query("select p.prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='lookup_qr_contract'")
    assert.equal(security[0].prosecdef,false)
  } finally { await db.close() }
})
