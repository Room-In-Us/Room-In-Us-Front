const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const flush = () => new Promise(resolve => setImmediate(resolve));
const plain = value => JSON.parse(JSON.stringify(value));
const detail = (storeId, label = `매장 ${storeId}`) => ({
  storeId, storeName: label, storeAddress: `${label} 주소`,
  storeWebsiteUrl: `https://example.com/${storeId}`, storeContact: '02-1234-5678',
});
const theme = themeId => ({
  themeId, themeName: `테마 ${themeId}`, storeName: '테스트 매장', locationName: '강남',
  awardsYear: null, img: '', satisfactionLevel: null, level: 2, playTime: 60,
  isLiked: false, genreList: null, price: null, maxHeadcount: null,
});
const zone = (zoneId, zoneName) => ({ zoneId, zoneName, storeCount: 3, themeCount: 5 });

// Real API functions run against a deferred in-memory transport. No HTTP is sent.
class MockElement {
  constructor({ left = 0, right = 0, top = 0, bottom = 800, width = right - left, height = bottom - top } = {}) { this.rect = { left, right, top, bottom, width, height }; }
  getBoundingClientRect() { return this.rect; }
}

function mount(kind, { storeId = 1, mobile = false, routeState = null, loggedIn = false, copyFails = false, mapsLoaded = true, navType = 'POP', props = {}, initialAtoms = {} } = {}) {
  const files = {
    store: 'src/features/location/ui/StoreCard.tsx', page: 'src/pages/LocationPage.tsx',
    card: 'src/features/location/ui/LocationContentCard.tsx',
    map: 'src/features/location/ui/GoogleMapComponent.tsx',
  };
  const atoms = {
    locationStoreId: storeId, locationRegionId: 1, stationCardVisible: false, storeCardVisible: false,
    selectedLocationRegionId: null, zoneId: null, zoneName: null, storeCount: null, themeCount: null,
    storePageNumber: 1, storeInfoList: [], centerLatAndLng: { lat: 37, lng: 127 }, zoomLevel: 12,
    storeSortOption: 'RECOMMEND', storeThemeHeadCount: 2, storeThemeSort: 'HIGH_SATISFACTION_LEVEL',
    ...initialAtoms,
  };
  const slots = [], setters = new Map(), requests = [], writes = [], copied = [], timers = [], navigation = [], mutations = [];
  let cursor = 0, pending = [], changed = false, tree;
  const setAtom = (key, value) => {
    const next = typeof value === 'function' ? value(atoms[key]) : value;
    if (!Object.is(next, atoms[key])) changed = true;
    atoms[key] = next; writes.push({ atom: key, value: next });
  };
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
      return [slots[i], value => {
        const next = typeof value === 'function' ? value(slots[i]) : value;
        if (!Object.is(next, slots[i])) changed = true;
        slots[i] = next; writes.push({ state: i, value: next });
      }];
    },
    useRef(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = { current: initial };
      return slots[i];
    },
    useCallback(callback, deps) {
      const i = cursor++;
      if (!slots[i]?.deps || deps.some((value, index) => !Object.is(value, slots[i].deps[index]))) {
        slots[i] = { callback, deps };
      }
      return slots[i].callback;
    },
    useMemo(factory, deps) {
      const i = cursor++;
      if (!slots[i]?.deps || deps.some((value, index) => !Object.is(value, slots[i].deps[index]))) {
        slots[i] = { value: factory(), deps };
      }
      return slots[i].value;
    },
    useEffect(effect, deps) {
      const i = cursor++;
      if (!slots[i]?.deps || deps.some((value, index) => !Object.is(value, slots[i].deps[index]))) {
        const previous = slots[i]; slots[i] = { deps };
        pending.push(() => { previous?.cleanup?.(); slots[i].cleanup = effect(); });
      }
    },
    memo: component => component,
  };
  const api = {
    get(url, options = {}) {
      let resolve, reject;
      const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
      requests.push({ url, params: options.params, resolve: data => resolve({ data }), reject });
      return promise;
    },
  };
  const jsx = (type, props, key) => ({ type, props: props || {}, key });
  const styled = new Proxy(target => () => `styled(${target})`, { get: (_, key) => () => `styled.${String(key)}` });
  const Sheet = Object.assign(() => null, { Container: 'Container', Header: 'Header', Content: 'Content', Backdrop: 'Backdrop' });
  const cache = new Map(), mapLoaderCalls = [], mapIdleHandlers = [];
  // 데스크톱 지도 오버레이: 지역 버튼(0~130) · 구역 목록(130~520) · 매장 목록 카드(520~1070) · 숨은 요소 (#679)
  const mapOverlay = { childNodes: [new MockElement({ left: 0, right: 130 }), new MockElement({ left: 130, right: 520 }), new MockElement({ left: 520, right: 1070 }), new MockElement({ left: 0, right: 2000, width: 0, height: 0 })] };
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const module = { exports: {} };
    const requireModule = id => {
      if (id === 'react') return react;
      if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      if (id === 'styled-components') return { __esModule: true, default: styled };
      if (id === 'recoil') return {
        useRecoilState(key) {
          if (!setters.has(key)) setters.set(key, value => setAtom(key, value));
          return [atoms[key], setters.get(key)];
        },
        useRecoilValue: key => atoms[key],
        useResetRecoilState: key => () => setAtom(key, { centerLatAndLng: { lat: 37.5642135, lng: 127.0016985 }, zoomLevel: 12 }[key]),
      };
      if (id === 'react-router-dom') return {
        useLocation: () => ({ state: routeState }), useNavigationType: () => navType, useNavigate: () => (...args) => navigation.push(args),
      };
      if (id === 'react-modal-sheet') return { Sheet };
      if (id === '@react-google-maps/api') return { useJsApiLoader: options => { mapLoaderCalls.push(options); return { isLoaded: mapsLoaded }; }, GoogleMap: 'GoogleMap', MarkerF: 'Marker', OverlayView: Object.assign(() => null, { OVERLAY_MOUSE_TARGET: 'mouse' }) };
      if (id === 'prop-types') return require('prop-types');
      if (id.includes('locationAtom')) return new Proxy({}, { get: (_, key) => key });
      if (id.includes('app/API')) return { api };
      if (id.includes('useDevice')) return { __esModule: true, default: () => ({ isMobile: mobile }) };
      if (id.includes('useAuthSession')) return { __esModule: true, default: () => loggedIn };
      if (id.includes('themeLikeAPI')) return {
        postThemeLikeAPI: async id => mutations.push(['post', id]), deleteThemeLikeAPI: async id => mutations.push(['delete', id]),
      };
      if (id.endsWith('locationAPI') || id.endsWith('locationThemeAPI') || id.endsWith('OptionList') || id.includes('/utils/')) {
        return load(path.resolve(path.dirname(filename), id + '.ts'));
      }
      if (id.includes('googleMapStyles')) return { googleMapStyles: [] };
      return { __esModule: true, default: id };
    };
    const override = process.env.LOCATION_DETAIL_BASELINE && ['store', 'page'].includes(kind) && filename === path.join(root, files[kind]);
    const sourceFile = override ? path.join(process.env.LOCATION_DETAIL_BASELINE, kind === 'store' ? 'StoreCard.jsx' : 'LocationPage.jsx') : filename;
    const code = ts.transpileModule(fs.readFileSync(sourceFile, 'utf8').replaceAll('import.meta.env.VITE_GOOGLE_MAPS_API_KEY', "'map-key-for-test'"), {
      fileName: sourceFile,
      compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(code, {
      module, exports: module.exports, require: requireModule,
      navigator: { clipboard: { writeText: async value => { if (copyFails) throw Error('clipboard denied'); copied.push(value); } } },
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); }, clearTimeout() {}, console: { log() {}, error() {} },
      window: { google: { maps: {
        Size: function(width, height) { this.width = width; this.height = height; },
        LatLngBounds: function() { this.points = []; this.extend = point => { this.points.push(point); }; },
        event: { addListenerOnce: (target, name, handler) => { mapIdleHandlers.push({ name, handler }); } },
      } } },
      HTMLElement: MockElement,
      document: { querySelector: selector => (selector === '[data-map-overlay]' ? mapOverlay : null) },
    }, { filename: sourceFile });
    cache.set(filename, module.exports); return module.exports;
  }
  const component = load(path.join(root, files[kind])).default;
  const render = () => {
    cursor = 0; pending = []; changed = false; tree = component(props);
    pending.forEach(effect => effect()); return tree;
  };
  const find = predicate => {
    const result = [];
    const visit = node => {
      if (Array.isArray(node)) { node.forEach(visit); return; }
      if (!node || typeof node !== 'object') return;
      if (predicate(node)) result.push(node);
      visit(node.props?.children);
    };
    visit(tree); return result;
  };
  const text = node => {
    if (Array.isArray(node)) return node.map(text).join('');
    if (node == null || typeof node === 'boolean') return '';
    return typeof node === 'object' ? text(node.props?.children) : String(node);
  };
  return {
    atoms, requests, writes, copied, timers, navigation, mutations, render, find, Sheet, mapLoaderCalls, mapIdleHandlers,
    text: () => text(tree),
    info: () => requests.filter(r => r.url.startsWith('stores/')),
    themes: () => requests.filter(r => r.url === 'themes/location'),
    cards: () => find(n => String(n.type).endsWith('/LocationContentCard')),
    copyButtons: () => find(n => Object.hasOwn(n.props, 'aria-disabled')),
    filter: () => find(n => String(n.type).endsWith('/BottomSheet'))[0],
    updateAtoms(values) { Object.entries(values).forEach(([key, value]) => setAtom(key, value)); render(); },
    setMobile(value) { mobile = value; render(); },
    clickText(value) {
      const nodes = find(n => typeof n.props.onClick === 'function' && text(n) === value);
      assert.equal(nodes.length, 1, `Expected one clickable ${value}`); nodes[0].props.onClick(); render();
    },
    async settle() {
      for (let i = 0; i < 15; i++) { await flush(); if (!changed) return; render(); }
      throw Error('Component did not settle');
    },
    unmount() { slots.forEach(slot => slot?.cleanup?.()); },
  };
}

