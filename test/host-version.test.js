import assert from 'node:assert/strict';
import test from 'node:test';
import { minimumHostVersion } from '../src/generate.js';

test('requires the larger-package host only for releases above the old limit', () => {
    assert.equal(minimumHostVersion(128 * 1024 * 1024, 288 * 1024 * 1024, ''), '3.0.0');
    assert.equal(minimumHostVersion(128 * 1024 * 1024 + 1, 0, ''), '3.0.1');
    assert.equal(minimumHostVersion(1, 288 * 1024 * 1024 + 1, ''), '3.0.1');
    assert.equal(minimumHostVersion(320 * 1024 * 1024, 0, '3.2.0'), '3.2.0');
});
