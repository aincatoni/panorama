import { expect } from 'expect-webdriverio';
import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import { AuthPage } from '../pages/AuthPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { EventFormPage } from '../pages/EventFormPage';
import { ExplorePage } from '../pages/ExplorePage';

describe('E2E-02: CRUD completo de panoramas propios', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const formPage = new EventFormPage();
  const detailPage = new EventDetailPage();

  it('valida campos, crea evento, lo edita, lo cancela con confirmación y limpia al finalizar', async () => {
    const creds = getE2ECredentials();
    const stamp = String(Date.now());
    const title = `Evento E2E ${stamp}`;
    const updatedTitle = `Evento Editado ${stamp}`;

    await authPage.ensureSignedIn(creds.email, creds.password);
    await explorePage.waitForScreen();

    await explorePage.openCreateForm();
    await formPage.waitForForm();
    await formPage.submit();
    await formPage.errorText.waitForDisplayed({ timeout: 5000 });

    await formPage.fillTitle(title);
    await formPage.fillDescription('Encuentro técnico automatizado con Appium XCUITest.');
    await formPage.fillLocation('Campus Central', 'Av. Providencia 123, Santiago');
    await formPage.submit();

    await explorePage.waitForScreen(20000);
    await explorePage.search(stamp);
    await explorePage.openEventByTitle(stamp);
    await detailPage.waitForDetail(title);

    await detailPage.chooseEdit();
    await formPage.waitForForm();
    await formPage.fillTitle(updatedTitle);
    await formPage.submit();

    await detailPage.waitForDetail(updatedTitle);
    await expect(detailPage.title).toHaveText(updatedTitle);

    await detailPage.chooseCancelAndConfirm();
    await expect(detailPage.cancelledBadge).toBeDisplayed();

    await saveEvidenceScreenshot('02-events-crud');

    await detailPage.chooseDeleteAndConfirm();
    await explorePage.waitForScreen(15000);
    await explorePage.clearSearch();
  });
});
