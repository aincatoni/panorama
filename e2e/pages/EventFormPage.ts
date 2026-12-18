import { TEST_IDS } from '../../src/constants/testIds';
import {
  acceptIosPermissionAlert,
  dismissKeyboard,
  scrollIntoView,
  typeText,
} from '../helpers/ios';
import { byPredicate, byTestId } from '../helpers/selectors';

export class EventFormPage {
  get titleInput() {
    return $(byTestId(TEST_IDS.eventForm.titleInput));
  }

  get descriptionInput() {
    return $(byTestId(TEST_IDS.eventForm.descriptionInput));
  }

  get startsAtInput() {
    return $(byTestId(TEST_IDS.eventForm.startsAtInput));
  }

  get endsAtInput() {
    return $(byTestId(TEST_IDS.eventForm.endsAtInput));
  }

  get locationNameInput() {
    return $(byTestId(TEST_IDS.eventForm.locationNameInput));
  }

  get addressInput() {
    return $(byTestId(TEST_IDS.eventForm.addressInput));
  }

  get capacityInput() {
    return $(byTestId(TEST_IDS.eventForm.capacityInput));
  }

  get publicSwitch() {
    return $(byTestId(TEST_IDS.eventForm.publicSwitch));
  }

  get useGpsButton() {
    return $(byTestId(TEST_IDS.eventForm.useGpsButton));
  }

  get submitButton() {
    return $(byTestId(TEST_IDS.eventForm.submitButton));
  }

  get cancelButton() {
    return $(byTestId(TEST_IDS.eventForm.cancelButton));
  }

  get errorText() {
    return $(byTestId(TEST_IDS.eventForm.errorText));
  }

  get permissionModalContainer() {
    return $(byTestId(TEST_IDS.permissionModal.container));
  }

  get permissionModalTitle() {
    return $(byTestId(TEST_IDS.permissionModal.title));
  }

  get permissionModalConfirm() {
    return $(byTestId(TEST_IDS.permissionModal.confirmButton));
  }

  get permissionModalCancel() {
    return $(byTestId(TEST_IDS.permissionModal.cancelButton));
  }

  get gpsCoordsBadge() {
    return $(
      byPredicate('type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Coordenadas GPS:"')
    );
  }

  async waitForForm(timeout = 15000): Promise<void> {
    await this.titleInput.waitForDisplayed({ timeout });
  }

  async fillTitle(title: string): Promise<void> {
    await typeText(this.titleInput, title);
    await dismissKeyboard();
  }

  async fillDescription(description: string): Promise<void> {
    await typeText(this.descriptionInput, description);
    await dismissKeyboard();
  }

  async fillLocation(locationName: string, address?: string): Promise<void> {
    await typeText(this.locationNameInput, locationName);
    if (address !== undefined) {
      await typeText(this.addressInput, address);
    }
    await dismissKeyboard();
  }

  async submit(): Promise<void> {
    await dismissKeyboard();
    await scrollIntoView(this.submitButton);
    await this.submitButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.waitForDisplayed({ timeout: 5000 });
    await this.cancelButton.click();
  }

  async captureGpsLocation(options?: { expectRationale?: boolean }): Promise<void> {
    await dismissKeyboard();
    await scrollIntoView(this.useGpsButton);
    await this.useGpsButton.click();

    const rationaleShown = await this.permissionModalConfirm
      .waitForDisplayed({ timeout: options?.expectRationale ? 5000 : 2000 })
      .then(() => true)
      .catch(() => false);

    if (options?.expectRationale && !rationaleShown) {
      throw new Error('Se esperaba PermissionRationaleModal antes del permiso de ubicación.');
    }

    if (rationaleShown) {
      await this.permissionModalConfirm.click();
    }

    await acceptIosPermissionAlert([
      'Permitir al usar la app',
      'Allow While Using App',
      'Permitir una vez',
      'Allow Once',
      'Allow',
      'Permitir',
    ]);

    await scrollIntoView(this.gpsCoordsBadge, 2);
    await this.gpsCoordsBadge.waitForDisplayed({ timeout: 15000 });
  }
}