test('normal store requests, filter arguments, reset, empty results and back navigation stay unchanged', async () => {
  for (const mobile of [false, true]) {
    const m = mount('store', { mobile }); m.render();
    assert.equal(m.info()[0].url, 'stores/1/store-info');
    assert.deepEqual(plain(m.themes()[0].params), { storeId: 1, headcount: 2, page: 1, size: 10000, sortOption: 'HIGH_SATISFACTION_LEVEL' });
    m.info()[0].resolve(detail(1)); m.themes()[0].resolve({ contents: [theme(93)] }); await m.settle();
    assert.equal(m.text().includes('매장 1'), true);
    assert.deepEqual(plain(m.cards()[0].props), { data: theme(93), headCount: 2, type: 'location', listName: '지역목록', listPosition: 1 });
    if (mobile) {
      m.filter().props.onApply({ people: 4, sort: 'LOW_PRICE', region: '지역 전체', zones: [] }); m.render();
    } else {
      m.find(n => String(n.type).endsWith('/LocationPeopleFilter'))[0].props.onSelect(4); m.render();
      m.find(n => String(n.type).endsWith('/LocationSortFilter'))[0].props.onSelect('LOW_PRICE'); m.render();
    }
    assert.deepEqual(plain(m.themes().at(-1).params), { storeId: 1, headcount: 4, page: 1, size: 10000, sortOption: 'LOW_PRICE' });
    m.themes().at(-1).resolve({ contents: [] }); await m.settle(); assert.equal(m.cards().length, 0);
    if (mobile) {
      m.filter().props.onReset({ people: 2, sort: 'HIGH_SATISFACTION_LEVEL', region: '지역 전체', zones: [] }); m.render();
      assert.equal(m.themes().at(-1).params.headcount, 2);
    }
    m.clickText('매장 선택으로 돌아가기');
    assert.equal(m.atoms.stationCardVisible, true); assert.equal(m.atoms.storeCardVisible, false); m.unmount();
  }
});

