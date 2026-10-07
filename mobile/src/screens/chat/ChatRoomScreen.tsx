import React, {useEffect, useState, useRef, useCallback} from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
  Alert,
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

export function ChatRoomScreen({route}: Props) {
  const {roomId} = route.params;
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  const {messages, typingUsers, addMessage, setMessages} = useChatStore();
  const {user} = useAuthStore();
  const {sendMessage, joinRoom, leaveRoom, sendTyping} =
    useWebSocket();

  const roomMessages = messages.get(roomId) || [];
  const roomTypingUsers = typingUsers.get(roomId) || [];

  useEffect(() => {
    loadHistory();
    joinRoom(roomId);

    return () => {
      leaveRoom(roomId);
    };
  }, [roomId]);

  const loadHistory = async () => {
    try {
      const history = await messagesApi.getMessages(roomId);
      setMessages(roomId, history);
    } catch (error) {
      console.error('Failed to load message history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSend = useCallback(
    (content: string) => {
      if (!content.trim() || !user) return;

      const message: ChatMessage = {
        type: 'message',
        sender: user.username,
        content: content.trim(),
        timestamp: new Date().toISOString(),
        roomId,
        userId: user.id,
      };

      sendMessage(message);
      addMessage(roomId, message);

      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({animated: true});
      }, 100);
    },
    [roomId, user, sendMessage, addMessage],
  );

  const handleTyping = useCallback(
    (isTyping: boolean) => {
      sendTyping(roomId, isTyping);
    },
    [roomId, sendTyping],
  );

  const handleDeleteForEveryone = async (targetMsg: ChatMessage) => {
    try {
      if (targetMsg.id) {
        await roomsApi.deleteMessageForEveryone(roomId, targetMsg.id);
      }
      setMessages(
        roomId,
        roomMessages.filter(
          m =>
            (m.id && m.id !== targetMsg.id) ||
            (!m.id && m.timestamp !== targetMsg.timestamp),
        ),
      );
      Alert.alert('회수 완료', '양쪽 모든 대화창에서 메시지가 영구 삭제되었습니다.');
    } catch {
      setMessages(
        roomId,
        roomMessages.filter(m => m.timestamp !== targetMsg.timestamp),
      );
    }
  };

  const handleMessageLongPress = useCallback(
    (message: ChatMessage) => {
      // 내 메시지인 경우: 텔레그램 스타일 '모두에게서 삭제 (회수)' 제공
      if (message.sender === user?.username) {
        Alert.alert('내 메시지 관리', message.content, [
          {text: '취소', style: 'cancel'},
          {
            text: '모두에게서 삭제 (양방향 회수)',
            style: 'destructive',
            onPress: () => handleDeleteForEveryone(message),
          },
        ]);
        return;
      }

      // 상대방 메시지인 경우: 신고하기
      Alert.alert(
        '메시지 옵션',
        `발신자: ${message.sender}`,
        [
          {text: '취소', style: 'cancel'},
          {
            text: '부적절한 메시지 신고',
            style: 'destructive',
            onPress: () => {
              Alert.alert(
                '신고 사유 선택',
                '신고 사유를 선택해 주세요. 24시간 이내 검토됩니다.',
                [
                  {text: '취소', style: 'cancel'},
                  {
                    text: '스팸/홍보성 콘텐츠',
                    onPress: () => submitReport(message, 'SPAM', '스팸/광고성 콘텐츠'),
                  },
                  {
                    text: '욕설/비방/괴롭힘',
                    onPress: () => submitReport(message, 'ABUSE', '욕설 및 비방'),
                  },
                  {
                    text: '음란물/유해 콘텐츠',
                    onPress: () => submitReport(message, 'INAPPROPRIATE_CONTENT', '음란물 및 유해 콘텐츠'),
                  },
                  {
                    text: '기타 사유',
                    onPress: () => submitReport(message, 'OTHER', '부적절한 메시지 내용'),
                  },
                ],
              );
            },
          },
        ],
      );
    },
    [user, roomId, roomMessages],
  );

  const submitReport = async (message: ChatMessage, reason: string, description: string) => {
    try {
      await reportsApi.submitReport({
        reportedUserId: message.userId,
        messageId: message.id,
        roomId: roomId,
        reason: reason,
        description: `[내용: ${message.content}] ${description}`,
      });
      Alert.alert('신고 접수 완료', '신고가 정상 접수되었습니다. 검토 후 신속히 조치하겠습니다.');
    } catch {
      Alert.alert('오류', '신고 접수 중 문제가 발생했습니다. 다시 시도해 주세요.');
    }
  };

  const renderMessage = ({item, index}: {item: ChatMessage; index: number}) => {
    const isOwn = item.sender === user?.username;
    const prevMessage = index > 0 ? roomMessages[index - 1] : null;
    const nextMessage =
      index < roomMessages.length - 1 ? roomMessages[index + 1] : null;

    const showAvatar =
      !isOwn && (!prevMessage || prevMessage.sender !== item.sender);
    const showTime =
      !nextMessage ||
      nextMessage.sender !== item.sender ||
      new Date(nextMessage.timestamp).getTime() -
        new Date(item.timestamp).getTime() >
        60000;

    return (
      <MessageBubble
        message={item}
        isOwn={isOwn}
        showAvatar={showAvatar}
        showTime={showTime}
        onLongPress={handleMessageLongPress}
      />
    );
  };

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
      />

      {roomTypingUsers.length > 0 && (
        <TypingIndicator users={roomTypingUsers} />
      )}

      <MessageInput onSend={handleSend} onTyping={handleTyping} />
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
  messageList: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
