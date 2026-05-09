import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import * as toastModule from '../assets/brandnooz-toast.js';

test('Modul exportiert showToast und clearToasts', () => {
  assert.equal(typeof toastModule.showToast, 'function');
  assert.equal(typeof toastModule.clearToasts, 'function');
});

test('showToast: TypeError bei nicht-String message', () => {
  assert.throws(() => toastModule.showToast(123, { document: makeMockDoc() }), TypeError);
  assert.throws(() => toastModule.showToast(null, { document: makeMockDoc() }), TypeError);
});

test('showToast: TypeError bei unbekannter variant', () => {
  assert.throws(
    () =>
      toastModule.showToast('hello', {
        variant: 'rainbow',
        document: makeMockDoc(),
      }),
    TypeError,
  );
});

test('showToast: ohne Document und ohne window -> Error', () => {
  assert.throws(() => toastModule.showToast('hello', { document: null }), /Document/);
});

test('showToast: rendert Text als textContent und gibt dismiss zurueck', () => {
  const doc = makeMockDoc();
  const dismiss = toastModule.showToast('Artikel hinzugefuegt', {
    document: doc,
    durationMs: 0, // kein Auto-Dismiss
  });
  assert.equal(typeof dismiss, 'function');
  const container = doc.getElementById('brandnooz-toast-container');
  assert.ok(container);
  const text = container.firstChild.querySelector('.brandnooz-toast__text');
  assert.equal(text.textContent, 'Artikel hinzugefuegt');

  // dismiss entfernt den Toast
  dismiss();
  assert.equal(container.firstChild, null);
});

test('showToast: warning/error setzen role=alert + aria-live=assertive', () => {
  const doc = makeMockDoc();
  toastModule.showToast('Warnung', { variant: 'warning', durationMs: 0, document: doc });
  const toast = doc.getElementById('brandnooz-toast-container').firstChild;
  assert.equal(toast.getAttribute('role'), 'alert');
  assert.equal(toast.getAttribute('aria-live'), 'assertive');
});

test('showToast: success/info setzen role=status + aria-live=polite', () => {
  const doc = makeMockDoc();
  toastModule.showToast('Erfolg', { variant: 'success', durationMs: 0, document: doc });
  const toast = doc.getElementById('brandnooz-toast-container').firstChild;
  assert.equal(toast.getAttribute('role'), 'status');
  assert.equal(toast.getAttribute('aria-live'), 'polite');
});

test('clearToasts: entfernt alle Eintraege', () => {
  const doc = makeMockDoc();
  toastModule.showToast('Eins', { document: doc, durationMs: 0 });
  toastModule.showToast('Zwei', { document: doc, durationMs: 0 });
  const container = doc.getElementById('brandnooz-toast-container');
  assert.equal(container.children.length, 2);
  toastModule.clearToasts(doc);
  assert.equal(container.children.length, 0);
});

// === Minimaler DOM-Mock fuer Tests ohne jsdom ===
function makeMockDoc() {
  function makeNode(tagName) {
    const node = {
      tagName: tagName.toUpperCase(),
      attributes: {},
      _children: [],
      _listeners: {},
      get firstChild() { return this._children[0] || null; },
      get children() { return this._children; },
      classList: {
        _classes: new Set(),
        add(c) { this._classes.add(c); },
        remove(c) { this._classes.delete(c); },
      },
      setAttribute(k, v) { this.attributes[k] = v; },
      getAttribute(k) { return this.attributes[k]; },
      hasAttribute(k) { return k in this.attributes; },
      addEventListener(type, fn) {
        this._listeners[type] = this._listeners[type] || [];
        this._listeners[type].push(fn);
      },
      removeEventListener(type, fn) {
        if (!this._listeners[type]) return;
        this._listeners[type] = this._listeners[type].filter((h) => h !== fn);
      },
      appendChild(child) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = this;
        this._children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this._children.indexOf(child);
        if (idx >= 0) this._children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      querySelector(sel) {
        // sehr primitiv: matched ".class" by class + tag
        if (sel.startsWith('.')) {
          const cls = sel.slice(1);
          for (const c of this._children) {
            if (c.className && c.className.includes(cls)) return c;
            const inner = c.querySelector ? c.querySelector(sel) : null;
            if (inner) return inner;
          }
        }
        return null;
      },
    };
    let _className = '';
    Object.defineProperty(node, 'className', {
      get() { return _className; },
      set(v) { _className = v; },
    });
    let _textContent = '';
    Object.defineProperty(node, 'textContent', {
      get() { return _textContent; },
      set(v) { _textContent = String(v); },
    });
    return node;
  }
  const body = makeNode('body');
  return {
    body,
    _idMap: {},
    createElement(tag) { return makeNode(tag); },
    getElementById(id) {
      function find(node) {
        if (node.id === id) return node;
        for (const c of node._children || []) {
          const r = find(c);
          if (r) return r;
        }
        return null;
      }
      return find(body);
    },
  };
}
