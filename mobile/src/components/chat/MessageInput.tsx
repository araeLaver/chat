import React, {useState, useRef, useCallback} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import {Text} from 'react-native';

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
      {isSilentMode && (
        <View style={styles.modeBadge}>
          <Text style={styles.modeBadgeText}>🔇 무소음 전송 모드 활성화됨</Text>
          <TouchableOpacity onPress={() => setIsSilentMode(false)}>
            <Text style={styles.modeBadgeClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.container}>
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
});
