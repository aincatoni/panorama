import fs from 'node:fs';

export const config = {
  runner: 'local',
  specs: ['./specs/**/*.e2e.ts'],
  exclude: [],
  maxInstances: 1,
  logLevel: 'info',
  bail: 0,
  waitforTimeout: 15000,
  strictSelectors: false,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 180000,
  },
  hostname: '127.0.0.1',
  port: Number(process.env.APPIUM_PORT || 4723),
  path: '/',
  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 18 Pro',
      'appium:platformVersion': process.env.IOS_PLATFORM_VERSION || '27.2',
      'appium:bundleId': 'com.ipss.panorama',
      'appium:noReset': true,
      'appium:newCommandTimeout': 180,
      'appium:autoAcceptAlerts': false,
      'appium:maxTypingFrequency': 30,
    },
  ],
  beforeTest: async () => {
    await driver.terminateApp('com.ipss.panorama').catch(() => {});
    await driver.pause(300);
    await driver.activateApp('com.ipss.panorama');
    await driver.pause(500);
  },
  afterTest: async (
    _test: unknown,
    _context: unknown,
    result: { passed: boolean }
  ) => {
    if (!result.passed) {
      await driver.saveScreenshot('/tmp/panorama-wdio-failure.png').catch(() => {});
      const source = await driver.getPageSource().catch(() => '');
      if (source) {
        fs.writeFileSync('/tmp/panorama-wdio-failure.xml', source, 'utf8');
      }
    }
  },
};
