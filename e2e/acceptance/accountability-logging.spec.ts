import { test, expect } from '@playwright/test'

// The owner's note of 2026-11-28: a workout or meditation counts only once he logs it.
test('the habits page says only logged workouts and meditation count', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  const facts = page.locator('header dl')
  await expect(facts.getByText('Counts', { exact: true })).toBeVisible()
  await expect(facts).toContainText('Only the workouts and meditation I log in WHOOP, Strava or on my Apple Watch. A day I forget to log shows as a day without one.')
})