test('normal loaded clipboard values and tooltip timing stay unchanged', async () => {
  const m = mount('store'); m.render(); m.info()[0].resolve(detail(1)); await m.settle();
  const copies = m.find(n => String(n.type).includes('/copyIcon.svg'));
  assert.equal(copies.length, 3);
  copies.forEach(n => n.props.onClick()); await m.settle();
  assert.deepEqual(m.copied, [detail(1).storeAddress, detail(1).storeWebsiteUrl, detail(1).storeContact]);
  assert.deepEqual(m.timers.map(t => t.ms), [1500, 1500, 1500]);
  assert.equal(m.text().includes('주소 복사 완료!'), true);
  m.timers.forEach(t => t.fn()); await m.settle(); assert.equal(m.text().includes('주소 복사 완료!'), false);
});

test('normal clipboard rejection keeps tooltips closed', async () => {
  const m = mount('store', { copyFails: true }); m.render(); m.info()[0].resolve(detail(1)); await m.settle();
  m.find(n => String(n.type).includes('/copyIcon.svg')).forEach(n => n.props.onClick()); await m.settle();
  assert.equal(m.copied.length, 0); assert.equal(m.timers.length, 0); assert.equal(m.text().includes('복사 완료!'), false);
});

test('theme cards use actual themeId keys without changing card data', async () => {
  const m = mount('store'); m.render(); m.themes()[0].resolve({ contents: [theme(93), theme(94)] }); await m.settle();
  assert.deepEqual(m.cards().map(n => n.key), [93, 94]);
});

