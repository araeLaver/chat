import React, {useEffect, useState, useRef, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {ChatStackParamList} from '../../navigation';
import {useChatStore} from '../../stores/chatStore';
import {useAuthStore} from '../../stores/authStore';
import {useWebSocket} from '../../hooks/useWebSocket';
import {messagesApi, reportsApi, roomsApi} from '../../api';
import {MessageBubble} from '../../components/chat/MessageBubble';
import {MessageInput} from '../../components/chat/MessageInput';
import {TypingIndicator} from '../../components/common/TypingIndicator';
import type {ChatMessage} from '../../types';

type Props = NativeStackScreenProps<ChatStackParamList, 'ChatRoom'>;

export function ChatRoomScreen({route, navigation}: Props) {
  const {roomId, roomName, phoneNumber: initialPhone} = route.params;
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone || '');
  const [isDialModalVisible, setIsDialModalVisible] = useState(false);
  const [dialInput, setDialInput] = useState(initialPhone || '');
  const flatListRef = useRef<FlatList>(null);

  const {messages, typingUsers, addMessage, setMessages} = useChatStore();
  const {user} = useAuthStore();
  const {sendMessage, joinRoom, leaveRoom, sendTyping} = useWebSocket();

  const dialPhone = useCallback(async (rawNumber: string) => {
    const cleaned = rawNumber.replace(/[^0-9+*#]/g, '');
    if (!cleaned) {
      Alert.alert('알림', '올바른 전화번호를 입력해 주세요.');
      return;
    }
    const url = `tel:${cleaned}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('전화 연결 불가', '이 기기에서는 전화 앱을 열 수 없습니다.');
      }
    } catch {
      Alert.alert('전화 연결 실패', '전화 앱을 실행하지 못했습니다.');
    }
  }, []);

  const handleCallPress = useCallback(() => {
    if (phoneNumber.trim()) {
      dialPhone(phoneNumber);
    } else {
      setDialInput('');
      setIsDialModalVisible(true);
    }
  }, [phoneNumber, dialPhone]);

  useEffect(() => {
    navigation.setOptions({
      title: roomName || '채팅',
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerCallButton}
          onPress={handleCallPress}
          activeOpacity={0.7}>
          <Text style={styles.headerCallText}>📞 전화</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, roomName, handleCallPress]);

  const roomMessages = messages.get(roomId) || [];
  const roomTypingUsers = typingUsers.get(roomId) || [];

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const history = await messagesApi.getMessages(roomId);
        setMessages(roomId, Array.isArray(history) ? history : []);
      } catch (error) {
        console.error('Failed to load message history:', error);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadHistory();
    joinRoom(roomId);
    return () => {
      leaveRoom(roomId);
    };
  }, [roomId, joinRoom, leaveRoom, setMessages]);

  const handleSend = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || !user) return;

      const tempId = -Date.now();
      const optimisticMessage: ChatMessage & {isMine?: boolean} = {
        id: tempId,
        type: 'message',
        sender: user.displayName || user.username,
        content: trimmed,
        timestamp: new Date().toISOString(),
        roomId,
        userId: user.id,
        isMine: true,
      };

      addMessage(roomId, optimisticMessage);
      sendMessage(optimisticMessage);

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({animated: true});
      }, 100);

      try {
        const saved = await messagesApi.sendMessage(roomId, trimmed);
        const latest = useChatStore.getState().messages.get(roomId) || [];
        setMessages(
          roomId,
          latest.map(m =>
            m.id === tempId
              ? {...saved, sender: user.displayName || user.username, userId: user.id, isMine: true}
              : m,
          ),
        );
      } catch (error) {
        console.error('Failed to persist message:', error);
      }
    },
    [roomId, user, sendMessage, addMessage, setMessages],
  );

  const handleTyping = useCallback(
    (isTyping: boolean) => {
      sendTyping(roomId, isTyping);
    },
    [roomId, sendTyping],
  );

  const handleDeleteForEveryone = useCallback(
    async (targetMsg: ChatMessage) => {
      try {
        if (targetMsg.id) {
          await roomsApi.deleteMessageForEveryone(roomId, targetMsg.id);
        }
      } catch {
        // Ignore API failure and remove locally
      }
      setMessages(
        roomId,
        roomMessages.filter(
          m =>
            (m.id && m.id !== targetMsg.id) ||
            (!m.id && m.timestamp !== targetMsg.timestamp),
        ),
      );
    },
    [roomId, roomMessages, setMessages],
  );

  const submitReport = useCallback(
    async (message: ChatMessage, reason: 'SPAM' | 'HARASSMENT' | 'INAPPROPRIATE', label: string) => {
      try {
        await reportsApi.submitReport({
          reportedUserId: message.userId || 0,
          messageId: message.id,
          roomId,
          reason,
          description: `${label}: ${message.content}`,
        });
        Alert.alert('신고 접수 완료', '신고가 접수되었습니다. 검토 후 조치됩니다.');
      } catch {
        Alert.alert('신고 실패', '잠시 후 다시 시도해 주세요.');
      }
    },
    [roomId],
  );

  const handleMessageLongPress = useCallback(
    (message: ChatMessage & {isMine?: boolean}) => {
      const isOwn =
        message.isMine === true ||
        (Boolean(user?.id) && message.userId === user?.id) ||
        message.sender === user?.username ||
        (Boolean(user?.displayName) && message.sender === user?.displayName);
      if (isOwn) {
        Alert.alert('메시지 삭제', '이 메시지를 삭제할까요?', [
          {text: '취소', style: 'cancel'},
          {
            text: '삭제',
            style: 'destructive',
            onPress: () => handleDeleteForEveryone(message),
          },
        ]);
        return;
      }

      Alert.alert('메시지 옵션', `발신자: ${message.sender}`, [
        {text: '취소', style: 'cancel'},
        {
          text: '부적절한 메시지 신고',
          style: 'destructive',
          onPress: () => {
            Alert.alert('신고 사유 선택', '신고 사유를 선택해 주세요.', [
              {text: '취소', style: 'cancel'},
              {
                text: '스팸/광고',
                onPress: () => submitReport(message, 'SPAM', '스팸/광고'),
              },
              {
                text: '욕설/비방',
                onPress: () => submitReport(message, 'HARASSMENT', '욕설/비방'),
              },
              {
                text: '부적절한 콘텐츠',
                onPress: () => submitReport(message, 'INAPPROPRIATE', '부적절한 콘텐츠'),
              },
            ]);
          },
        },
      ]);
    },
    [user?.username, handleDeleteForEveryone, submitReport],
  );

  const renderMessage = useCallback(
    ({item}: {item: ChatMessage & {isMine?: boolean}}) => {
      const isOwn =
        item.isMine === true ||
        (Boolean(user?.id) && item.userId === user?.id) ||
        item.sender === user?.username ||
        (Boolean(user?.displayName) && item.sender === user?.displayName);
      return (
        <MessageBubble
          message={item}
          isOwn={isOwn}
          showAvatar={!isOwn}
          showTime={true}
          onLongPress={() => handleMessageLongPress(item)}
        />
      );
    },
    [user?.id, user?.username, user?.displayName, handleMessageLongPress],
  );

  if (isLoadingHistory) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#24A1DE" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <FlatList
        ref={flatListRef}
        data={roomMessages}
        renderItem={renderMessage}
        keyExtractor={(item, index) =>
          item.id?.toString() || `msg-${index}-${item.timestamp}`
        }
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({animated: false})
        }
        onLayout={() => flatListRef.current?.scrollToEnd({animated: false})}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>첫 메시지를 보내 대화를 시작해 보세요</Text>
            <View style={styles.starterRow}>
              <TouchableOpacity
                style={styles.starterChip}
                onPress={() => handleSend('안녕하세요 👋')}>
                <Text style={styles.starterChipText}>안녕하세요 👋</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.starterChip}
                onPress={() => handleSend('지금 통화 가능하세요? 📞')}>
                <Text style={styles.starterChipText}>지금 통화 가능하세요? 📞</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
      />

      {roomTypingUsers.length > 0 && <TypingIndicator users={roomTypingUsers} />}

      <MessageInput onSend={handleSend} onTyping={handleTyping} />

      <Modal
        visible={isDialModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDialModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>📞 전화 걸기</Text>
            <Text style={styles.modalDesc}>
              등록된 전화번호가 없습니다. 번호를 입력하면 바로 전화 앱으로 연결됩니다.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={dialInput}
              onChangeText={setDialInput}
              placeholder="010-1234-5678"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsDialModalVisible(false)}>
                <Text style={styles.modalCancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCallBtn}
                onPress={() => {
                  const num = dialInput.trim();
                  if (!num) {
                    Alert.alert('알림', '전화번호를 입력해 주세요.');
                    return;
                  }
                  setPhoneNumber(num);
                  setIsDialModalVisible(false);
                  dialPhone(num);
                }}>
                <Text style={styles.modalCallText}>전화 걸기</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E4ECF2',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E4ECF2',
  },
  headerCallButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  headerCallText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  messageList: {
    paddingVertical: 12,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 14,
  },
  starterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  starterChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  starterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  modalCancelText: {
    color: '#475569',
    fontWeight: '600',
  },
  modalCallBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#24A1DE',
  },
  modalCallText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
