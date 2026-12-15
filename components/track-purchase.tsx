'use client'

import { useEffect } from 'react'

export function TrackPurchase({ transactionId, value, currency }: { transactionId: string; value: number; currency: string }) {
  useEffect(() => {
    const gtag = (window as any).gtag
    if (typeof gtag === 'function' && transactionId) {
      gtag('event', 'purchase', {
        transaction_id: transactionId,
        value,
        currency,
      })
    }
  }, [transactionId, value, currency])
  return null
}