test('null store ID sends no request and immediately hides old details, themes and copy actions', async () => {
  for (const mobile of [false, true]) {
    const empty = mount('store', { storeId: null, mobile }); empty.render(); await empty.settle();
    assert.equal(empty.requests.length, 0); assert.equal(empty.cards().length, 0);
    assert.equal(empty.copyButtons().every(n => n.props['aria-disabled'] && n.props.onClick === undefined), true);
    const m = mount('store', { mobile }); m.render();
    m.info()[0].resolve(detail(1)); m.themes()[0].resolve({ contents: [theme(93)] }); await m.settle();
    m.updateAtoms({ locationStoreId: null });
    assert.equal(m.text().includes('매장 1'), false); assert.equal(m.cards().length, 0);
    assert.equal(m.copyButtons().every(n => n.props['aria-disabled'] && !n.props.onClick), true);
    await m.settle(); assert.equal(m.requests.length, 2); assert.equal(m.cards().length, 0);
  }
});

test('copy stays disabled during initial loading, store changes and failed detail requests', async () => {
  const m = mount('store'); m.render();
  const disabled = () => assert.equal(m.copyButtons().every(n => n.props['aria-disabled'] && !n.props.onClick), true);
  disabled(); m.info()[0].resolve(detail(1)); await m.settle();
  assert.equal(m.copyButtons().every(n => n.props['aria-disabled'] === false), true);
  m.updateAtoms({ locationStoreId: 2 }); disabled(); await m.settle();
  m.info()[1].reject(Error('detail failure')); await m.settle(); disabled();
  assert.equal(m.text().includes('매장 1'), false); assert.equal(m.copied.length, 0);
});

test('A → B → A ignores obsolete detail and theme responses even for the same store ID', async () => {
  const m = mount('store'); m.render();
  m.updateAtoms({ locationStoreId: 2 }); m.updateAtoms({ locationStoreId: 1 }); await m.settle();
  assert.equal(m.copyButtons().every(n => !n.props.onClick), true);
  m.info()[2].resolve(detail(1, '최신 A')); m.themes()[2].resolve({ contents: [theme(95)] }); await m.settle();
  m.info()[1].resolve(detail(2, '이전 B')); m.info()[0].resolve(detail(1, '이전 A'));
  m.themes()[1].resolve({ contents: [theme(94)] }); m.themes()[0].resolve({ contents: [theme(93)] }); await m.settle();
  assert.equal(m.text().includes('최신 A'), true); assert.equal(m.text().includes('이전'), false);
  assert.deepEqual(m.cards().map(n => n.key), [95]); m.copyButtons()[0].props.onClick(); await m.settle();
  assert.deepEqual(m.copied, ['최신 A 주소']);
});

test('late responses after null selection or unmount cannot restore details or themes', async () => {
  for (const mode of ['null', 'unmount']) {
    const m = mount('store'); m.render();
    if (mode === 'null') { m.updateAtoms({ locationStoreId: null }); await m.settle(); } else m.unmount();
    const count = m.writes.length;
    m.info()[0].resolve(detail(1)); m.themes()[0].resolve({ contents: [theme(93)] }); await m.settle();
    assert.equal(m.writes.length, count); assert.equal(m.cards().length, 0);
  }
});

test('outdated sort/headcount responses cannot replace current results', async () => {
  const m = mount('store', { mobile: true }); m.render();
  m.filter().props.onApply({ people: 4, sort: 'LOW_PRICE', region: '', zones: [] }); m.render();
  m.themes()[1].resolve({ contents: [theme(95)] }); await m.settle();
  m.themes()[0].resolve({ contents: [theme(93)] }); await m.settle();
  assert.deepEqual(m.cards().map(n => n.key), [95]); assert.equal(m.cards()[0].props.headCount, 4);
});

test('normal route entry, zone selection and Recoil ID meanings stay unchanged', async () => {
  for (const mobile of [false, true]) {
    const m = mount('page', { mobile, routeState: { regionId: 2, zoneName: '수원' } }); m.render();
    assert.equal(m.requests[0].url, 'location/regions/2/zones');
    m.requests[0].resolve([zone(17, '수원'), zone(18, '인천')]); await m.settle();
    assert.equal(m.atoms.locationRegionId, 2); assert.equal(m.atoms.selectedLocationRegionId, 2);
    assert.equal(m.atoms.zoneId, 17); assert.equal(m.atoms.zoneName, '수원');
    assert.equal(m.atoms.storePageNumber, 1); assert.equal(m.atoms.stationCardVisible, true);
    assert.equal(m.atoms.storeCount, 3); assert.equal(m.atoms.themeCount, 5);
  }
});

