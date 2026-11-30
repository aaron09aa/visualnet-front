import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAdminRole } from '../src/lib/access.ts';
import { saveAndNotify } from '../src/lib/saveAndNotify.ts';

test('only trusted app metadata grants administrator access', () => {
    assert.equal(hasAdminRole(null), false);
    assert.equal(hasAdminRole({}), false);
    const selfAssigned = { app_metadata: {}, user_metadata: { role: 'admin' } };
    assert.equal(hasAdminRole(selfAssigned), false);
    assert.equal(hasAdminRole({ app_metadata: { role: 'user' } }), false);
    assert.equal(hasAdminRole({ app_metadata: { role: 'admin' } }), true);
});

test('notification failure preserves successful persistence without resubmitting', async () => {
    const calls: string[] = [];
    const notified = await saveAndNotify(async () => { calls.push('save'); }, async () => {
        calls.push('notify');
        throw new Error('Email unavailable');
    });
    assert.equal(notified, false);
    assert.deepEqual(calls, ['save', 'notify']);
});

test('persistence failure propagates and does not send a notification', async () => {
    let notifications = 0;
    await assert.rejects(saveAndNotify(async () => { throw new Error('Database unavailable'); }, async () => {
        notifications += 1;
    }), /Database unavailable/);
    assert.equal(notifications, 0);
});

test('successful submission saves before notifying', async () => {
    const calls: string[] = [];
    assert.equal(await saveAndNotify(async () => { calls.push('save'); }, async () => { calls.push('notify'); }), true);
    assert.deepEqual(calls, ['save', 'notify']);
});
