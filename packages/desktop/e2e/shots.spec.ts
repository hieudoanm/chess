import { test, type Page } from '@playwright/test';

const OUT = 'e2e/screenshots';

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });

const visit = async (page: Page, url: string, name: string) => {
  await page.goto(url);
  await page.waitForTimeout(1200);
  await shot(page, name);
};

test.describe('screenshots', () => {
  test('app pages', async ({ page }) => {
    await visit(page, '/', 'dashboard');
    await visit(page, '/create', 'create-tournament');
    await visit(page, '/settings', 'settings');
    await visit(page, '/about', 'about');
    await visit(page, '/matches?id=sw-001', 'matches-page');
    await visit(page, '/standings?id=sw-001', 'standings-page');
    await visit(page, '/bracket?id=se-001', 'bracket-page');
    await visit(page, '/participants?id=sw-001', 'participants-page');
    await visit(page, '/match?id=se-m01', 'match-detail');
  });

  test('swiss tournament tabs', async ({ page }) => {
    await page.goto('/tournament?id=sw-001');
    await page.waitForTimeout(1200);
    await shot(page, 'tournament-pairings');
    for (const [tab, name] of [
      ['Standings', 'tournament-standings'],
      ['Bracket', 'tournament-bracket'],
      ['Matches', 'tournament-matches'],
      ['Players', 'tournament-players'],
      ['Info', 'tournament-info'],
    ] as const) {
      await page.getByRole('tab', { name: tab }).click();
      await page.waitForTimeout(600);
      await shot(page, name);
    }
  });

  test('elimination brackets', async ({ page }) => {
    for (const [id, name] of [
      ['se-001', 'bracket-single-elim'],
      ['de-001', 'bracket-double-elim'],
      ['gs-001', 'bracket-group-stage'],
    ] as const) {
      await page.goto(`/tournament?id=${id}`);
      await page.waitForTimeout(1200);
      const bracketTab = page.getByRole('tab', { name: 'Bracket' });
      if (await bracketTab.count()) {
        await bracketTab.click();
        await page.waitForTimeout(600);
      }
      await shot(page, name);
    }
  });
});
