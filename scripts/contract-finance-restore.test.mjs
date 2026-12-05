import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
try {
 await db.exec(`create table technicians(id int,technician_code text);
 create table contracts(id int primary key,owner_id int,contract_number text,finance_active boolean,payment_responsibility text,branch_id int,technician_id int,discount_amount numeric,contract_data jsonb,parent_contract_id int);
 create table finance_records(contract_id int,record_type text,amount numeric);
 insert into technicians values(2,'TECH0002');
 insert into contracts values(88,1,'AP001088',false,'assigned',null,2,700,'{"total_amount_number":"5400","history_action":"new"}',null);
 create function reject_stock() returns trigger language plpgsql as $$ begin raise exception 'stock check';end $$;
 create trigger zz_contract_installation_stock before update on contracts for each row execute function reject_stock();`);
 const sql=readFileSync('scripts/fixtures/restore-AP001088.sql','utf8');
 await db.exec(sql);await db.exec(sql);
 const row=(await db.query('select finance_active,(contract_data->>\'total_amount_number\')::numeric-discount_amount as balance from contracts where id=88')).rows[0];assert.equal(row.finance_active,true);assert.equal(Number(row.balance),4700);
 assert.equal((await db.query("select tgenabled from pg_trigger where tgname='zz_contract_installation_stock'")).rows[0].tgenabled,'O');
 await db.exec(`alter table contracts disable trigger aa_contract_edit_in_place;
 insert into contracts values(1,1,'OLD',false,'assigned',null,2,0,'{}',null),(2,1,'EDIT',true,'assigned',null,2,0,'{"history_action":"edit"}',1);`);
 await assert.rejects(db.exec('delete from contracts where id=2'),/Restore or resolve/);
 assert.equal((await db.query('select count(*) as n from contracts')).rows[0].n,3);
 console.log('PASS: balance 4700 restored; repeat safe; stock safeguard restored; orphaning deletion blocked.');
}finally{await db.close()}
