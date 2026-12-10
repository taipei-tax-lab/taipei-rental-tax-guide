import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const analyticsSrc = fs.readFileSync(new URL('../assets/js/analytics.js', import.meta.url), 'utf8');
const rulesSrc = fs.readFileSync(new URL('../assets/js/guide-rules.js', import.meta.url), 'utf8');
const uiSrc = fs.readFileSync(new URL('../assets/js/guide-ui.js', import.meta.url), 'utf8');

function makeNode(tag, attrs = {}) {
  const listeners = {};
  const attributes = {...attrs};
  const dataset = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      dataset[camel] = String(v);
    }
  }
  const classSet = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
  const children = [];
  let node;
  node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    href: attrs.href || '',
    hash: attrs.href && attrs.href.startsWith('#') ? attrs.href : '',
    value: attrs.value || '',
    hidden: false,
    open: false,
    textContent: attrs.text || '',
    selectedOptions: [{textContent: attrs.text || '方案'}],
    dataset,
    style: {setProperty() {}, order: ''},
    classList: {
      add: c => classSet.add(c),
      toggle: (c, force) => { if (force === undefined) { classSet.has(c) ? classSet.delete(c) : classSet.add(c); } else if (force) classSet.add(c); else classSet.delete(c); },
      contains: c => classSet.has(c)
    },
    children,
    parentNode: null,
    append(...items) {
      for (const item of items) {
        if (typeof item === 'object' && item) { item.parentNode = node; children.push(item); }
      }
    },
    before() {},
    after() {},
    replaceChildren() { children.length = 0; },
    insertBefore(item) { if (typeof item === 'object' && item) { item.parentNode = node; children.push(item); } },
    setAttribute(k, v) { attributes[k] = String(v); },
    getAttribute(k) { return k in attributes ? attributes[k] : null; },
    removeAttribute(k) { delete attributes[k]; },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    dispatch(type, event = {}) {
      const ev = {target: node, defaultPrevented: false, button: 0, preventDefault() { this.defaultPrevented = true; }, ...event};
      for (const fn of listeners[type] || []) fn(ev);
      let cur = node.parentNode;
      while (cur) { cur.dispatchSelf(type, ev); cur = cur.parentNode; }
      return ev;
    },
    dispatchSelf(type, ev) { for (const fn of listeners[type] || []) fn(ev); },
    matches(sel) {
      return sel.split(',').some(s => {
        s = s.trim();
        if (s === '[data-audience]') return 'audience' in dataset;
        if (s === '[data-entry-page]') return 'entryPage' in dataset;
        return false;
      });
    },
    closest(sel) {
      let cur = node;
      while (cur) {
        if (sel === '[data-audience]' && 'audience' in cur.dataset) return cur;
        if (sel === '.v2-plan-card' && cur.classList.contains('v2-plan-card')) return cur;
        if (sel === 'a[data-service-entry]' && cur.tagName === 'A' && 'serviceEntry' in cur.dataset) return cur;
        if (sel === 'a[data-form][data-form-type][data-file-format]' && cur.tagName === 'A' && 'form' in cur.dataset && 'formType' in cur.dataset && 'fileFormat' in cur.dataset) return cur;
        if (sel === '.v2-audience [data-entry-page="direct-apply"]' && cur.dataset.entryPage === 'direct-apply' && cur.parentNode?.classList.contains('v2-audience')) return cur;
        if (sel === '.v2-audience [data-entry-page="operation-guide"]' && cur.dataset.entryPage === 'operation-guide' && cur.parentNode?.classList.contains('v2-audience')) return cur;
        if (sel === 'a[href^="#"]' && cur.tagName === 'A' && (cur.getAttribute('href') || '').startsWith('#')) return cur;
        if (sel === '[data-audience-panel]' && 'audiencePanel' in cur.dataset) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = n => {
        for (const c of n.children) {
          if (sel === '[data-font-step]' && 'fontStep' in c.dataset) out.push(c);
          else if (sel === '[data-page]' && 'page' in c.dataset) out.push(c);
          else if (sel === '[data-entry-shell]' && 'entryShell' in c.dataset) out.push(c);
          else if (sel === '[data-audience-panel]' && 'audiencePanel' in c.dataset) out.push(c);
          else if (sel === '[data-audience]' && 'audience' in c.dataset) out.push(c);
          else if (sel === '[data-audience], [data-entry-page]' && ('audience' in c.dataset || 'entryPage' in c.dataset)) out.push(c);
          else if (sel === '.v2-plan-card' && c.classList.contains('v2-plan-card')) out.push(c);
          else if (sel === 'select' && c.tagName === 'SELECT') out.push(c);
          else if (sel === '[data-compare-plan]' && 'comparePlan' in c.dataset) out.push(c);
          else if (sel === '[data-print]' && 'print' in c.dataset) out.push(c);
          else if (sel === 'details' && c.tagName === 'DETAILS') out.push(c);
          else if (sel === 'h1, h2' && (c.tagName === 'H1' || c.tagName === 'H2')) out.push(c);
          else if (sel === '.v2-font-controls' && c.classList.contains('v2-font-controls')) out.push(c);
          else if (sel === 'output' && c.tagName === 'OUTPUT') out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect() { return {top: 0, bottom: 100}; },
    getClientRects() { return [{}]; }
  };
  return node;
}

function setupUi({initialHash = '', savedFontSize = null, gtag} = {}) {
  const site = makeNode('div', {class: 'v2-site'});
  const fontControls = makeNode('div', {class: 'v2-font-controls'});
  const fontOutput = makeNode('output', {id: 'font-size-status', text: '100%'});
  const btnDec = makeNode('button', {'data-font-step': '-1'});
  const btnReset = makeNode('button', {'data-font-step': '0'});
  const btnInc = makeNode('button', {'data-font-step': '1'});
  fontControls.append(fontOutput, btnDec, btnReset, btnInc);

  const entryShell = makeNode('section', {id: 'top', 'data-entry-shell': ''});
  const audienceBox = makeNode('div', {class: 'v2-audience'});
  const ownerEntry = makeNode('a', {href: '#owners', 'data-audience': 'owner'});
  const directApplyEntry = makeNode('a', {href: '#direct-apply', 'data-entry-page': 'direct-apply'});
  const opGuideEntry = makeNode('a', {href: '#operation-guide', 'data-entry-page': 'operation-guide'});
  audienceBox.append(ownerEntry, directApplyEntry, opGuideEntry);
  entryShell.append(audienceBox);

  const homePage = makeNode('div', {'data-page': 'home'});
  const homeTitle = makeNode('h1', {id: 'home-title', text: '首頁'});
  const ownerSection = makeNode('section', {id: 'owners', 'data-audience-panel': 'owner'});
  const ownerTitle = makeNode('h2', {id: 'owner-title', text: '屋主'});
  const guideStage = makeNode('div', {id: 'guide-stage'});
  const guide = makeNode('details', {id: 'guide'});
  const compareEntry = makeNode('a', {href: '#comparison', class: 'v2-button'});
  ownerSection.append(ownerTitle, guide, compareEntry);
  homePage.append(homeTitle, ownerSection);

  const directApplyPage = makeNode('section', {id: 'direct-apply', 'data-page': 'direct-apply'});
  directApplyPage.append(makeNode('h2', {id: 'direct-apply-title', text: '直接申請'}));
  const formSpecs = [
    ['house_use_change', 'blank', 'odt'],
    ['house_use_change', 'blank', 'pdf'],
    ['house_use_change', 'example', 'pdf'],
    ['rental_tax_reduction', 'blank', 'odt'],
    ['rental_tax_reduction', 'blank', 'pdf'],
    ['rental_tax_reduction', 'example', 'pdf']
  ];
  const formLinks = formSpecs.map(([form, formType, fileFormat]) => {
    const a = makeNode('a', {href: `./assets/forms/${form}.${fileFormat}`, 'data-form': form, 'data-form-type': formType, 'data-file-format': fileFormat});
    directApplyPage.append(a);
    return a;
  });

  const opGuidePage = makeNode('section', {id: 'operation-guide', 'data-page': 'operation-guide'});
  opGuidePage.append(makeNode('h2', {id: 'operation-guide-title', text: '操作說明'}));

  const comparisonPage = makeNode('section', {id: 'comparison', 'data-page': 'comparison'});
  comparisonPage.append(makeNode('h1', {id: 'comparison-title', text: '比較'}));
  const compareControls = makeNode('fieldset', {class: 'v2-compare-controls'});
  const sel0 = makeNode('select', {value: 'ordinary'});
  const sel1 = makeNode('select', {value: 'public'});
  compareControls.append(sel0, sel1);
  const compareStatus = makeNode('p', {id: 'compare-status'});
  const card0 = makeNode('article', {'data-compare-plan': 'ordinary'});
  const card1 = makeNode('article', {'data-compare-plan': 'public'});
  comparisonPage.append(compareControls, compareStatus, card0, card1);

  const helperButton = makeNode('button', {id: 'open-helper'});
  const helperStatus = makeNode('p', {id: 'helper-status'});
  const inlineSlot = makeNode('div', {id: 'inline-plan-slot'});
  site.append(fontControls, entryShell, homePage, directApplyPage, opGuidePage, comparisonPage, helperButton, helperStatus, inlineSlot);

  const byId = new Map([
    ['font-size-status', fontOutput], ['guide-stage', guideStage], ['guide', guide],
    ['home-title', homeTitle], ['owner-title', ownerTitle], ['owners', ownerSection],
    ['direct-apply', directApplyPage], ['operation-guide', opGuidePage], ['comparison', comparisonPage],
    ['compare-status', compareStatus], ['open-helper', helperButton], ['helper-status', helperStatus],
    ['inline-plan-slot', inlineSlot]
  ]);

  const docListeners = {};
  const winListeners = {};
  const storage = new Map();
  if (savedFontSize !== null) storage.set('rental-guide-font-size', String(savedFontSize));

  const document = {
    title: '出租房屋租稅優惠專區',
    readyState: 'complete',
    scrollingElement: {scrollHeight: 2000},
    documentElement: {clientHeight: 900},
    querySelector: sel => sel === '.v2-site' ? site : (sel === '.v2-compare-controls' ? compareControls : null),
    querySelectorAll: sel => site.querySelectorAll(sel),
    getElementById: id => byId.get(id) || null,
    createElement: tag => makeNode(tag),
    createTextNode: text => makeNode('text', {text}),
    createComment: () => makeNode('comment'),
    addEventListener: (t, fn) => { (docListeners[t] ||= []).push(fn); }
  };
  const window = {
    location: {href: 'https://taipei-tax-lab.github.io/taipei-rental-tax-guide/' + initialHash, hash: initialHash},
    gtag,
    scrollY: 0,
    innerHeight: 900,
    history: {state: null, replaceState(s) { this.state = s; }, pushState(s, _, h) { this.state = s; window.location.hash = h; }},
    localStorage: {getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v)},
    matchMedia: () => ({matches: false, addEventListener() {}}),
    requestAnimationFrame: fn => fn(),
    scrollTo() {},
    addEventListener: (t, fn) => { (winListeners[t] ||= []).push(fn); }
  };
  window.window = window;

  const ctx = {window, document, history: window.history, location: window.location, localStorage: window.localStorage, requestAnimationFrame: window.requestAnimationFrame, URL, Number, Array, Map, Set, Math, Object, JSON};
  vm.runInNewContext(analyticsSrc, ctx);
  vm.runInNewContext(rulesSrc, ctx);
  vm.runInNewContext(uiSrc, ctx);

  return {btnDec, btnReset, btnInc, fontOutput, opGuideEntry, compareEntry, formLinks, winListeners, window};
}

test('font_size_change emits only on actual user change and never on init, restore, or limits', () => {
  const calls = [];
  const ui = setupUi({savedFontSize: 150, gtag: (...args) => calls.push(args)});
  assert.equal(ui.fontOutput.textContent, '150%');
  assert.equal(calls.length, 0);

  ui.btnInc.dispatch('click');
  assert.equal(calls.length, 0);

  ui.btnReset.dispatch('click');
  ui.btnReset.dispatch('click');
  ui.btnDec.dispatch('click');
  ui.btnDec.dispatch('click');
  ui.btnInc.dispatch('click');
  ui.btnInc.dispatch('click');
  ui.btnInc.dispatch('click');

  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['event', 'font_size_change', {font_size: 100}],
    ['event', 'font_size_change', {font_size: 90}],
    ['event', 'font_size_change', {font_size: 100}],
    ['event', 'font_size_change', {font_size: 125}],
    ['event', 'font_size_change', {font_size: 150}]
  ]);
});

