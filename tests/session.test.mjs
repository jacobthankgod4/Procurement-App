import test from 'node:test'
import assert from 'node:assert/strict'

import { decodeSession, encodeSession, previewSession, sessionConfigured, SessionConfigError } from '../lib/auth/session-token.ts'

const sample = {
  userId: 'u-1',
  email: 'buyer@example.com',
  name: 'Buyer',
  role: 'supplier_owner',
  organisationId: 'org-1',
  preview: false,
}

function withEnv(patch, run) {
  const saved = {}
  for (const key of Object.keys(patch)) saved[key] = process.env[key]
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  try {
    return run()
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

test('production without SESSION_SECRET refuses to sign a session and does not crash on read', () => {
  withEnv({ NODE_ENV: 'production', SESSION_SECRET: undefined, SUPABASE_SERVICE_ROLE_KEY: 'service-key' }, () => {
    assert.equal(sessionConfigured(), false)
    assert.throws(() => encodeSession(sample), SessionConfigError)
    // A stored cookie from an older build is treated as signed out, not a 500.
    assert.equal(decodeSession('abc.def'), null)
  })
})

test('production with SESSION_SECRET round-trips a session and rejects tampering', () => {
  withEnv({ NODE_ENV: 'production', SESSION_SECRET: 'test-secret-value-that-is-long-enough' }, () => {
    assert.equal(sessionConfigured(), true)
    const token = encodeSession(sample)
    assert.deepEqual(decodeSession(token), sample)

    const [payload, signature] = token.split('.')
    const other = Buffer.from(JSON.stringify({ ...sample, role: 'administrator' })).toString('base64url')
    assert.equal(decodeSession(`${other}.${signature}`), null)
    assert.equal(decodeSession(`${payload}.${signature.slice(0, -2)}xx`), null)
    assert.equal(decodeSession('not-a-token'), null)
    assert.equal(decodeSession(undefined), null)
  })
})

test('a cookie signed with one secret is rejected under another', () => {
  const token = withEnv({ NODE_ENV: 'production', SESSION_SECRET: 'first-secret-value' }, () => encodeSession(sample))
  withEnv({ NODE_ENV: 'production', SESSION_SECRET: 'second-secret-value' }, () => {
    assert.equal(decodeSession(token), null)
  })
})

test('development keeps the local fallback and preview sessions are marked preview', () => {
  withEnv({ NODE_ENV: 'development', SESSION_SECRET: undefined }, () => {
    assert.equal(sessionConfigured(), true)
    const token = encodeSession(previewSession('dev@example.com'))
    const decoded = decodeSession(token)
    assert.equal(decoded?.preview, true)
    assert.equal(decoded?.email, 'dev@example.com')
  })
})
