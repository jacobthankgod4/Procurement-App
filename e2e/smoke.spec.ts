import { test, expect } from '@playwright/test'

test('home page loads', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/ProcureNow/i)
})

test('pricing page shows approved prices', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByText('₦4,900')).toBeVisible()
  await expect(page.getByText('₦12,999')).toBeVisible()
})

test('opportunities page loads', async ({ page }) => {
  await page.goto('/opportunities')
  await expect(page).toHaveURL(/opportunities/)
})
