import { TEST_IDS } from '../../src/constants/testIds';
import { byPredicate, byTestId } from '../helpers/selectors';

export class CalendarPage {
  get exportList() {
    return $(byTestId(TEST_IDS.calendar.exportList));
  }

  get importButton() {
    return $(byTestId(TEST_IDS.calendar.importButton));
  }

  get upcomingList() {
    return $(byTestId(TEST_IDS.calendar.upcomingList));
  }

  get linkedBadge() {
    return $(byPredicate('type == "XCUIElementTypeStaticText" AND label == "✓ Vinculado"'));
  }

  get headerTitle() {
    return $(
      byPredicate(
        'type == "XCUIElementTypeStaticText" AND label == "Exportar a Calendario iOS (EventKit)"'
      )
    );
  }

  async waitForScreen(timeout = 15000): Promise<void> {
    await this.headerTitle.waitForDisplayed({ timeout });
  }

  async hasLinkedBadge(timeout = 10000): Promise<boolean> {
    return this.linkedBadge
      .waitForDisplayed({ timeout })
      .then(() => true)
      .catch(() => false);
  }
}
