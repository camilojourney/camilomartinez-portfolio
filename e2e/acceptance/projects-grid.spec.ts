import { test, expect } from '@playwright/test';
const selected=['Invoz','Syncloom','Pilaster','Personal Fitness Analytics System','Job Tracker','Elucy'];
const others=[['Uber NYC · Spring 2025','uber-nyc-dashboard'],['NLP Data Science','nlp-data-science'],['How I Built This Chatbot','interactive-chatbot'],['Genpeli','genpeli'],['AI Advisory Board','ai-advisor-board'],['Focus Time','focus-time'],['Astoria Conquest','astoria-conquest'],['HRV Research','hrv-research']];
// Accountability Partner has no write-up: the card opens the habits board itself.
// The analytics overview closes the shelf: the owner asked for it under Other Projects.
const overview=['Data Analytics Portfolio','data-analytics-portfolio'] as const;
const habits=['Accountability Partner','/apps/accountability-partner'] as const;
for (const width of [390,1200]) test('the two Work shelves at '+width, async ({page}) => {
  await page.setViewportSize({width,height:900});await page.goto('/projects');
  const catalogue=page.getByRole('region',{name:'Project catalogue'});
  const shelf=catalogue.locator('.board-shelf').first();
  await expect(shelf.getByRole('heading',{level:2})).toHaveText(selected);
  await expect(shelf.getByRole('link',{name:'Open project'})).toHaveCount(6);
  await expect(shelf.locator('a[href="/projects/data-analytics-portfolio"]')).toHaveCount(0);
  const board=shelf.locator('article[data-board-project]');
  await expect(board).toHaveCount(6);
  await expect(board.locator('a.repo')).toHaveCount(3);
  for (const [i,r] of ['syncloom','job-tracker','elucy'].entries()) await expect(board.locator('a.repo').nth(i)).toHaveAttribute('href','https://github.com/camilojourney/'+r);
  // The second shelf: the kept projects that used to open by address only.
  const more=catalogue.getByRole('region',{name:'Other projects'});
  await expect(more.getByRole('heading',{level:3})).toHaveText([...others.map(([title])=>title),habits[0],overview[0]]);
  await expect(more.locator('article').filter({has:page.getByRole('heading',{name:habits[0],exact:true})}).getByRole('link',{name:'Open project'})).toHaveAttribute('href',habits[1]);
  for (const [title,slug] of [...others,overview]) await expect(more.locator('article').filter({has:page.getByRole('heading',{name:title,exact:true})}).getByRole('link',{name:'Open project'})).toHaveAttribute('href','/projects/'+slug);
  // Every picture on both shelves loads.
  for (const image of await catalogue.locator('img').all()) { await image.scrollIntoViewIfNeeded(); expect(await image.evaluate(async node=>{const img=node as HTMLImageElement;await img.decode();return img.naturalWidth})).toBeGreaterThan(0); }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
test('in every row of both shelves the Open project buttons sit on one line along the bottom of the cards', async ({page}) => {
  await page.setViewportSize({width:1200,height:900});await page.goto('/projects');
  const cards=await page.getByRole('region',{name:'Project catalogue'}).locator('.board-shelf article').evaluateAll(nodes=>nodes.map(node=>{
    const card=node.getBoundingClientRect(),button=node.querySelector('.bp-actions a.btn-secondary')!.getBoundingClientRect();
    return {row:Math.round(card.top+scrollY),end:Math.round(card.bottom+scrollY),button:Math.round(button.bottom+scrollY)};
  }));
  expect(cards).toHaveLength(16);
  const rows=new Map<number,typeof cards>();for (const card of cards) rows.set(card.row,[...(rows.get(card.row)??[]),card]);
  expect(rows.size).toBe(6);
  for (const row of rows.values()) for (const card of row) {
    expect(card.button).toBe(row[0].button);
    expect(card.end-card.button).toBeLessThanOrEqual(1);
  }
});
// The owner asked for no years on the cards. A project's own page still shows its dates.
for (const width of [390,1200]) test('no card on the Projects page shows a year in the small line above its title at '+width, async ({page}) => {
  await page.setViewportSize({width,height:900});await page.goto('/projects');
  const lines=await page.getByRole('region',{name:'Project catalogue'}).locator('.board-shelf article .board-kicker').allInnerTexts();
  expect(lines).toHaveLength(16);
  for (const line of lines) { expect(line.trim()).not.toBe('');expect(line).not.toMatch(/\b(19|20)\d\d\b/); }
  expect(lines.slice(0,6).map(line=>line.toLowerCase())).toEqual(['where it fits','can\'t trust it','can\'t trust it','scattered data','stuck at the demo','can\'t show it helped']);
  await page.goto('/projects/invoz-ai');
  await expect(page.locator('[data-project-date]')).toHaveText(/20\d\d/);
});
test('the Accountability Partner card opens the habits board, which no longer points at a write-up', async ({page,request}) => {
  await page.goto('/projects');
  await page.getByRole('region',{name:'Other projects'}).locator('a[href="'+habits[1]+'"]').click();
  await expect(page).toHaveURL(new RegExp(habits[1]+'$'));
  await expect(page.getByRole('heading',{level:1,name:habits[0],exact:true})).toBeVisible();
  await expect(page.locator('main a[href^="/projects/accountability-partner"]')).toHaveCount(0);
  const old=await request.get('/projects/accountability-partner',{maxRedirects:0});
  expect(old.status()).toBe(301);
  expect(new URL(old.headers().location,'http://portfolio.test').pathname).toBe(habits[1]);
});
test('each project on the second shelf opens its page and leads back to the shelves', async ({page}) => {
  // The site scrolls smoothly; a click that scrolls a card into view would race that animation.
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const [title,slug] of [...others,overview]) {
    await page.goto('/projects');
    await page.getByRole('region',{name:'Other projects'}).locator('a[href="/projects/'+slug+'"]').click();
    await expect(page).toHaveURL(new RegExp('/projects/'+slug+'$'));
    await expect(page.getByRole('heading',{level:1,name:title,exact:true})).toBeVisible();
  }
});
