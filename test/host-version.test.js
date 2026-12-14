import assert from 'node:assert/strict';
import test from 'node:test';
import { minimumHostVersion, releaseMinimumHostVersion } from '../src/generate.js';

test('requires the larger-package host only for releases above the old limit', () => {
    assert.equal(minimumHostVersion(128 * 1024 * 1024, 288 * 1024 * 1024, ''), '3.0.0');
    assert.equal(minimumHostVersion(128 * 1024 * 1024 + 1, 0, ''), '3.0.1');
    assert.equal(minimumHostVersion(1, 288 * 1024 * 1024 + 1, ''), '3.0.1');
    assert.equal(minimumHostVersion(320 * 1024 * 1024, 0, '3.2.0'), '3.2.0');
});

test('raises the host minimum from the configured package version onward', () => {
    const options = { minHostVersion: '3.0.2', minHostVersionSince: '1.2.0' };
    const previous = { version: '1.1.0', size: 1024, expandedSize: 4096 };
    assert.equal(releaseMinimumHostVersion(previous, options), '3.0.0');
    assert.equal(releaseMinimumHostVersion({ ...previous, expandedSize: 300 * 1024 * 1024 }, options), '3.0.1');
    assert.equal(releaseMinimumHostVersion({ ...previous, version: '1.2.0' }, options), '3.0.2');
    assert.equal(releaseMinimumHostVersion({ ...previous, version: '1.10.0' }, options), '3.0.2');
    assert.equal(releaseMinimumHostVersion(previous, { minHostVersion: '3.0.2' }), '3.0.2');
});
