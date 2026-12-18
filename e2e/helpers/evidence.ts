import fs from 'node:fs';
import path from 'node:path';

export async function saveEvidenceScreenshot(name: string): Promise<string> {
  const dir = path.resolve(process.cwd(), 'docs', 'evidencias', 'e2e');
  fs.mkdirSync(dir, { recursive: true });
  const targetPath = path.join(dir, `${name}.png`);
  await driver.saveScreenshot(targetPath);
  return targetPath;
}
