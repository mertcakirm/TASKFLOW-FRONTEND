import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changed, keyOf, parseTags, passwordTooLong, rebase, withQuery } from '../src/lib/utils.ts';

test('withQuery drops empty filters and encodes the rest', () => {
  assert.equal(withQuery('/tasks', { search: '', page: 1, tag: 'a&b', status: undefined }), '/tasks?page=1&tag=a%26b');
  assert.equal(withQuery('/tasks', {}), '/tasks');
});

test('keyOf yields hierarchical cache keys', () => {
  assert.deepEqual(keyOf('/tasks/a/comments?page=1'), ['tasks', 'a', 'comments', 'page=1']);
});

test('changed returns only modified fields', () => {
  assert.deepEqual(changed({ a: 1, tags: ['x'] }, { a: 2, tags: ['x'] }), { a: 2 });
});

test('rebase keeps the user edit, adopts untouched fields, reports real conflicts', () => {
  const base = { title: 'a', priority: 'low', status: 'pending' };
  const fresh = { title: 'b', priority: 'high', status: 'pending' };
  assert.deepEqual(rebase(base, fresh, { title: 'c', priority: 'low', status: 'completed' }), {
    form: { title: 'c', priority: 'high', status: 'completed' },
    conflicts: ['title'],
  });
  assert.deepEqual(rebase(base, fresh, { ...base, title: 'b' }).conflicts, []);
});

test('parseTags trims and deduplicates', () => assert.deepEqual(parseTags(' a, b,,a '), ['a', 'b']));

test('passwordTooLong counts bytes', () => {
  assert.equal(passwordTooLong('a'.repeat(72)), false);
  assert.equal(passwordTooLong('ş'.repeat(37)), true);
});