test('region changes clear obsolete zone buttons, ignore late responses and preserve selected detail IDs', async () => {
  const m = mount('page'); m.render(); m.requests[0].resolve([zone(1, '강남')]); await m.settle();
  m.clickText('강남3'); m.clickText('경기/인천'); await m.settle();
  assert.equal(m.text().includes('강남'), false);
  assert.equal(m.atoms.locationRegionId, 2); assert.equal(m.atoms.selectedLocationRegionId, 1); assert.equal(m.atoms.zoneId, 1);
  m.clickText('서울'); m.requests[2].resolve([zone(2, '홍대')]); await m.settle();
  m.requests[1].resolve([zone(17, '수원')]); await m.settle();
  assert.equal(m.text().includes('홍대'), true); assert.equal(m.text().includes('수원'), false);
});

test('unmounted LocationPage ignores its pending zone response', async () => {
  const m = mount('page'); m.render(); m.unmount(); const count = m.writes.length;
  m.requests[0].resolve([zone(1, '강남')]); await m.settle(); assert.equal(m.writes.length, count);
});

test('mobile Sheet keeps snap points, close/backdrop peak and snap-zero behavior', () => {
  const m = mount('page', { mobile: true }); m.render();
  let sheet = m.find(n => n.type === m.Sheet)[0]; const snaps = [];
  assert.deepEqual(plain(sheet.props.snapPoints), [0, 26, 0.5, 1]); assert.equal(sheet.props.initialSnap, 3);
  sheet.props.ref.current = { snapTo: index => snaps.push(index) };
  sheet.props.onClose(); m.find(n => n.type === 'Backdrop')[0].props.onTap(); sheet.props.onSnap(0); m.render();
  assert.deepEqual(snaps, [1, 1, 1]); assert.equal(m.find(n => n.type === 'Backdrop').length, 0);
});

test('map marker selection keeps numeric store ID, coordinates and zoom 18', () => {
  const m = mount('map'); m.atoms.storeInfoList = [{ storeId: 7, storeName: '지도 매장', latitude: 37.5, longitude: 127.1, isAwarded: false }];
  m.render(); m.find(n => n.type === 'Marker')[0].props.onClick();
  assert.equal(m.atoms.locationStoreId, 7); assert.equal(m.atoms.storeCardVisible, true); assert.equal(m.atoms.stationCardVisible, false);
  assert.deepEqual(plain(m.atoms.centerLatAndLng), { lat: 37.5, lng: 127.1 }); assert.equal(m.atoms.zoomLevel, 18);
});

test('#432 map loads its own script and leaves only the map area empty until the script is ready', () => {
  const waiting = mount('map', { mapsLoaded: false }); waiting.render();
  assert.deepEqual(plain(waiting.mapLoaderCalls), [{ googleMapsApiKey: 'map-key-for-test' }]);
  assert.equal(waiting.find(n => n.type === 'GoogleMap').length, 0);
  const ready = mount('map'); ready.render(); assert.equal(ready.find(n => n.type === 'GoogleMap').length, 1);
});

test('location theme card keeps detail navigation, mock likes and logged-out login prompt', async () => {
  for (const loggedIn of [false, true]) {
    const m = mount('card', { loggedIn, props: { data: theme(93), headCount: 2, type: 'location' } }); m.render();
    const clicks = () => m.find(n => typeof n.props.onClick === 'function');
    clicks()[0].props.onClick(); assert.deepEqual(m.navigation, [['/theme/93']]);
    let stopped = false; clicks()[1].props.onClick({ stopPropagation() { stopped = true; } }); m.render(); assert.equal(stopped, true);
    if (loggedIn) {
      // 요청 중 연타는 무시하고, 끝난 뒤 누르면 해제 요청 (#613)
      assert.deepEqual(m.mutations, [['post', 93]]); clicks()[1].props.onClick({ stopPropagation() {} });
      assert.deepEqual(m.mutations, [['post', 93]]);
      await m.settle(); clicks()[1].props.onClick({ stopPropagation() {} });
      assert.deepEqual(m.mutations, [['post', 93], ['delete', 93]]);
    } else {
      assert.equal(m.mutations.length, 0); assert.equal(m.find(n => n.props.message?.includes('로그인 후'))[0].props.isOpen, true);
    }
  }
});

