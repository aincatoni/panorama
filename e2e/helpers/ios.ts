import { execFileSync } from 'node:child_process';
import { byPredicate } from './selectors';

export const APP_BUNDLE_ID = 'com.ipss.panorama';

export async function dismissKeyboard(): Promise<void> {
  const shown = await driver.isKeyboardShown().catch(() => false);
  if (!shown) {
    return;
  }
  await driver
    .execute('mobile: hideKeyboard', {
      keys: ['done', 'Done', 'Listo', 'listo', 'search', 'Search', 'Buscar'],
    })
    .catch(() => {});
  await driver.pause(150);

  if (await driver.isKeyboardShown().catch(() => false)) {
    const headerTitles = [
      '~Nuevo panorama',
      '~Editar panorama',
      '~Panorama',
      '~Crear cuenta',
      '~Explorar panoramas',
    ];
    for (const selector of headerTitles) {
      const el = $(selector);
      if (await el.isDisplayed().catch(() => false)) {
        await el.click().catch(() => {});
        await driver.pause(150);
        break;
      }
    }
  }

  if (await driver.isKeyboardShown().catch(() => false)) {
    await driver.execute('mobile: tap', { x: 200, y: 98 }).catch(() => {});
    await driver.pause(150);
  }
}

export async function scrollIntoView(
  element: ReturnType<typeof $>,
  maxSwipes = 6
): Promise<void> {
  if (await element.isDisplayed().catch(() => false)) {
    return;
  }

  await dismissKeyboard();
  if (await element.isDisplayed().catch(() => false)) {
    return;
  }

  if (await element.isExisting().catch(() => false)) {
    const elementId = await element.elementId;
    if (elementId) {
      await driver.execute('mobile: scrollToElement', { elementId }).catch(() => {});
      await driver.pause(200);
      if (await element.isDisplayed().catch(() => false)) {
        return;
      }
    }
  }

  const scrollViews = await $$(
    byPredicate('type == "XCUIElementTypeScrollView" AND visible == true')
  );
  let verticalScrollId: string | undefined;
  for (const sv of scrollViews) {
    const size = await sv.getSize().catch(() => null);
    if (size && size.height > 200) {
      verticalScrollId = await sv.elementId;
      break;
    }
  }

  for (let i = 0; i < maxSwipes; i += 1) {
    const exists = await element.isExisting().catch(() => false);
    const loc = exists ? await element.getLocation().catch(() => null) : null;
    const direction = loc && loc.y < 140 ? 'down' : 'up';
    await driver
      .execute(
        'mobile: swipe',
        verticalScrollId ? { direction, elementId: verticalScrollId } : { direction }
      )
      .catch(() => {});
    await driver.pause(250);
    if (await element.isDisplayed().catch(() => false)) {
      return;
    }
  }

  await element.waitForDisplayed({ timeout: 5000 });
}

export async function typeText(
  element: ReturnType<typeof $>,
  value: string
): Promise<void> {
  await scrollIntoView(element);
  await element.click();
  await element.clearValue();
  await element.setValue(value);
}

export async function acceptIosPermissionAlert(
  preferredLabels: string[],
  timeoutMs = 4000
): Promise<boolean> {
  const alertShown = await driver
    .waitUntil(
      async () => {
        try {
          await driver.getAlertText();
          return true;
        } catch {
          return false;
        }
      },
      { timeout: timeoutMs, interval: 150 }
    )
    .then(() => true)
    .catch(() => false);

  if (!alertShown) {
    return false;
  }

  const buttons = (await driver
    .execute('mobile: alert', { action: 'getButtons' })
    .catch(() => [])) as string[];

  const match = preferredLabels.find((label) => buttons.includes(label));
  if (match) {
    await driver
      .execute('mobile: alert', { action: 'accept', buttonLabel: match })
      .catch(() => {});
    return true;
  }

  await driver.acceptAlert().catch(() => {});
  return true;
}

export async function tapActionSheetOption(label: string): Promise<void> {
  const escaped = label.replaceAll('"', '\\"');
  const option = $(
    byPredicate(`type == "XCUIElementTypeButton" AND label == "${escaped}"`)
  );
  await option.waitForDisplayed({ timeout: 6000 });
  await option.click();
}

export async function confirmIosAlert(buttonLabel: string): Promise<void> {
  const alertShown = await driver
    .waitUntil(
      async () => {
        try {
          await driver.getAlertText();
          return true;
        } catch {
          return false;
        }
      },
      { timeout: 5000, interval: 150 }
    )
    .then(() => true)
    .catch(() => false);

  if (alertShown) {
    const escaped = buttonLabel.replaceAll('"', '\\"');
    const btn = $(
      byPredicate(`type == "XCUIElementTypeButton" AND label == "${escaped}"`)
    );
    if (await btn.isDisplayed().catch(() => false)) {
      await btn.click();
      return;
    }
    await driver
      .execute('mobile: alert', { action: 'accept', buttonLabel })
      .catch(async () => {
        await driver.acceptAlert().catch(() => {});
      });
  }
}

export async function dismissSavePasswordSheetNow(): Promise<boolean> {
  const notNowBtn = $(
    byPredicate(
      'type == "XCUIElementTypeButton" AND (label == "Ahora no" OR label == "Not Now")'
    )
  );
  if (await notNowBtn.isDisplayed().catch(() => false)) {
    await notNowBtn.click().catch(() => {});
    await driver.pause(250);
    return true;
  }
  return false;
}

export async function dismissSavePasswordSheet(timeoutMs = 2500): Promise<void> {
  const sheet = $(
    byPredicate(
      'type == "XCUIElementTypeSheet" AND (name == "¿Guardar contraseña?" OR name == "Save Password?")'
    )
  );
  const shown = await sheet
    .waitForDisplayed({ timeout: timeoutMs })
    .then(() => true)
    .catch(() => false);
  if (!shown) {
    return;
  }
  await dismissSavePasswordSheetNow();
}

export async function relaunchApp(): Promise<void> {
  await driver.terminateApp(APP_BUNDLE_ID).catch(() => {});
  await driver.pause(500);
  await driver.activateApp(APP_BUNDLE_ID);
  await driver.pause(600);
}

export async function setSimulatedLocation(
  latitude: number,
  longitude: number
): Promise<void> {
  execFileSync('xcrun', ['simctl', 'location', 'booted', 'set', `${latitude},${longitude}`], {
    stdio: 'pipe',
  });
  await driver.setGeoLocation({ latitude, longitude, altitude: 520 }).catch(() => {});
}

export async function setAppearance(mode: 'light' | 'dark'): Promise<void> {
  await driver.execute('mobile: setAppearance', { style: mode }).catch(() => {});
  execFileSync('xcrun', ['simctl', 'ui', 'booted', 'appearance', mode], {
    stdio: 'pipe',
  });
  await driver.pause(500);
}

export function resetPrivacy(service: 'all' | 'location' | 'calendar'): void {
  execFileSync('xcrun', ['simctl', 'privacy', 'booted', 'reset', service, APP_BUNDLE_ID], {
    stdio: 'pipe',
  });
}
