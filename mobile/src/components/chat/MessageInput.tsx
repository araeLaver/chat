import React, {useState, useRef, useCallback} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import {Text} from 'react-native';

const MOBILE_SLASH_SNIPPETS = [
  {
    cmd: '/계좌',
    label: '💳 정산계좌',
    text: '💳 정산 계좌 안내드립니다: 토스뱅크 1000-1234-5678 (확인 후 송금 부탁드립니다 🙏)',
  },
  {
    cmd: '/회의',
    label: '📅 회의호출',
    text: '📅 [회의 안내] 잠시 후 주간 싱크 미팅을 시작합니다. 모두 입장 부탁드립니다!',
  },
  {
    cmd: '/공지',
    label: '📢 필독공지',
    text: '📢 [필독 공지] 주요 안내 사항을 공유드립니다:\n1. ',
  },
  {
    cmd: '/퇴근',
    label: '🙌 퇴근인사',
    text: '🙌 오늘 업무 마무리하고 먼저 퇴근해보겠습니다. 다들 고생 많으셨습니다!',
  },
];

interface MessageInputProps {
  onSend: (content: string, options?: { isSilent?: boolean; scheduledAt?: string }) => void;
  onTyping?: (isTyping: boolean) => void;
  placeholder?: string;
}

export function MessageInput({
  onSend,
  onTyping,
  placeholder = '메시지를 입력하세요',
}: MessageInputProps) {
  const [text, setText] = useState('');
  const [isSilentMode, setIsSilentMode] = useState(false);
  const [showSlashBar, setShowSlashBar] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  const handleTextChange = useCallback(
    (value: string) => {
      setText(value);

      if (onTyping) {
        if (!isTypingRef.current && value.length > 0) {
          isTypingRef.current = true;
          onTyping(true);
        }

        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
          if (isTypingRef.current) {
            isTypingRef.current = false;
            onTyping(false);
          }
        }, 2000);
      }
    },
    [onTyping],
  );

  const handleSend = useCallback((options?: { isSilent?: boolean; scheduledAt?: string }) => {
    if (!text.trim()) return;

    onSend(text.trim(), {
      isSilent: options?.isSilent !== undefined ? options.isSilent : isSilentMode,
      scheduledAt: options?.scheduledAt,
    });
    setText('');
    setIsSilentMode(false);

    if (onTyping && isTypingRef.current) {
      isTypingRef.current = false;
      onTyping(false);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  }, [text, onSend, onTyping, isSilentMode]);

  const handleLongPressSend = () => {
    if (!text.trim()) return;

    Alert.alert(
      '전송 옵션 (텔레그램 스타일)',
      '원하는 전송 방식을 선택하세요.',
      [
        {
          text: '일반 전송',
          onPress: () => handleSend(),
        },
        {
          text: '🔇 소리 없이 전송 (무소음)',
          onPress: () => handleSend({ isSilent: true }),
        },
        {
          text: '⏰ 10분 뒤 예약 전송',
          onPress: () => {
            const date = new Date(Date.now() + 10 * 60 * 1000).toISOString();
            handleSend({ scheduledAt: date });
            Alert.alert('예약 완료', '10분 뒤에 메시지가 자동 발송됩니다.');
          },
        },
        {
          text: '취소',
          style: 'cancel',
        },
      ]
    );
  };

  return (
    <View style={styles.outerContainer}>
      {(showSlashBar || text.trimStart().startsWith('/')) && (
        <View style={styles.slashBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.slashScroll}>
            <Text style={styles.slashTitle}>⚡ /단축어</Text>
            {MOBILE_SLASH_SNIPPETS.map(item => (
              <TouchableOpacity
                key={item.cmd}
                style={styles.slashChip}
                onPress={() => {
                  setText(item.text);
                  setShowSlashBar(false);
                }}>
                <Text style={styles.slashChipText}>{item.cmd} {item.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {isSilentMode && (
        <View style={styles.modeBadge}>
          <Text style={styles.modeBadgeText}>🔇 무소음 전송 모드 활성화됨</Text>
          <TouchableOpacity onPress={() => setIsSilentMode(false)}>
            <Text style={styles.modeBadgeClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.slashToggleBtn, (showSlashBar || text.trimStart().startsWith('/')) && styles.slashToggleBtnActive]}
          onPress={() => setShowSlashBar(prev => !prev)}>
          <Text style={styles.slashToggleText}>⚡/</Text>
        </TouchableOpacity>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={handleTextChange}
            placeholder={isSilentMode ? '🔇 무소음 메시지...' : placeholder}
            placeholderTextColor="#999"
            multiline
            maxLength={2000}
          />
        </View>
        <TouchableOpacity
          style={[styles.sendButton, !text.trim() && styles.sendButtonDisabled]}
          onPress={() => handleSend()}
          onLongPress={handleLongPressSend}
          delayLongPress={400}
          disabled={!text.trim()}>
          <Text style={styles.sendButtonText}>전송</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  modeBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(36, 161, 222, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  modeBadgeText: {
    color: '#24A1DE',
    fontSize: 12,
    fontWeight: '700',
  },
  modeBadgeClose: {
    color: '#24A1DE',
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 6,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  inputContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    marginRight: 8,
    maxHeight: 100,
  },
  input: {
    fontSize: 16,
    color: '#333',
    maxHeight: 80,
  },
  sendButton: {
    backgroundColor: '#24A1DE',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#D0DCE5',
  },
  sendButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  slashBar: {
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 6,
  },
  slashScroll: {
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 6,
  },
  slashTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
    marginRight: 4,
  },
  slashChip: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  slashChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0369A1',
  },
  slashToggleBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slashToggleBtnActive: {
    backgroundColor: '#E0F2FE',
  },
  slashToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0284C7',
  },
});
