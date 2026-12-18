import { expect } from 'expect-webdriverio';
import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import {
  relaunchApp,
  resetPrivacy,
  setSimulatedLocation,
} from '../helpers/ios';
import { AuthPage } from '../pages/AuthPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { EventFormPage } from '../pages/EventFormPage';
import { ExplorePage } from '../pages/ExplorePage';

describe('E2E-04: GPS simulado y pronóstico Open-Meteo', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const formPage = new EventFormPage();
  const detailPage = new EventDetailPage();

  it('muestra rationale de ubicación, captura GPS simulado y carga clima en detalle', async () => {
    const creds = getE2ECredentials();
    const stamp = String(Date.now());
    const title = `Clima Santiago ${stamp}`;

    resetPrivacy('location');
    await relaunchApp();
    await setSimulatedLocation(-33.4489, -70.6693);

    await authPage.ensureSignedIn(creds.email, creds.password);
    await explorePage.waitForScreen();

    await explorePage.openCreateForm();
    await formPage.waitForForm();
    await formPage.fillTitle(title);
    await formPage.captureGpsLocation({ expectRationale: true });

    const coordsText = await formPage.gpsCoordsBadge.getText();
    expect(coordsText).toContain('-33.4489');
    expect(coordsText).toContain('-70.6693');

    const currentLocationName = await formPage.locationNameInput.getText().catch(() => '');
    if (!currentLocationName || currentLocationName.includes('Ej.')) {
      await formPage.fillLocation('Santiago Centro');
    }

    await formPage.submit();
    await explorePage.waitForScreen(20000);
    await explorePage.search(stamp);
    await explorePage.openEventByTitle(stamp);
    await detailPage.waitForDetail(title);

    await expect(detailPage.mapsButton).toBeDisplayed();
    const weatherLabel = await detailPage.waitForWeatherLoaded();
    expect(weatherLabel).toContain('Clima estimado:');

    await saveEvidenceScreenshot('04-location-weather');

    await detailPage.chooseDeleteAndConfirm();
    await explorePage.waitForScreen(15000);
    await explorePage.clearSearch();
  });
});