test('operation_guide_open, comparison_open, and application_form_click emit on user click and skip deep-link/history', () => {
  const calls = [];
  const ui = setupUi({initialHash: '#operation-guide', gtag: (...args) => calls.push(args)});
  assert.equal(calls.length, 0);

  for (const fn of ui.winListeners.popstate || []) fn({state: {rentalEntry: '#comparison'}});
  for (const fn of ui.winListeners.hashchange || []) fn();
  assert.equal(calls.length, 0);

  ui.opGuideEntry.dispatch('click');
  ui.compareEntry.dispatch('click');
  for (const link of ui.formLinks) link.dispatch('click');

  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['event', 'operation_guide_open', {}],
    ['event', 'comparison_open', {}],
    ['event', 'application_form_click', {form_id: 'house_use_change', form_type: 'blank', file_format: 'odt'}],
    ['event', 'application_form_click', {form_id: 'house_use_change', form_type: 'blank', file_format: 'pdf'}],
    ['event', 'application_form_click', {form_id: 'house_use_change', form_type: 'example', file_format: 'pdf'}],
    ['event', 'application_form_click', {form_id: 'rental_tax_reduction', form_type: 'blank', file_format: 'odt'}],
    ['event', 'application_form_click', {form_id: 'rental_tax_reduction', form_type: 'blank', file_format: 'pdf'}],
    ['event', 'application_form_click', {form_id: 'rental_tax_reduction', form_type: 'example', file_format: 'pdf'}]
  ]);
});

test('UI remains functional when gtag is missing or throws', () => {
  for (const gtag of [undefined, () => { throw new Error('blocked'); }]) {
    const ui = setupUi({gtag});
    ui.btnInc.dispatch('click');
    assert.equal(ui.fontOutput.textContent, '125%');
    ui.opGuideEntry.dispatch('click');
    assert.equal(ui.window.location.hash, '#operation-guide');
    ui.compareEntry.dispatch('click');
    for (const link of ui.formLinks) link.dispatch('click');
  }
});
