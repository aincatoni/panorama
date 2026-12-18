import { expect } from 'expect-webdriverio';
import { TEST_IDS } from '../../src/constants/testIds';
import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import { AuthPage } from '../pages/AuthPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { EventFormPage } from '../pages/EventFormPage';
import { ExplorePage } from '../pages/ExplorePage';

describe('E2E-03: Búsqueda debounced, filtros por categoría y RSVP optimista', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const formPage = new EventFormPage();
  const detailPage = new EventDetailPage();

  it('filtra por texto y categoría, confirma asistencia (going) y actualiza contador', async () => {
    const creds = getE2ECredentials();
    const stamp = Date.now();
    const tag = `RsvpTag${stamp}`;
    const title = `Charla ${tag}`;

    await authPage.ensureSignedIn(creds.email, creds.password);
    await explorePage.waitForScreen();

    await explorePage.openCreateForm();
    await formPage.waitForForm();
    await formPage.fillTitle(title);
    await formPage.fillLocation('Auditorio Tech', 'Santiago Centro');
    await formPage.submit();

    await explorePage.waitForScreen(20000);
    await explorePage.selectCategory(TEST_IDS.explore.categoryChipMusic);
    await explorePage.search(tag);
    await explorePage.emptyState.waitForDisplayed({ timeout: 10000 });

    await explorePage.selectCategory(TEST_IDS.explore.categoryChipTech);
    await explorePage.openEventByTitle(title);
    await detailPage.waitForDetail(title);

    const beforeText = await detailPage.getRsvpCountText();
    expect(beforeText).toContain('0 asistentes');

    await detailPage.tapRsvpGoing();
    await driver.waitUntil(
      async () => (await detailPage.getRsvpCountText()).includes('1 asistentes'),
      { timeout: 10000, interval: 250 }
    );

    await saveEvidenceScreenshot('03-search-rsvp');

    await detailPage.chooseDeleteAndConfirm();
    await explorePage.waitForScreen(15000);
    await explorePage.selectCategory(TEST_IDS.explore.categoryChipAll);
    await explorePage.clearSearch();
  });
});
