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

function centralDirectory(sizes) {
    const entries = sizes.map((size, index) => {
        const name = Buffer.from(`file-${index}`);
        const header = Buffer.alloc(46);
        header.writeUInt32LE(0x02014b50, 0);
        header.writeUInt16LE(20, 4);
        header.writeUInt16LE(20, 6);
        header.writeUInt16LE(8, 10);
        header.writeUInt32LE(size, 24);
        header.writeUInt16LE(name.length, 28);
        return Buffer.concat([header, name]);
    });
    const central = Buffer.concat(entries);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(sizes.length, 8);
    end.writeUInt16LE(sizes.length, 10);
    end.writeUInt32LE(central.length, 12);
    return Buffer.concat([central, end]);
}

test('enforces expanded and per-entry limits from ZIP metadata', async () => {
    const { expandedPackageSize } = await import('../src/nuget.js');
    const mib = 1024 * 1024;
    assert.equal(await expandedPackageSize(centralDirectory([128 * mib, 1])), 128 * mib + 1);
    await assert.rejects(expandedPackageSize(centralDirectory([128 * mib + 1])), /extraction limit/);
    await assert.rejects(expandedPackageSize(centralDirectory(Array(6).fill(120 * mib))), /extraction limit/);
    await assert.rejects(expandedPackageSize(centralDirectory(Array(4097).fill(0))), /entry limit/);
});
