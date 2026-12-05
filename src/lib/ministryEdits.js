export function reviseMinistryReport(report,ministry,sourceId=null,now=new Date().toISOString()) {
 const numbers=new Set()
 for(const row of ministry.rows){const number=Number(row.number);if(!Number.isSafeInteger(number)||number<1||numbers.has(number))throw new Error('invalidRows');numbers.add(number)}
 return {...structuredClone(report),generatedAt:now,revisedFrom:sourceId || report.revisedFrom || null,revision:Number(report.revision || 0)+1,
 filters:{...report.filters,ministryCompany:ministry.companyName,ministryRepresentative:ministry.representative,ministryPhone:ministry.phone},
 ministry:{...structuredClone(ministry),rows:ministry.rows.map(row=>({...row,number:Number(row.number)}))}}
}
