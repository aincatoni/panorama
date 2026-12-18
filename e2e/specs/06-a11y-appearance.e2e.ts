import { expect } from 'expect-webdriverio';
import { TEST_IDS } from '../../src/constants/testIds';
import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import { setAppearance } from '../helpers/ios';
import { byTestId } from '../helpers/selectors';
import { AuthPage } from '../pages/AuthPage';
import { CalendarPage } from '../pages/CalendarPage';
import { ExplorePage } from '../pages/ExplorePage';
import { ProfilePage } from '../pages/ProfilePage';

describe('E2E-06: Apariencia Light/Dark Mode y elementos accesibles con testID', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const calendarPage = new CalendarPage();
  const profilePage = new ProfilePage();

  it('renderiza todas las pestañas en Light y Dark Mode conservando controles accesibles', async () => {
    const creds = getE2ECredentials();

    await setAppearance('light');
    await authPage.ensureSignedIn(creds.email, creds.password);
    await explorePage.waitForScreen();

    await expect(explorePage.searchInput).toBeDisplayed();
    await expect(explorePage.createButton).toBeDisplayed();

    await explorePage.goToTab('myEvents');
    await $(byTestId(TEST_IDS.myEvents.segmentOrganized)).waitForDisplayed({ timeout: 10000 });

    await explorePage.goToTab('calendar');
    await calendarPage.waitForScreen();

    await explorePage.goToTab('profile');
    await profilePage.waitForScreen();
    await expect(profilePage.saveButton).toBeDisplayed();
    await expect(profilePage.themeDark).toBeDisplayed();

    await explorePage.goToTab('explore');
    await explorePage.waitForScreen();
    await saveEvidenceScreenshot('06-a11y-appearance-light');

    await setAppearance('dark');
    await explorePage.waitForScreen();
    await expect(explorePage.searchInput).toBeDisplayed();
    await expect(explorePage.createButton).toBeDisplayed();

    await explorePage.goToTab('profile');
    await profilePage.waitForScreen();
    await expect(profilePage.themeDark).toBeDisplayed();
    await expect(profilePage.signOutButton).toBeDisplayed();

    await explorePage.goToTab('explore');
    await explorePage.waitForScreen();
    await saveEvidenceScreenshot('06-a11y-appearance-dark');

    await setAppearance('light');
  });
});
