import { expect } from 'expect-webdriverio';
import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import { relaunchApp, resetPrivacy } from '../helpers/ios';
import { AuthPage } from '../pages/AuthPage';
import { CalendarPage } from '../pages/CalendarPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { EventFormPage } from '../pages/EventFormPage';
import { ExplorePage } from '../pages/ExplorePage';

describe('E2E-05: Permisos incrementales y exportación a Calendario iOS (EventKit)', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const formPage = new EventFormPage();
  const detailPage = new EventDetailPage();
  const calendarPage = new CalendarPage();

  it('muestra rationale de calendario, exporta a EventKit y refleja estado vinculado', async () => {
    const creds = getE2ECredentials();
    const stamp = String(Date.now());
    const title = `Cal E2E ${stamp}`;

    resetPrivacy('calendar');
    await relaunchApp();

    await authPage.ensureSignedIn(creds.email, creds.password);
    await explorePage.waitForScreen();

    await explorePage.openCreateForm();
    await formPage.waitForForm();
    await formPage.fillTitle(title);
    await formPage.fillLocation('Sala EventKit', 'Providencia, Santiago');
    await formPage.submit();

    await explorePage.waitForScreen(20000);
    await explorePage.search(stamp);
    await explorePage.openEventByTitle(stamp);
    await detailPage.waitForDetail(title);

    await detailPage.exportToCalendarWithRationale(true);
    await expect(detailPage.calendarLinkedBadge).toBeDisplayed();

    await detailPage.goBack();
    await explorePage.waitForScreen(15000);
    await explorePage.goToTab('calendar');
    await calendarPage.waitForScreen();
    expect(await calendarPage.hasLinkedBadge()).toBe(true);

    await saveEvidenceScreenshot('05-calendar-permissions');

    await explorePage.goToTab('explore');
    await explorePage.waitForScreen(15000);
    await explorePage.openEventByTitle(stamp);
    await detailPage.waitForDetail(title);
    await detailPage.chooseDeleteAndConfirm();
    await explorePage.waitForScreen(15000);
    await explorePage.clearSearch();
  });
});