test('#463 store info without homepage or contact shows "-" with no copy icon or link', async () => {
  const m = mount('store'); m.render();
  m.info()[0].resolve({ ...detail(1), storeWebsiteUrl: null, storeContact: '  ' }); await m.settle();
  const copies = m.find(n => String(n.type).includes('/copyIcon.svg'));
  assert.equal(copies.length, 1); copies[0].props.onClick(); await m.settle();
  assert.deepEqual(m.copied, [detail(1).storeAddress]);
  const texts = m.find(n => Object.hasOwn(n.props, 'rel'));
  assert.equal(texts[0].props.href, undefined); assert.equal(texts[0].props.children, '-');
  assert.equal(m.text().includes('null'), false);
});

test('#463 store theme headcount and sort live in Recoil so they survive theme detail and back', async () => {
  const m = mount('store'); m.render();
  m.find(n => String(n.type).endsWith('/LocationPeopleFilter'))[0].props.onSelect(4); m.render();
  m.find(n => String(n.type).endsWith('/LocationSortFilter'))[0].props.onSelect('LOW_PRICE'); m.render();
  assert.equal(m.atoms.storeThemeHeadCount, 4); assert.equal(m.atoms.storeThemeSort, 'LOW_PRICE'); m.unmount();
  const back = mount('store', { initialAtoms: { storeThemeHeadCount: 4, storeThemeSort: 'LOW_PRICE' } }); back.render();
  assert.deepEqual(plain(back.themes()[0].params), { storeId: 1, headcount: 4, page: 1, size: 10000, sortOption: 'LOW_PRICE' });
  assert.equal(back.find(n => String(n.type).endsWith('/LocationPeopleFilter'))[0].props.selected, 4);
});

test('#463 location theme card shows per-person price for 2+ people and 혼방가 for 1 person like ContentCard', () => {
  const price = (headCount, value) => {
    const m = mount('card', { props: { data: { ...theme(93), price: value, maxHeadcount: 6 }, headCount, type: 'location' } }); m.render();
    return (m.text().replace(/\s+/g, ' ').match(/(?:혼방가)?₩.*$/) || [''])[0].trim();
  };
  assert.equal(price(4, 100000), '₩ 100,000 (1인 ₩ 25,000)');
  assert.equal(price(1, 20000), '혼방가₩ 20,000');
});

test('#489 store passes per-person API price as headcount total like level/genre lists', async () => {
  const m = mount('store', { initialAtoms: { storeThemeHeadCount: 4 } }); m.render();
  m.info()[0].resolve(detail(1)); m.themes()[0].resolve({ contents: [{ ...theme(93), price: 25000, maxHeadcount: 6 }, theme(94)] }); await m.settle();
  assert.deepEqual(m.cards().map(n => n.props.data.price), [100000, null]);
});

test('#489 route entry state is cleared once so back from theme detail keeps the selected store', async () => {
  const m = mount('page', { routeState: { regionId: 2, zoneName: '수원' } }); m.render(); await m.settle();
  // 목 라우터는 state가 그대로라 다시 호출될 수 있음. 호출은 모두 같은 자리 replace + state 제거여야 함
  assert.ok(m.navigation.length > 0);
  for (const call of m.navigation) assert.deepEqual(plain(call), ['.', { replace: true, state: null }]);
  const plainEntry = mount('page'); plainEntry.render(); await plainEntry.settle();
  assert.deepEqual(plainEntry.navigation, []);
});

test('#535 switching store hides the previous store themes before and after a failed theme response', async () => {
  const m = mount('store'); m.render();
  m.info()[0].resolve(detail(1)); m.themes()[0].resolve({ contents: [theme(1), theme(2)] }); await m.settle();
  assert.equal(m.cards().length, 2); assert.equal(m.text().includes('테마 목록 (2)'), true);
  m.updateAtoms({ locationStoreId: 2 });
  assert.equal(m.cards().length, 0); assert.equal(m.text().includes('테마 목록 ('), false); // #611 응답 전엔 (0)으로 단정하지 않음
  m.themes().at(-1).reject(Error('Local mock failure')); await m.settle();
  assert.equal(m.cards().length, 0); assert.equal(m.text().includes('테마 목록 ('), false);
  m.updateAtoms({ locationStoreId: 3 }); m.themes().at(-1).resolve({ contents: [theme(3)] }); await m.settle();
  assert.deepEqual(m.cards().map(n => n.props.data.themeId), [3]);
});

test('#535 mobile map pin opens a collapsed sheet to half, leaves half/full as is', () => {
  const m = mount('page', { mobile: true }); m.render();
  const sheet = () => m.find(n => n.type === m.Sheet)[0]; const snaps = [];
  sheet().props.ref.current = { snapTo: index => snaps.push(index) };
  const map = () => m.find(n => String(n.type).endsWith('/GoogleMapComponent'))[0];
  sheet().props.onSnap(1); m.render(); map().props.onStoreSelect();
  sheet().props.onSnap(2); m.render(); map().props.onStoreSelect();
  sheet().props.onSnap(3); m.render(); map().props.onStoreSelect();
  assert.deepEqual(snaps, [2]);
});

