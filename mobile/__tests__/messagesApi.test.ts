jest.mock('../src/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

import {normalizeMessage} from '../src/api/messages';

describe('messagesApi normalizer', () => {
  it('maps backend senderName, senderId, isMine, and messageType accurately', () => {
    const raw = {
      id: 10,
      content: '안녕하세요 테스트 메시지',
      senderId: 5,
      senderName: 'Audit User',
      isMine: true,
      messageType: 'TEXT',
      timestamp: '2027-01-02T16:12:01.728823',
    };

    const msg = normalizeMessage(raw, '2');
    expect(msg.id).toBe(10);
    expect(msg.roomId).toBe('2');
    expect(msg.sender).toBe('Audit User');
    expect(msg.userId).toBe(5);
    expect(msg.isMine).toBe(true);
    expect(msg.type).toBe('message');
    expect(msg.content).toBe('안녕하세요 테스트 메시지');
  });

  it('handles sendMessage response with messageId safely', () => {
    const raw = {
      messageId: 99,
      content: '전송 완료',
      timestamp: '2027-01-02T16:15:00',
      isMine: true,
    };

    const msg = normalizeMessage(raw, '7');
    expect(msg.id).toBe(99);
    expect(msg.roomId).toBe('7');
    expect(msg.isMine).toBe(true);
  });
});
