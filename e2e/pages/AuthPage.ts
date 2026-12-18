import { TEST_IDS } from '../../src/constants/testIds';
import {
  dismissKeyboard,
  dismissSavePasswordSheetNow,
  scrollIntoView,
  typeText,
} from '../helpers/ios';
import { byTestId } from '../helpers/selectors';
import type { ProfilePage } from './ProfilePage';

export class AuthPage {
  get emailInput() {
    return $(byTestId(TEST_IDS.auth.emailInput));
  }

  get passwordInput() {
    return $(byTestId(TEST_IDS.auth.passwordInput));
  }

  get confirmPasswordInput() {
    return $(byTestId(TEST_IDS.auth.confirmPasswordInput));
  }

  get togglePasswordButton() {
    return $(byTestId(TEST_IDS.auth.togglePasswordButton));
  }

  get toggleConfirmPasswordButton() {
    return $(byTestId(TEST_IDS.auth.toggleConfirmPasswordButton));
  }

  get displayNameInput() {
    return $(byTestId(TEST_IDS.auth.displayNameInput));
  }

  get loginButton() {
    return $(byTestId(TEST_IDS.auth.loginButton));
  }

  get registerButton() {
    return $(byTestId(TEST_IDS.auth.registerButton));
  }

  get goToRegisterLink() {
    return $(byTestId(TEST_IDS.auth.goToRegisterLink));
  }

  get goToLoginLink() {
    return $(byTestId(TEST_IDS.auth.goToLoginLink));
  }

  get errorText() {
    return $(byTestId(TEST_IDS.auth.errorText));
  }

  get successBanner() {
    return $(byTestId(TEST_IDS.auth.successBanner));
  }

  async waitForLoginScreen(timeout = 20000): Promise<void> {
    await this.loginButton.waitForDisplayed({ timeout });
  }

  async ensurePasswordVisible(toggleTestId: string): Promise<void> {
    const toggle = $(byTestId(toggleTestId));
    if (await toggle.isDisplayed().catch(() => false)) {
      const label = await toggle.getAttribute('label').catch(() => '');
      if (!label || label.includes('Mostrar')) {
        await toggle.click();
      }
    }
  }

  async login(email: string, password: string): Promise<void> {
    await this.waitForLoginScreen();
    await typeText(this.emailInput, email);
    await this.ensurePasswordVisible(TEST_IDS.auth.togglePasswordButton);
    await typeText(this.passwordInput, password);
    await dismissKeyboard();
    await scrollIntoView(this.loginButton);
    await this.loginButton.click();
    await dismissSavePasswordSheetNow();
  }

  async openRegister(): Promise<void> {
    await scrollIntoView(this.goToRegisterLink);
    await this.goToRegisterLink.click();
    await this.registerButton.waitForDisplayed({ timeout: 10000 });
  }

  async backToLogin(): Promise<void> {
    await scrollIntoView(this.goToLoginLink);
    await this.goToLoginLink.click();
    await this.waitForLoginScreen(10000);
  }

  async fillRegisterMismatch(
    displayName: string,
    email: string,
    password: string,
    confirmPassword: string
  ): Promise<void> {
    await this.registerButton.waitForDisplayed({ timeout: 10000 });
    await typeText(this.displayNameInput, displayName);
    await typeText(this.emailInput, email);
    await this.ensurePasswordVisible(TEST_IDS.auth.togglePasswordButton);
    await typeText(this.passwordInput, password);
    await this.ensurePasswordVisible(TEST_IDS.auth.toggleConfirmPasswordButton);
    await typeText(this.confirmPasswordInput, confirmPassword);
    await dismissKeyboard();
    await scrollIntoView(this.registerButton);
    await this.registerButton.click();
  }

  async ensureSignedIn(email: string, password: string): Promise<void> {
    const exploreSearch = $(byTestId(TEST_IDS.explore.searchInput));
    const exploreTab = $(byTestId(TEST_IDS.tabs.explore));

    await driver.waitUntil(
      async () => {
        await dismissSavePasswordSheetNow();
        return (
          (await this.loginButton.isDisplayed().catch(() => false)) ||
          (await exploreSearch.isDisplayed().catch(() => false)) ||
          (await exploreTab.isDisplayed().catch(() => false))
        );
      },
      { timeout: 25000, interval: 300 }
    );

    if (await this.loginButton.isDisplayed().catch(() => false)) {
      await this.login(email, password);
    }

    await driver.waitUntil(
      async () => {
        await dismissSavePasswordSheetNow();
        return exploreSearch.isDisplayed().catch(() => false);
      },
      { timeout: 25000, interval: 300 }
    );
  }

  async ensureSignedOut(profilePage: ProfilePage): Promise<void> {
    const exploreSearch = $(byTestId(TEST_IDS.explore.searchInput));
    const profileTab = $(byTestId(TEST_IDS.tabs.profile));

    await driver.waitUntil(
      async () => {
        await dismissSavePasswordSheetNow();
        return (
          (await this.loginButton.isDisplayed().catch(() => false)) ||
          (await exploreSearch.isDisplayed().catch(() => false)) ||
          (await profileTab.isDisplayed().catch(() => false))
        );
      },
      { timeout: 25000, interval: 300 }
    );

    if (await this.loginButton.isDisplayed().catch(() => false)) {
      return;
    }

    await profileTab.waitForDisplayed({ timeout: 10000 });
    await profileTab.click();
    await profilePage.waitForScreen();
    await profilePage.signOut();
    await this.waitForLoginScreen(20000);
  }
}