test('#535 mobile/PC switch resets the store page to 1, first render keeps the restored page', async () => {
  const m = mount('page', { initialAtoms: { storePageNumber: 5 } }); m.render(); await m.settle();
  assert.equal(m.atoms.storePageNumber, 5);
  m.setMobile(true); await m.settle();
  assert.equal(m.atoms.storePageNumber, 1);
});

test('#535 map re-applies zoom on every zone/store selection even when the zoom number is unchanged', () => {
  const m = mount('map'); m.atoms.storeInfoList = [{ storeId: 7, storeName: '지도 매장', latitude: 37.5, longitude: 127.1, isAwarded: false }];
  m.render(); const zooms = [];
  m.find(n => n.type === 'GoogleMap')[0].props.onLoad(mockMap({ setZoom: z => zooms.push(z) })); m.render();
  m.find(n => n.type === 'Marker')[0].props.onClick(); m.render();
  m.find(n => n.type === 'Marker')[0].props.onClick(); m.render();
  assert.deepEqual(zooms, [12, 18, 18]);
});

test('#553 #557 new entry closes the open store/zone card and offers a resume toast; back (POP) keeps it', async () => {
  const open = { centerLatAndLng: { lat: 37.55, lng: 126.92 }, zoomLevel: 18, storeCardVisible: true, locationStoreId: 5, zoneName: '홍대', storeInfoList: [{ storeId: 5, storeName: '홍대 1호점' }] };
  const back = mount('page', { initialAtoms: open }); back.render(); await back.settle();
  assert.equal(back.atoms.storeCardVisible, true); assert.equal(back.text().includes('보던 중이었어요'), false);

  const m = mount('page', { navType: 'PUSH', initialAtoms: open }); m.render(); await m.settle();
  assert.equal(m.atoms.storeCardVisible, false); assert.equal(m.atoms.stationCardVisible, false);
  assert.equal(m.text().includes('홍대 1호점 보던 중이었어요'), true);
  assert.deepEqual(plain(m.atoms.centerLatAndLng), { lat: 37.5642135, lng: 127.0016985 }); assert.equal(m.atoms.zoomLevel, 12); // #557
  assert.deepEqual(plain(back.atoms.centerLatAndLng), { lat: 37.55, lng: 126.92 }); assert.equal(back.atoms.zoomLevel, 18);
  m.clickText('바로가기'); await m.settle();
  assert.equal(m.atoms.storeCardVisible, true); assert.equal(m.text().includes('보던 중이었어요'), false);
  assert.deepEqual(plain(m.atoms.centerLatAndLng), { lat: 37.55, lng: 126.92 }); assert.equal(m.atoms.zoomLevel, 18);

  const zoneOnly = mount('page', { navType: 'PUSH', initialAtoms: { stationCardVisible: true, zoneName: '강남' } }); zoneOnly.render(); await zoneOnly.settle();
  assert.equal(zoneOnly.atoms.stationCardVisible, false); assert.equal(zoneOnly.text().includes('강남 보던 중이었어요'), true);
  assert.ok(zoneOnly.timers.some(t => t.ms === 5000));
  zoneOnly.timers.filter(t => t.ms === 5000).forEach(t => t.fn()); await zoneOnly.settle();
  assert.equal(zoneOnly.text().includes('보던 중이었어요'), false);

  const fromMain = mount('page', { navType: 'PUSH', routeState: { regionId: 1, zoneName: '강남' }, initialAtoms: open }); fromMain.render(); await fromMain.settle();
  assert.equal(fromMain.text().includes('보던 중이었어요'), false);
});

test('#602 같은 구역을 다시 고르면 저장해 둔 구역 화면(중심·줌)으로 되돌리고, 다른 구역엔 쓰지 않는다', async () => {
  const storeView = { centerLatAndLng: { lat: 40, lng: 130 }, zoomLevel: 18, zoneId: 1 };
  const same = mount('page', { initialAtoms: { ...storeView, zoneMapView: { zoneId: 1, regionId: 1, lat: 37.5, lng: 127.1, zoom: 16 } } });
  same.render(); same.requests[0].resolve([zone(1, '강남')]); await same.settle();
  same.clickText('강남3');
  assert.deepEqual(plain(same.atoms.centerLatAndLng), { lat: 37.5, lng: 127.1 });
  assert.equal(same.atoms.zoomLevel, 16);

  const other = mount('page', { initialAtoms: { ...storeView, zoneMapView: { zoneId: 2, regionId: 1, lat: 37.5, lng: 127.1, zoom: 16 } } });
  other.render(); other.requests[0].resolve([zone(1, '강남')]); await other.settle();
  other.clickText('강남3');
  assert.deepEqual(plain(other.atoms.centerLatAndLng), { lat: 40, lng: 130 });
  assert.equal(other.atoms.zoomLevel, 18);
});

