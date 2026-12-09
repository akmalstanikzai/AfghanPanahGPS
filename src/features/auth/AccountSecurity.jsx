import usePopupState from '../../lib/usePopupState'
import { changeAccount, recoveryUrl } from '../../lib/accountSecurity'
import { useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
export const securityText=(language,en,fa,ps)=>({en,fa,ps}[language]||en)
export default function AccountSecurity({user,language,mode='settings',onClose}){
 const tr=(en,fa,ps)=>securityText(language,en,fa,ps)
 const [email,setEmail]=useState(''),[current,setCurrent]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=usePopupState(),[notice,setNotice]=usePopupState('success')
 const lock=useRef(false),forgot=mode==='forgot',recovery=mode==='recovery'
 async function submit(event,action){
  event.preventDefault();if(lock.current||!supabase)return
  setError('');setNotice('')
  if(action==='password'&&(password.length<8||password!==confirm)){setError(tr('Use at least 8 characters and matching passwords.','رمز حداقل ۸ حرف و هر دو رمز یکسان باشد.','لږ تر لږه ۸ توري او دواړه پاسورډونه یو شان وکاروئ.'));return}
  lock.current=true;setBusy(true)
  try{
   if(action==='forgot'){
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:recoveryUrl(window.location)});if(error)throw error
    setNotice(tr('If this email has an account, a reset link will arrive shortly. Check spam too.','اگر این ایمیل حساب داشته باشد، لینک بازیابی ارسال می‌شود. پوشه اسپم را نیز ببینید.','که دا برېښنالیک حساب ولري، د بیا تنظیم لینک به درشي. سپم هم وګورئ.'))
   }else{
    await changeAccount(supabase.auth,{user,current,recovery,...(action==='email'?{email}:{password}),redirectTo:window.location.origin+window.location.pathname})
    setCurrent('');setPassword('');setConfirm('');setEmail('')
    if(action==='email')setNotice(tr('Check your current and new email inboxes and follow the confirmation links. Your email changes after confirmation.','ایمیل فعلی و جدید را بررسی و لینک‌های تأیید را باز کنید. ایمیل پس از تأیید تغییر می‌کند.','اوسنی او نوی برېښنالیک وګورئ او د تایید لینکونه پرانیزئ.'))
    else{setNotice(tr('Password changed. Please sign in with your new password.','رمز تغییر کرد. با رمز جدید وارد شوید.','پاسورډ بدل شو. په نوي پاسورډ ننوځئ.'));await supabase.auth.signOut();if(recovery)onClose()}
   }
  }catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}
 }
 const field=(label,type,value,setter,autocomplete)=> <label className="block text-sm font-semibold">{label}<input className="input mt-2" required type={type} value={value} onChange={e=>setter(e.target.value)} autoComplete={autocomplete}/></label>
 return <section className="mx-auto max-w-lg rounded-2xl bg-white p-6 shadow-card" dir={language==='en'?'ltr':'rtl'}><h1 className="mb-4 text-2xl font-bold">{forgot?tr('Forgot password','فراموشی رمز','پاسورډ هېر شوی'):recovery?tr('Reset password','بازیابی رمز','پاسورډ بیا تنظیم کړئ'):tr('Account settings','تنظیمات حساب','د حساب تنظیمات')}</h1>
 {user&&!recovery&&<p className="mb-4 break-all">{user.email}</p>}
 {error&&<p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}{notice&&<p role="status" className="mb-4 rounded bg-green-50 p-3 text-green-800">{notice}</p>}
 {recovery&&!user?<p className="mb-4">{tr('This recovery link is invalid or expired. Contact your administrator for a new link.','لینک نامعتبر یا منقضی است. از مدیر لینک جدید درخواست کنید.','لینک ناسم یا ختم شوی دی. له مدیر څخه نوی لینک وغواړئ.')}</p>:<>
 <form className="space-y-4" onSubmit={e=>submit(e,forgot?'forgot':'password')}>
 {forgot?field(tr('Email address','ایمیل','برېښنالیک'),'email',email,setEmail,'email'):<>
 {!recovery&&field(tr('Current password','رمز فعلی','اوسنی پاسورډ'),'password',current,setCurrent,'current-password')}
 {field(tr('New password (at least 8 characters)','رمز جدید (حداقل ۸ حرف)','نوی پاسورډ (لږ تر لږه ۸ توري)'),'password',password,setPassword,'new-password')}
 {field(tr('Confirm new password','تکرار رمز جدید','نوی پاسورډ بیا ولیکئ'),'password',confirm,setConfirm,'new-password')}</>}
 <button disabled={busy||!supabase} className="primary-button">{busy?'…':forgot?tr('Send reset link','ارسال لینک بازیابی','د بیا تنظیم لینک واستوئ'):tr('Change password','تغییر رمز','پاسورډ بدل کړئ')}</button></form>
 {!forgot&&!recovery&&<form className="mt-8 space-y-4 border-t pt-6" onSubmit={e=>submit(e,'email')}><h2 className="font-bold">{tr('Change email','تغییر ایمیل','برېښنالیک بدل کړئ')}</h2>{field(tr('Current password','رمز فعلی','اوسنی پاسورډ'),'password',current,setCurrent,'current-password')}{field(tr('New email address','ایمیل جدید','نوی برېښنالیک'),'email',email,setEmail,'email')}<button className="primary-button" disabled={busy}>{tr('Send confirmation','ارسال تأیید','تایید واستوئ')}</button></form>}
 </>}
 {onClose&&<button disabled={busy} className="secondary-button mt-5" onClick={onClose}>{tr('Back to sign in','بازگشت به ورود','بېرته ننوتلو ته')}</button>}</section>
}
