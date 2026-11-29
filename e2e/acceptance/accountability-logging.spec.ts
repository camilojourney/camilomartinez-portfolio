import { test, expect } from '@playwright/test'

// The owner's note of 2026-11-28: a workout or meditation counts only once he logs it.
test('the habits page says only logged workouts and meditation count', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  const facts = page.locator('header dl')
  await expect(facts.getByText('Counts', { exact: true })).toBeVisible()
  await expect(facts).toContainText('Only the workouts and meditation I log in WHOOP, Strava or on my Apple Watch. A day I forget to log shows as a day without one.')
})

// The owner's notes of 2026-11-29: the rule is consistency, closer to zero is better, and no clock time.
test('the habits page states consistency as the rule and shows no workout deadline', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  const facts = page.locator('header dl')
  await expect(facts.getByText('Rule', { exact: true })).toBeVisible()
  await expect(facts).toContainText('Consistency. The closer to zero, the better.')
  await expect(page.locator('main')).not.toContainText('8:30')
  await expect(page.locator('main')).not.toContainText('morning workout')
})
