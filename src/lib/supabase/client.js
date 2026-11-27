import { createBrowserClient } from '@supabase/ssr'
import { diag } from '@/lib/diag'

let refreshBlockedUntil = 0
let lastDiagAt = 0
let inflightRefresh = null
let browserClient = null

const isRefresh = (u) =>
  typeof u === 'string' && u.includes('/auth/v1/token') && u.includes('grant_type=refresh_token')

async function runRefresh(input, init) {
  const res = await fetch(input, init)
  if (res.status === 429) {
    refreshBlockedUntil = Date.now() + 60000
    if (Date.now() - lastDiagAt > 60000) {
      lastDiagAt = Date.now()
      diag('login session', {
        message: 'Your login could not refresh because Supabase is limiting requests from this network. Wait a minute, close other Flitters tabs, then reload.',
      })
    }
    throw new TypeError('Login refresh rate limited (429)')
  }
  return res
}

async function guardedFetch(input, init) {
  const url = typeof input === 'string' ? input : (input && input.url) || String(input)
  if (!isRefresh(url)) return fetch(input, init)

  if (Date.now() < refreshBlockedUntil) {
    throw new TypeError('Login refresh paused for a minute (too many requests)')
  }

  if (!inflightRefresh) {
    inflightRefresh = runRefresh(input, init).finally(() => {
      inflightRefresh = null
    })
  }

  return inflightRefresh
}

export function createClient() {
  if (browserClient) return browserClient
  browserClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { fetch: guardedFetch } }
  )
  return browserClient
}