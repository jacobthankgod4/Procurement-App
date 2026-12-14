/**
 * Integration readiness.
 *
 * A screen that says "not configured" is better than a button that pretends.
 * Each entry names the environment variables it needs, never their values.
 */

export type IntegrationState = 'configured' | 'test_mode' | 'not_configured'

export interface Integration {
  id: string
  name: string
  purpose: string
  state: IntegrationState
  requires: string[]
  note: string
}

function has(...keys: string[]) {
  return keys.every((k) => Boolean(process.env[k] && process.env[k]!.length > 0))
}

function hasAny(...keys: string[]) {
  return keys.some((k) => Boolean(process.env[k] && process.env[k]!.length > 0))
}

export function integrations(): Integration[] {
  const paystackKey = process.env.PAYSTACK_SECRET_KEY ?? ''
  return [
    {
      id: 'supabase',
      name: 'Supabase',
      purpose: 'Accounts, database and private document storage',
      state: has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY')
        ? 'configured'
        : has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
          ? 'test_mode'
          : 'not_configured',
      requires: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
      note: has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY')
        ? 'Auth, database and storage calls will use this project.'
        : has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
          ? 'Anon keys only: sign-in works, but sync and server-side storage need the service role key.'
          : 'Without this, the app runs on the local preview store and sign-in is a labelled preview session.',
    },
    {
      id: 'paystack',
      name: 'Paystack',
      purpose: 'Card, transfer and USSD payments',
      state: !paystackKey ? 'not_configured' : paystackKey.startsWith('sk_test') ? 'test_mode' : 'configured',
      requires: ['PAYSTACK_SECRET_KEY', 'NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY', 'PAYSTACK_WEBHOOK_SECRET'],
      note: !paystackKey
        ? 'Checkout is refused: no order is created and no access is granted.'
        : paystackKey.startsWith('sk_test')
          ? 'Test keys detected. Payments can be tested; no real money moves.'
          : 'Live keys detected. Confirm the webhook URL before taking payments.',
    },
    {
      id: 'flutterwave',
      name: 'Flutterwave',
      purpose: 'Alternative payment provider',
      state: has('FLUTTERWAVE_SECRET_KEY', 'FLUTTERWAVE_WEBHOOK_SECRET') ? 'configured' : 'not_configured',
      requires: ['FLUTTERWAVE_SECRET_KEY', 'FLUTTERWAVE_WEBHOOK_SECRET'],
      note: 'Adapter is written and refuses without keys.',
    },
    {
      id: 'brevo_email',
      name: 'Brevo email',
      purpose: 'Transactional email',
      state: has('BREVO_SENDER_EMAIL') && (has('BREVO_API_KEY') || has('BREVO_SMTP_LOGIN', 'BREVO_SMTP_KEY')) ? 'configured' : 'not_configured',
      requires: ['BREVO_API_KEY or BREVO_SMTP_LOGIN+BREVO_SMTP_KEY', 'BREVO_SENDER_EMAIL'],
      note: has('BREVO_SENDER_EMAIL') && (has('BREVO_API_KEY') || has('BREVO_SMTP_LOGIN', 'BREVO_SMTP_KEY'))
        ? 'Transactional email can be sent through Brevo.'
        : 'Email stays in-app until Brevo email credentials are set.',
    },
    {
      id: 'brevo_sms',
      name: 'Brevo SMS',
      purpose: 'SMS messages',
      state: has('BREVO_API_KEY', 'BREVO_SMS_SENDER') ? 'configured' : 'not_configured',
      requires: ['BREVO_API_KEY', 'BREVO_SMS_SENDER'],
      note: has('BREVO_API_KEY', 'BREVO_SMS_SENDER')
        ? 'SMS can be sent. The sender name must still be approved by Brevo before delivery succeeds.'
        : 'SMS stays off until a Brevo SMS sender name is set and approved.',
    },
    {
      id: 'brevo_whatsapp',
      name: 'Brevo WhatsApp',
      purpose: 'WhatsApp messages',
      state: has('BREVO_API_KEY', 'BREVO_WHATSAPP_SENDER') ? 'configured' : 'not_configured',
      requires: ['BREVO_API_KEY', 'BREVO_WHATSAPP_SENDER'],
      note: has('BREVO_API_KEY', 'BREVO_WHATSAPP_SENDER')
        ? 'WhatsApp can be sent. Approved templates are needed for messages outside a 24-hour session.'
        : 'WhatsApp stays off until a Brevo WhatsApp sender is set and templates are approved.',
    },
    {
      id: 'cloudflare_ai',
      name: 'Cloudflare Workers AI',
      purpose: 'Notice extraction and summaries',
      state: has('CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN') ? 'configured' : 'not_configured',
      requires: ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'],
      note: has('CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN')
        ? 'Extraction runs on the free daily allowance. Results still need human review.'
        : 'No Cloudflare account is present. Extraction stays manual and schema-validated.',
    },
    {
      id: 'openai',
      name: 'OpenAI (fallback)',
      purpose: 'Extraction when Cloudflare is not set',
      state: has('OPENAI_API_KEY') ? 'configured' : 'not_configured',
      requires: ['OPENAI_API_KEY'],
      note: has('OPENAI_API_KEY')
        ? 'Used only while Cloudflare Workers AI is not configured.'
        : 'Not used. Cloudflare Workers AI is the default provider.',
    },
    {
      id: 'jobs',
      name: 'Background jobs',
      purpose: 'Source checks, deadline reminders, digests',
      state: has('JOB_SECRET') || has('CRON_SECRET') ? 'configured' : 'not_configured',
      requires: ['JOB_SECRET or CRON_SECRET'],
      note: has('JOB_SECRET') || has('CRON_SECRET')
        ? 'Scheduled routes accept the configured secret.'
        : 'Scheduled routes reject every call until JOB_SECRET or CRON_SECRET is set.',
    },
  ]
}

export function isSupabaseConfigured() {
  return has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
}
