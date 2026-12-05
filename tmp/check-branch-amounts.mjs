import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const db=new PGlite()
try {
await db.exec('create table branches(install_one_year_percentage numeric(5,2) not null,install_six_month_percentage numeric(5,2) not null,update_one_year_percentage numeric(5,2) not null,update_six_month_percentage numeric(5,2) not null)')
const sql=await readFile('supabase/migrations/202609100002_branch_fixed_amounts.sql','utf8');await db.exec(sql);await db.exec(sql)
await db.exec('insert into branches(install_one_year_amount,install_six_month_amount,update_one_year_amount,update_six_month_amount) values(1200,700,500,300)')
assert.equal(Number((await db.query('select install_one_year_amount from branches')).rows[0].install_one_year_amount),1200)
await assert.rejects(db.exec('insert into branches(install_one_year_amount) values(-1)'))
console.log('Branch migration passed: repeatable, amounts above 100 accepted, negative amounts rejected.')
}finally{await db.close()}
