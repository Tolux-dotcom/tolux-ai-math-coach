import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');

for (const [name, access, permitted] of [
  ['server-authorized administrator', { status: 200, data: { allowed: true, isSubscriber: false, isAdministrator: true } }, true],
  ['subscriber', { status: 200, data: { allowed: true, isSubscriber: true } }, true],
  ['non-200 administrator response', { status: 403, data: { allowed: true, isAdministrator: true } }, false],
  ['denied administrator response', { status: 200, data: { allowed: false, isAdministrator: true } }, false],
  ['string administrator claim', { status: 200, data: { allowed: true, isAdministrator: 'true' } }, false]
]) {
  test(`Full Simulation respects ${name}`, async () => {
    const starts = [];
    const button = {};
    const context = vm.createContext({ accessCheckPending: false,
      modeWrap: { querySelector: () => button }, modeMessage: { innerHTML: '', scrollIntoView() {} },
      verifyFullSimulationAccess: async () => access, startMode: mode => starts.push(mode) });
    vm.runInContext(source.slice(source.indexOf('function setModeButtonPending('), source.indexOf('function renderModeCards(')), context);
    await context.handleModeStart('full');
    assert.deepEqual(starts, permitted ? ['full'] : []);
    assert.equal(button.disabled, false);
    assert.equal(context.accessCheckPending, false);
  });
}
