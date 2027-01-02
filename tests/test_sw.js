import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

/* Evaluates sw.js with mocked Cache Storage / fetch. */
const swSource = fs.readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'sw.js'), 'utf8');

function loadSW({ precacheFailures = new Set(), cached = new Map(), network } = {}) {
    const handlers = {};
    const cacheStore = new Map(cached);
    const cache = {
        // Spec behaviour: addAll is atomic and rejects if any fetch fails.
        addAll: async (urls) => {
            for (const u of urls) if (precacheFailures.has(u)) throw new Error('404 ' + u);
            for (const u of urls) cacheStore.set(u, { url: u, body: 'precached' });
        },
        add: async (u) => {
            if (precacheFailures.has(u)) throw new Error('404 ' + u);
            cacheStore.set(u, { url: u, body: 'precached' });
        },
        put: async (req, res) =>
            cacheStore.set(typeof req === 'string' ? req : req.url, res),
        match: async (req) => cacheStore.get(typeof req === 'string' ? req : req.url),
    };
    const sandbox = {
        console,
        URL,
        caches: {
            open: async () => cache,
            keys: async () => [],
            delete: async () => true,
            match: async (req) => cacheStore.get(typeof req === 'string' ? req : req.url),
        },
        fetch: network,
        self: null,
    };
    sandbox.self = {
        addEventListener: (name, fn) => { handlers[name] = fn; },
        skipWaiting: async () => {},
        clients: { claim: async () => {} },
        location: { origin: 'https://example.test' },
    };
    vm.createContext(sandbox);
    vm.runInContext(swSource, sandbox);
    return { handlers, cacheStore };
}

function fireInstall(handlers) {
    let waited;
    handlers.install({ waitUntil: (p) => { waited = p; } });
    return waited;
}

function fireFetch(handlers, request) {
    let responsePromise;
    handlers.fetch({ request, respondWith: (p) => { responsePromise = p; } });
    return responsePromise;
}

const navRequest = () => ({
    url: 'https://example.test/index.html', method: 'GET', mode: 'navigate',
    headers: { get: (h) => (h.toLowerCase() === 'accept' ? 'text/html' : null) },
});

test('one missing precache asset does not abort service worker install', async () => {
    const { handlers, cacheStore } = loadSW({
        precacheFailures: new Set(['./vendor/fontawesome/webfonts/fa-brands-400.woff2']),
        network: async () => { throw new Error('offline'); },
    });
    await fireInstall(handlers);
    assert.ok(cacheStore.has('./index.html'), 'index.html should still be precached');
    assert.ok(cacheStore.has('./script.js?v=2.5.0'), 'script.js should still be precached');
});

test('navigation is network-first so deployed HTML fixes reach users', async () => {
    const fresh = {
        url: 'https://example.test/index.html', status: 200, type: 'basic', body: 'FRESH',
        clone() { return { ...this, body: 'FRESH' }; },
    };
    const { handlers } = loadSW({
        cached: new Map([['https://example.test/index.html',
            { url: 'https://example.test/index.html', body: 'STALE' }]]),
        network: async () => fresh,
    });
    const res = await fireFetch(handlers, navRequest());
    assert.strictEqual(res.body, 'FRESH');
});

test('offline navigation falls back to the cached index.html', async () => {
    const { handlers } = loadSW({
        cached: new Map([['./index.html', { url: './index.html', body: 'CACHED INDEX' }]]),
        network: async () => { throw new Error('offline'); },
    });
    const res = await fireFetch(handlers, navRequest());
    assert.ok(res, 'expected a cached response, got undefined');
    assert.strictEqual(res.body, 'CACHED INDEX');
});
