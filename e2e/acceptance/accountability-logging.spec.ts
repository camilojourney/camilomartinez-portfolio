import { test, expect } from '@playwright/test'

// The introduction the owner approved on the design board on 2026-12-03.
test('the habits page introduces the dashboard and how to read it', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  await expect(page.locator('header .lede')).toHaveText('I built a weekly habit dashboard from my WHOOP records. Start with the last completed week to see the training and meditation I logged. Then pick a year to compare weeks and see how much my wake, workout and sleep times varied.')
})

// The owner's note of 2026-11-28: a workout or meditation counts only once he logs it.
test('the habits page says only logged workouts and meditation count', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  const facts = page.locator('header dl')
  await expect(facts.getByText('Counts', { exact: true })).toBeVisible()
  await expect(facts).toContainText('I only log the workouts and meditation in WHOOP, Strava, or on my Apple Watch. A day I forget to log shows as a day without one.')
})

// The owner's notes of 2026-11-29: the rule is consistency, ideally close to zero, and no clock time.
test('the habits page states consistency as the rule and shows no workout deadline', async ({ page }) => {
  await page.goto('/apps/accountability-partner')
  const facts = page.locator('header dl')
  await expect(facts.getByText('Rule', { exact: true })).toBeVisible()
  await expect(facts).toContainText('Consistency. The ideal would be close to zero.')
  await expect(page.locator('main')).not.toContainText('8:30')
  await expect(page.locator('main')).not.toContainText('morning workout')
})
