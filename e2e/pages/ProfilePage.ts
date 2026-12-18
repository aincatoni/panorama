import { TEST_IDS } from '../../src/constants/testIds';
import { confirmIosAlert, scrollIntoView } from '../helpers/ios';
import { byTestId } from '../helpers/selectors';

export class ProfilePage {
  get displayNameInput() {
    return $(byTestId(TEST_IDS.profile.displayNameInput));
  }

  get saveButton() {
    return $(byTestId(TEST_IDS.profile.saveButton));
  }

  get signOutButton() {
    return $(byTestId(TEST_IDS.profile.signOutButton));
  }

  get themeSystem() {
    return $(byTestId(TEST_IDS.profile.themeSystem));
  }

  get themeLight() {
    return $(byTestId(TEST_IDS.profile.themeLight));
  }

  get themeDark() {
    return $(byTestId(TEST_IDS.profile.themeDark));
  }

  async waitForScreen(timeout = 15000): Promise<void> {
    await this.displayNameInput.waitForDisplayed({ timeout });
  }

  async selectTheme(mode: 'system' | 'light' | 'dark'): Promise<void> {
    const target =
      mode === 'system'
        ? this.themeSystem
        : mode === 'light'
          ? this.themeLight
          : this.themeDark;
    await scrollIntoView(target);
    await target.click();
  }

  async save(): Promise<void> {
    await scrollIntoView(this.saveButton);
    await this.saveButton.click();
  }

  async signOut(): Promise<void> {
    await scrollIntoView(this.signOutButton);
    await this.signOutButton.click();
    await confirmIosAlert('Cerrar sesión');
  }
}