test('#671 rerenders keep the same map center/options objects; only a zone/store selection passes a new center', () => {
  const m = mount('map'); m.atoms.storeInfoList = [{ storeId: 7, storeName: '지도 매장', latitude: 37.5, longitude: 127.1, isAwarded: false }];
  m.render(); const gmap = () => m.find(n => n.type === 'GoogleMap')[0].props;
  const first = gmap();
  m.render(); // 시트·구역 목록 접고 펴기처럼 선택 없이 다시 그려짐
  assert.equal(gmap().center, first.center); assert.equal(gmap().options, first.options);
  m.find(n => n.type === 'Marker')[0].props.onClick(); m.render();
  const selected = gmap().center; assert.notEqual(selected, first.center); assert.deepEqual(plain(selected), { lat: 37.5, lng: 127.1 });
  m.render(); assert.equal(gmap().center, selected);
  m.find(n => n.type === 'Marker')[0].props.onClick(); m.render(); // 손으로 옮긴 뒤 같은 매장을 다시 골라도 다시 이동
  assert.notEqual(gmap().center, selected);
});


// fitBounds 호출과 패딩을 기록하는 지도 객체 (#679)
function mockMap(overrides = {}) {
  const calls = { fitBounds: [], setZoom: [] };
  return Object.assign({
    calls, zoom: 14,
    getDiv: () => new MockElement({ left: 0, right: 2000, top: 0, bottom: 1000 }),
    fitBounds(bounds, padding) { calls.fitBounds.push({ points: bounds.points.map(p => ({ ...p })), padding }); },
    getZoom() { return this.zoom; },
    setZoom(z) { calls.setZoom.push(z); },
  }, overrides);
}

test('#679 map frames the current page stores (not the zone-wide average), leaves the left overlay or bottom sheet clear and caps zoom at 16', () => {
  const page1 = [{ storeId: 1, storeName: '부평', latitude: 37.4929, longitude: 126.7224 }, { storeId: 2, storeName: '송도', latitude: 37.3787, longitude: 126.6628 }];
  const page3 = [{ storeId: 3, storeName: '구월', latitude: 37.4442, longitude: 126.7028 }, { storeId: 4, storeName: '부평2', latitude: 37.4919, longitude: 126.7228 }];
  const m = mount('map'); m.atoms.storeInfoList = page1; m.render();
  const map = mockMap(); m.find(n => n.type === 'GoogleMap')[0].props.onLoad(map); m.render();
  assert.equal(map.calls.fitBounds.length, 1);
  assert.deepEqual(map.calls.fitBounds[0].points, page1.map(({ latitude: lat, longitude: lng }) => ({ lat, lng })));
  assert.deepEqual(plain(map.calls.fitBounds[0].padding), { top: 48, right: 48, bottom: 48, left: 1070 + 48 });

  m.render(); assert.equal(map.calls.fitBounds.length, 1); // 시트·목록 접고 펴기 같은 재렌더로는 다시 맞추지 않음 (#671)
  m.atoms.storeInfoList = page3; m.render(); // 페이지 이동
  assert.equal(map.calls.fitBounds.length, 2); assert.deepEqual(map.calls.fitBounds[1].points.map(p => p.lat), [37.4442, 37.4919]);
  m.atoms.storeInfoList = []; m.render(); assert.equal(map.calls.fitBounds.length, 2); // 비울 때는 그대로

  map.zoom = 19; m.mapIdleHandlers.at(-1).handler(); assert.deepEqual(map.calls.setZoom.slice(-1), [16]);
  const before = map.calls.setZoom.length; map.zoom = 15; m.mapIdleHandlers.at(-1).handler(); assert.equal(map.calls.setZoom.length, before);

  const mobile = mount('map', { mobile: true }); mobile.atoms.storeInfoList = page1; mobile.render();
  const mobileMap = mockMap(); mobile.find(n => n.type === 'GoogleMap')[0].props.onLoad(mobileMap); mobile.render();
  assert.deepEqual(plain(mobileMap.calls.fitBounds[0].padding), { top: 48, right: 48, left: 48, bottom: 500 });
});
