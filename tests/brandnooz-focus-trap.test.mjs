import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import * as focusTrap from '../assets/brandnooz-focus-trap.js';

test('Modul exportiert trapFocusIn und getFocusableElements', () => {
  assert.equal(typeof focusTrap.trapFocusIn, 'function');
  assert.equal(typeof focusTrap.getFocusableElements, 'function');
});

test('trapFocusIn: TypeError bei ungueltigem container', () => {
  assert.throws(() => focusTrap.trapFocusIn(null), TypeError);
  assert.throws(() => focusTrap.trapFocusIn({}), TypeError);
  assert.throws(() => focusTrap.trapFocusIn('not-a-dom-node'), TypeError);
});

test('getFocusableElements: leerer Aufruf ohne container -> []', () => {
  assert.deepEqual(focusTrap.getFocusableElements(null), []);
  assert.deepEqual(focusTrap.getFocusableElements(undefined), []);
});
