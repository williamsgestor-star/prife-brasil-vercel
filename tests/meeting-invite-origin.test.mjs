import assert from 'node:assert/strict';
import test from 'node:test';
import { meetingOriginForSlug } from '../app/lib/meetings.ts';

test('every room invites guests through its own subdomain', () => {
  assert.equal(meetingOriginForSlug('williams'), 'https://williams.prife-brasil.com');
  assert.equal(meetingOriginForSlug('roseliwagner'), 'https://roseliwagner.prife-brasil.com');
});
