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
      state: has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY') ? 'configured' : 'not_configured',
      requires: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
      note: has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
        ? 'Auth and storage calls will use this project.'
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
      id: 'brevo',
      name: 'Brevo',
      purpose: 'Email, SMS and WhatsApp messages',
      state: has('BREVO_API_KEY') || has('BREVO_SMTP_LOGIN', 'BREVO_SMTP_KEY') ? 'configured' : 'not_configured',
      requires: ['BREVO_API_KEY or BREVO_SMTP_LOGIN+BREVO_SMTP_KEY', 'BREVO_SENDER_EMAIL'],
      note: has('BREVO_API_KEY') || has('BREVO_SMTP_LOGIN', 'BREVO_SMTP_KEY')
        ? 'Transactional email can be sent through Brevo. SMS and WhatsApp need their own sender approval and templates.'
        : 'Messages stay in-app until Brevo credentials are set.',
    },
    {
      id: 'openai',
      name: 'OpenAI',
      purpose: 'Document extraction and summaries',
      state: 'not_configured',
      requires: ['OPENAI_API_KEY'],
      note: 'No model key is present. Extraction stays manual and schema-validated.',
    },
    {
      id: 'jobs',
      name: 'Background jobs',
      purpose: 'Source checks, deadline reminders, digests',
      state: hasAny('JOB_SECRET') ? 'configured' : 'not_configured',
      requires: ['JOB_SECRET'],
      note: 'Scheduled routes reject every call until JOB_SECRET is set.',
    },
  ]
}

export function isSupabaseConfigured() {
  return has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
}
