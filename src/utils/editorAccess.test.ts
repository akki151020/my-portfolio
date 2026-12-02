import test from 'node:test';
import assert from 'node:assert/strict';
import { isStudioEditingAllowed, isStudioWriteRequestAllowed } from './editorAccess.ts';

test('isStudioEditingAllowed allows localhost and ais-dev-* in dev mode', () => {
  assert.equal(isStudioEditingAllowed({ hostname: 'localhost', isDev: true }), true);
  assert.equal(isStudioEditingAllowed({ hostname: '127.0.0.1', isDev: true }), true);
  assert.equal(
    isStudioEditingAllowed({
      hostname: 'ais-dev-jhycucaorpek5pafd5w2od-174200003996.asia-east1.run.app',
      isDev: true,
    }),
    true
  );
});

test('isStudioEditingAllowed blocks shared ais-pre-* preview links even if dev flag is true', () => {
  assert.equal(
    isStudioEditingAllowed({
      hostname: 'ais-pre-jhycucaorpek5pafd5w2od-174200003996.asia-east1.run.app',
      isDev: true,
    }),
    false
  );
});

test('isStudioEditingAllowed blocks production builds and public custom domains', () => {
  assert.equal(isStudioEditingAllowed({ hostname: 'localhost', isDev: false }), false);
  assert.equal(
    isStudioEditingAllowed({
      hostname: 'ais-dev-jhycucaorpek5pafd5w2od-174200003996.asia-east1.run.app',
      isDev: false,
    }),
    false
  );
  assert.equal(isStudioEditingAllowed({ hostname: 'alihazelwood.com', isDev: true }), false);
  assert.equal(isStudioEditingAllowed({ hostname: 'alihazelwood.com', isDev: false }), false);
  assert.equal(isStudioEditingAllowed({ hostname: '', isDev: true }), false);
});

test('isStudioWriteRequestAllowed allows workspace writes and blocks ais-pre-* or production', () => {
  assert.equal(
    isStudioWriteRequestAllowed({
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
      isProd: false,
    }),
    true
  );
  assert.equal(
    isStudioWriteRequestAllowed({
      host: 'ais-dev-abc.asia-east1.run.app',
      origin: 'https://ais-dev-abc.asia-east1.run.app',
      isProd: false,
    }),
    true
  );
  assert.equal(
    isStudioWriteRequestAllowed({
      host: 'localhost:3000',
      origin: 'https://ais-pre-abc.asia-east1.run.app',
      isProd: false,
    }),
    false
  );
  assert.equal(
    isStudioWriteRequestAllowed({
      host: 'ais-pre-abc.asia-east1.run.app',
      isProd: false,
    }),
    false
  );
  assert.equal(
    isStudioWriteRequestAllowed({
      host: 'localhost:3000',
      isProd: true,
    }),
    false
  );
});
