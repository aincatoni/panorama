import { TEST_IDS } from '../../src/constants/testIds';
import {
  acceptIosPermissionAlert,
  confirmIosAlert,
  scrollIntoView,
  tapActionSheetOption,
} from '../helpers/ios';
import { byPredicate, byTestId } from '../helpers/selectors';

export class EventDetailPage {
  get title() {
    return $(byTestId(TEST_IDS.eventDetail.title));
  }

  get moreActionsButton() {
    return $(byTestId(TEST_IDS.eventDetail.moreActionsButton));
  }

  get rsvpGoing() {
    return $(byTestId(TEST_IDS.eventDetail.rsvpGoing));
  }

  get rsvpInterested() {
    return $(byTestId(TEST_IDS.eventDetail.rsvpInterested));
  }

  get rsvpNotGoing() {
    return $(byTestId(TEST_IDS.eventDetail.rsvpNotGoing));
  }

  get rsvpError() {
    return $(byTestId(TEST_IDS.eventDetail.rsvpError));
  }

  get weatherBadge() {
    return $(byTestId(TEST_IDS.eventDetail.weatherBadge));
  }

  get mapsButton() {
    return $(byTestId(TEST_IDS.eventDetail.mapsButton));
  }

  get shareButton() {
    return $(byTestId(TEST_IDS.eventDetail.shareButton));
  }

  get exportCalendarButton() {
    return $(byTestId(TEST_IDS.eventDetail.exportCalendarButton));
  }

  get cancelledBadge() {
    return $(byPredicate('type == "XCUIElementTypeStaticText" AND label == "CANCELADO"'));
  }

  get calendarLinkedBadge() {
    return $(
      byPredicate('type == "XCUIElementTypeStaticText" AND label == "✓ En Calendario iOS"')
    );
  }

  get rsvpCountLabel() {
    return $(
      byPredicate('type == "XCUIElementTypeStaticText" AND label CONTAINS "asistentes"')
    );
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

  async waitForDetail(expectedTitle?: string, timeout = 15000): Promise<void> {
    await this.title.waitForDisplayed({ timeout });
    if (expectedTitle) {
      await driver.waitUntil(
        async () => (await this.title.getText()) === expectedTitle,
        { timeout, interval: 250 }
      );
    }
  }

  async tapMoreActions(): Promise<void> {
    await this.moreActionsButton.waitForDisplayed({ timeout: 10000 });
    await driver.pause(300);
    await this.moreActionsButton.click();
  }

  private async openActionAndTap(optionLabel: string): Promise<void> {
    await this.tapMoreActions();
    try {
      await tapActionSheetOption(optionLabel);
    } catch {
      await this.moreActionsButton.click();
      await tapActionSheetOption(optionLabel);
    }
  }

  async chooseEdit(): Promise<void> {
    await this.openActionAndTap('Editar panorama');
  }

  async chooseCancelAndConfirm(): Promise<void> {
    await this.openActionAndTap('Cancelar panorama');
    await confirmIosAlert('Cancelar panorama');
    await this.cancelledBadge.waitForDisplayed({ timeout: 10000 });
  }

  async chooseDeleteAndConfirm(): Promise<void> {
    await this.openActionAndTap('Eliminar panorama');
    await confirmIosAlert('Eliminar');
  }

  async tapRsvpGoing(): Promise<void> {
    await scrollIntoView(this.rsvpGoing);
    await this.rsvpGoing.click();
  }

  async getRsvpCountText(): Promise<string> {
    await this.rsvpCountLabel.waitForDisplayed({ timeout: 10000 });
    return this.rsvpCountLabel.getText();
  }

  async waitForWeatherLoaded(timeout = 20000): Promise<string> {
    await scrollIntoView(this.weatherBadge);
    await driver.waitUntil(
      async () => {
        const label = (await this.weatherBadge.getAttribute('label').catch(() => '')) ?? '';
        return label.includes('Clima estimado:') || label.includes('°C');
      },
      { timeout, interval: 400 }
    );
    return (await this.weatherBadge.getAttribute('label')) ?? '';
  }

  async exportToCalendarWithRationale(expectRationale = true): Promise<void> {
    await scrollIntoView(this.exportCalendarButton);
    await this.exportCalendarButton.click();

    const rationaleShown = await this.permissionModalConfirm
      .waitForDisplayed({ timeout: expectRationale ? 5000 : 2000 })
      .then(() => true)
      .catch(() => false);

    if (expectRationale && !rationaleShown) {
      throw new Error('Se esperaba PermissionRationaleModal antes del permiso de calendario.');
    }

    if (rationaleShown) {
      await this.permissionModalConfirm.click();
    }

    await acceptIosPermissionAlert([
      'Otorgar acceso completo',
      'Allow Full Access',
      'Permitir acceso completo',
      'Permitir acceso completo al calendario',
      'Allow',
      'Permitir',
      'OK',
    ]);

    await driver.waitUntil(
      async () => {
        const linkedVisible = await this.calendarLinkedBadge.isDisplayed().catch(() => false);
        const btnLabel =
          (await this.exportCalendarButton.getAttribute('label').catch(() => '')) ?? '';
        return linkedVisible || btnLabel.includes('Actualizar en Calendario iOS');
      },
      { timeout: 15000, interval: 300 }
    );
  }

  async goBack(): Promise<void> {
    const backBtn = $(
      byPredicate('type == "XCUIElementTypeButton" AND (label == "Atrás" OR name == "Atrás")')
    );
    await backBtn.waitForDisplayed({ timeout: 5000 });
    await backBtn.click();
  }
}
