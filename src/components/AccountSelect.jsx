import {useEffect,useState} from 'react'
import {supabase} from '../lib/supabase'
import {allRows} from '../lib/allRows'
import {accountText,accountError} from '../lib/accountText'
export default function AccountSelect({value,onChange,language='en',disabled=false, cashOnly=false}){
 const s=accountText(language),[accounts,setAccounts]=useState([]),[error,setError]=useState('');
 useEffect(()=>{let live=true;allRows(supabase.from('money_account_balances').select('*').order('account_name')).then(r=>{if(!live)return;if(r.error)setError(r.error.message);else setAccounts(r.data)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[]);
 return <label className="mt-4 block text-sm font-semibold">{cashOnly?s.cash:s.account}<select required disabled={disabled} value={value||''} onChange={e=>onChange(e.target.value)} className="input mt-1 px-3"><option value="">{s.select}</option>{accounts.filter(a=>!cashOnly||a.account_type==='cash').map(a=><option key={a.id} value={a.id} disabled={a.status!=='active'||a.currency!=='AFN'}>{s[a.account_type]} · {a.account_name} · {Number(a.balance).toLocaleString()} {a.currency}{a.status!=='active'?` · ${s.inactive}`:''}</option>)}</select><span className="mt-1 block text-xs font-normal text-brand-slate">{s.afnOnly}</span>{error&&<span role="alert" className="text-red-700">{accountError(error,language)}</span>}</label>
}
