import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1)]}))
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const { data, error } = await sb.from('opportunities').select('*').ilike('title','%Furniture for UNDP and UN Clinic offices Hargeisa%').limit(1)
console.log('ERR', error)
console.log(JSON.stringify(data?.[0], null, 2)?.slice(0,7000))
