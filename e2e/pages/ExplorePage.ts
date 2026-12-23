import { TEST_IDS } from '../../src/constants/testIds';
import {
  dismissKeyboard,
  dismissSavePasswordSheetNow,
  scrollIntoView,
  typeText,
} from '../helpers/ios';
import { byEventCardTitle, byTestId } from '../helpers/selectors';

export class ExplorePage {
  get searchInput() {
    return $(byTestId(TEST_IDS.explore.searchInput));
  }

  get clearSearchButton() {
    return $(byTestId(TEST_IDS.explore.clearSearchButton));
  }

  get createButton() {
    return $(byTestId(TEST_IDS.explore.createButton));
  }

  get eventsList() {
    return $(byTestId(TEST_IDS.explore.eventsList));
  }

  get emptyState() {
    return $(byTestId(TEST_IDS.explore.emptyState));
  }

  get tabExplore() {
    return $(byTestId(TEST_IDS.tabs.explore));
  }

  get tabMyEvents() {
    return $(byTestId(TEST_IDS.tabs.myEvents));
  }

  get tabCalendar() {
    return $(byTestId(TEST_IDS.tabs.calendar));
  }

  get tabProfile() {
    return $(byTestId(TEST_IDS.tabs.profile));
  }

  async waitForScreen(timeout = 20000): Promise<void> {
    await driver.waitUntil(
      async () => {
        await dismissSavePasswordSheetNow();
        return this.searchInput.isDisplayed().catch(() => false);
      },
      { timeout, interval: 300 }
    );
  }

  async goToTab(tab: 'explore' | 'myEvents' | 'calendar' | 'profile'): Promise<void> {
    const map = {
      explore: this.tabExplore,
      myEvents: this.tabMyEvents,
      calendar: this.tabCalendar,
      profile: this.tabProfile,
    };
    const target = map[tab];
    await target.waitForDisplayed({ timeout: 10000 });
    await driver.pause(250);
    await target.click();
    await driver.pause(250);
    if ((await target.getAttribute('value').catch(() => '')) !== '1') {
      await target.click();
      await driver.pause(250);
    }
  }

  async openCreateForm(): Promise<void> {
    await this.createButton.waitForDisplayed({ timeout: 10000 });
    await this.createButton.click();
  }

  async search(text: string): Promise<void> {
    await typeText(this.searchInput, text);
    await dismissKeyboard();
    await driver.pause(600);
  }

  async clearSearch(): Promise<void> {
    if (await this.clearSearchButton.isDisplayed().catch(() => false)) {
      await this.clearSearchButton.click();
      await driver.pause(400);
    }
  }

  async selectCategory(chipTestId: string): Promise<void> {
    const chip = $(byTestId(chipTestId));
    await chip.waitForDisplayed({ timeout: 5000 });
    await chip.click();
    await driver.pause(300);
    if ((await chip.getAttribute('value').catch(() => '')) !== '1') {
      await chip.click();
      await driver.pause(300);
    }
    await driver.pause(250);
  }

  async openEventByTitle(titleOrToken: string): Promise<void> {
    const card = $(byEventCardTitle(titleOrToken));
    await card.waitForExist({ timeout: 15000 });
    await scrollIntoView(card, 3);
    await driver.pause(300);
    await card.click();

    const detailTitle = $(byTestId(TEST_IDS.eventDetail.title));
    const navigated = await driver
      .waitUntil(
        async () => {
          const onDetail = await detailTitle.isDisplayed().catch(() => false);
          if (onDetail) {
            return true;
          }
          const cardStillVisible = await card.isDisplayed().catch(() => false);
          return !cardStillVisible;
        },
        { timeout: 3500, interval: 250 }
      )
      .catch(() => false);

    if (!navigated && (await card.isDisplayed().catch(() => false))) {
      await driver.pause(250);
      await card.click();
    }
  }
}
