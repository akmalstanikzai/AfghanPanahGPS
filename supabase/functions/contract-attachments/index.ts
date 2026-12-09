import { createClient } from 'npm:@supabase/supabase-js@2.49.1'
import { AwsClient } from 'npm:aws4fetch@1.0.20'
import { makeAttachmentHandler } from './handler.js'
import { makeR2Storage } from './storage.js'

const storage = makeR2Storage(AwsClient, {
  endpoint: Deno.env.get('R2_ENDPOINT'),
  accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID'),
  secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY'),
  bucket: Deno.env.get('R2_BUCKET_NAME') || 'sahilgps',
})
Deno.serve(makeAttachmentHandler(createClient, storage, {
  url: Deno.env.get('SUPABASE_URL'),
  anon: Deno.env.get('SUPABASE_ANON_KEY'),
  service: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
}))
