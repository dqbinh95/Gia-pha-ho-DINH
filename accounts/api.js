'use strict'
let accountId=''
async function api(route,payload){
 const response=await fetch('/api/'+route,{cache:'no-store',headers:{'X-Gia-Pha':'1','X-Account':accountId,'Content-Type':'application/json'},method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined})
 const data=await response.json()
 if(!response.ok)throw Object.assign(new Error(data.error),{code:response.status})
 return data
}
