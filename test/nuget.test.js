import assert from 'node:assert/strict';
import test from 'node:test';
import { readPackage } from '../src/nuget.js';

test('accepts asset sizes through 320 MiB before downloading', async (context) => {
    const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
    const asset = {
        name: 'Example.0.1.0.nupkg',
        size: 320 * 1024 * 1024,
        browser_download_url: 'https://example.invalid/package.nupkg',
    };

    await assert.rejects(readPackage(asset, 'Example', '0.1.0'), /Package download failed/);
    await assert.rejects(readPackage({ ...asset, size: asset.size + 1 }, 'Example', '0.1.0'),
        /Package exceeds marketplace size limit/);
    assert.equal(fetch.mock.callCount(), 1);
});

test('stops downloading when the response exceeds its advertised size', async (context) => {
    context.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1, 2, 3])));
    const asset = { name: 'Example.0.1.0.nupkg', size: 2, browser_download_url: 'https://example.invalid/package.nupkg' };
    await assert.rejects(readPackage(asset, 'Example', '0.1.0'), /Unexpected package size/);
});
