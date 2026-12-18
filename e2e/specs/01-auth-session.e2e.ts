import { getE2ECredentials } from '../helpers/credentials';
import { saveEvidenceScreenshot } from '../helpers/evidence';
import { relaunchApp } from '../helpers/ios';
import { AuthPage } from '../pages/AuthPage';
import { ExplorePage } from '../pages/ExplorePage';
import { ProfilePage } from '../pages/ProfilePage';

describe('E2E-01: Autenticación y persistencia de sesión en Keychain', () => {
  const authPage = new AuthPage();
  const explorePage = new ExplorePage();
  const profilePage = new ProfilePage();

  it('valida registro cliente, rechaza credenciales inválidas, inicia sesión y persiste tras relanzar', async () => {
    const creds = getE2ECredentials();

    await authPage.ensureSignedOut(profilePage);

    await authPage.openRegister();
    await authPage.fillRegisterMismatch(
      'Prueba E2E',
      creds.email,
      'Password123',
      'OtraPassword'
    );
    await authPage.errorText.waitForDisplayed({ timeout: 5000 });
    await authPage.backToLogin();

    await authPage.login(creds.email, 'ClaveIncorrecta999');
    await authPage.errorText.waitForDisplayed({ timeout: 10000 });

    await authPage.login(creds.email, creds.password);
    await explorePage.waitForScreen(25000);

    await saveEvidenceScreenshot('01-auth-session');

    await relaunchApp();
    await explorePage.waitForScreen(25000);
  });
});
