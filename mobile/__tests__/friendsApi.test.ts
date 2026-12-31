jest.mock('../src/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

import {
  normalizeFriend,
  normalizeFriendRequest,
  normalizeUserSearchResult,
} from '../src/api/friends';

describe('friendsApi normalizers', () => {
  it('normalizes backend friend payload without id field (uses friendId)', () => {
    const raw = {
      friendId: 42,
      username: 'alice',
      displayName: 'Alice Kim',
      isOnline: true,
      lastSeen: '2026-12-31T00:00:00',
      friendsSince: '2026-12-30T10:00:00',
    };

    const normalized = normalizeFriend(raw);
    expect(normalized.id).toBe(42);
    expect(normalized.friendId).toBe(42);
    expect(normalized.username).toBe('alice');
    expect(normalized.displayName).toBe('Alice Kim');
    expect(normalized.isOnline).toBe(true);
    expect(normalized.createdAt).toBe('2026-12-30T10:00:00');
  });

  it('handles missing/null fields safely without throwing', () => {
    const normalized = normalizeFriend({});
    expect(normalized.id).toBe(0);
    expect(normalized.friendId).toBe(0);
    expect(normalized.username).toBe('unknown');
    expect(normalized.isOnline).toBe(false);
  });

  it('normalizes backend received friend request payload', () => {
    const raw = {
      requestId: 101,
      requesterId: 7,
      username: 'bob',
      displayName: 'Bob Lee',
      requestedAt: '2026-12-31T01:00:00',
    };

    const normalized = normalizeFriendRequest(raw);
    expect(normalized.id).toBe(101);
    expect(normalized.senderId).toBe(7);
    expect(normalized.senderUsername).toBe('Bob Lee');
    expect(normalized.createdAt).toBe('2026-12-31T01:00:00');
  });

  it('normalizes backend user search payload (userId -> id)', () => {
    const raw = {
      userId: 88,
      username: 'charlie',
      displayName: 'Charlie',
      isOnline: false,
    };

    const normalized = normalizeUserSearchResult(raw);
    expect(normalized.id).toBe(88);
    expect(normalized.username).toBe('charlie');
    expect(normalized.displayName).toBe('Charlie');
  });
});
