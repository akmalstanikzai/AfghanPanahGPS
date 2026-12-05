export function recoveryUrl(location){return location.origin+location.pathname+'?auth=recovery'}
export async function changeAccount(auth,{user,current,password,email,recovery=false,redirectTo}){
 if(!user?.id)throw new Error('Please open a valid recovery link or sign in again.')
 if(!recovery){
  const {data,error}=await auth.signInWithPassword({email:user.email,password:current})
  if(error)throw error
  if(data.user?.id!==user.id)throw new Error('Account verification failed.')
 }
 if(password!==undefined&&password.length<8)throw new Error('Use at least 8 characters.')
 const {error}=await auth.updateUser(email!==undefined?{email:email.trim()}:{password},email!==undefined?{emailRedirectTo:redirectTo}:undefined)
 if(error)throw error
}
