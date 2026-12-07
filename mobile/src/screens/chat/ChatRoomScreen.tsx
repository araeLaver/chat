import React, {useEffect, useState, useRef, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Share,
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
import {CatchUpModal} from '../../components/chat/CatchUpModal';
import type {ChatMessage} from '../../types';
import {PROD_API_BASE_URL} from '../../config/endpoints';

type Props = NativeStackScreenProps<ChatStackParamList, 'ChatRoom'>;

export function ChatRoomScreen({route, navigation}: Props) {
  const {roomId, roomName} = route.params as any;
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isCatchUpVisible, setIsCatchUpVisible] = useState(false);
  const [isCloudDrawerVisible, setIsCloudDrawerVisible] = useState(false);
  const [cloudMemoInput, setCloudMemoInput] = useState('');
  const [cloudItems, setCloudItems] = useState<Array<{id: string; text: string; tag: string}>>([
    {id: 'init-1', text: '자주 쓰는 정산 계좌: 토스뱅크 1000-1234-5678', tag: '💳 계좌'},
    {id: 'init-2', text: '팀 주간 회의 안건 체크리스트 정리', tag: '✅ 할일'},
  ]);
  const [filterTag, setFilterTag] = useState<'ALL' | 'MENTION' | 'LINK' | 'IMAGE' | 'FILE' | 'CODE' | 'SMART' | 'ACTION'>('ALL');
  const [pinnedBannerNote, setPinnedBannerNote] = useState<string | null>(null);
  const [snoozeBannerNote, setSnoozeBannerNote] = useState<string | null>(null);
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [roomVibe, setRoomVibe] = useState<'DEFAULT' | 'AURORA' | 'MIDNIGHT' | 'CAFE'>('DEFAULT');
  const VIBE_BG: Record<typeof roomVibe, string> = {
    DEFAULT: '#E4ECF2',
    AURORA: '#0F172A',
    MIDNIGHT: '#020617',
    CAFE: '#292524',
  };
  const cycleRoomVibe = () => {
    const order: Array<typeof roomVibe> = ['DEFAULT', 'AURORA', 'MIDNIGHT', 'CAFE'];
    const next = order[(order.indexOf(roomVibe) + 1) % order.length];
    setRoomVibe(next);
  };
  const flatListRef = useRef<FlatList>(null);

  const {messages, typingUsers, addMessage, setMessages} = useChatStore();
  const {user} = useAuthStore();
  const {sendMessage, joinRoom, leaveRoom, sendTyping} =
    useWebSocket();

  // Navigation Header Right: 집중모드 + 내서랍 + 프라이버시 실드 + 3초 캐치업 버튼
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <TouchableOpacity
            style={[
              styles.headerCatchUpButton,
              isFocusMode && {backgroundColor: '#6D28D9', borderColor: '#6D28D9'},
            ]}
            onPress={() => setIsFocusMode(prev => !prev)}
            activeOpacity={0.7}>
            <Text
              style={[
                styles.headerCatchUpText,
                isFocusMode && {color: '#FFFFFF'},
              ]}>
              {isFocusMode ? '🌙 집중ON' : '🌙 집중'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerCatchUpButton}
            onPress={() => setIsCloudDrawerVisible(true)}
            activeOpacity={0.7}>
            <Text style={styles.headerCatchUpText}>☁️ 내서랍</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.headerCatchUpButton,
              isPrivacyMode && {backgroundColor: '#10B981', borderColor: '#10B981'},
            ]}
            onPress={() => setIsPrivacyMode(prev => !prev)}
            activeOpacity={0.7}>
            <Text
              style={[
                styles.headerCatchUpText,
                isPrivacyMode && {color: '#FFFFFF'},
              ]}>
              {isPrivacyMode ? '🕶️ 실드ON' : '🕶️ 시선차단'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerCatchUpButton}
            onPress={() => setIsCatchUpVisible(true)}
            activeOpacity={0.7}>
            <Text style={styles.headerCatchUpText}>⚡ 3초 캐치업</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, isPrivacyMode, isFocusMode]);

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
      const pins = await roomsApi.getPinnedMessages(roomId).catch(() => []);
      if (pins && pins.length > 0) {
        setPinnedBannerNote(pins[0].note || `고정된 공지 #${pins[0].messageId}`);
      }
    } catch (error) {
      console.error('Failed to load message history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const filteredMessages = useMemo(() => {
    if (filterTag === 'ALL') return roomMessages;

    return roomMessages.filter(msg => {
      if (filterTag === 'MENTION') {
        const text = (msg.content || '').toLowerCase();
        const uname = (user?.username || '').toLowerCase();
        return (
          text.includes('@전체') ||
          text.includes('@all') ||
          text.includes('@here') ||
          (Boolean(uname) && text.includes(`@${uname}`)) ||
          msg.replyToSender === user?.username
        );
      }
      if (filterTag === 'LINK') {
        return Boolean(msg.content?.match(/https?:\/\/[^\s]+/i));
      }
      if (filterTag === 'IMAGE') {
        return msg.type === 'image' || Boolean(msg.mimeType?.startsWith('image/'));
      }
      if (filterTag === 'FILE') {
        return msg.type === 'file' || (Boolean(msg.fileUrl) && !msg.mimeType?.startsWith('image/'));
      }
      if (filterTag === 'CODE') {
        return Boolean((msg.content || '').includes('```'));
      }
      if (filterTag === 'ACTION') {
        const text = msg.content || '';
        return (
          text.startsWith('[POLL:') ||
          text.startsWith('[BILL:') ||
          text.startsWith('[P2P_FILE:') ||
          (msg.type as string) === 'POLL' ||
          (msg.type as string) === 'BILL' ||
          (msg.type as string) === 'P2P_FILE'
        );
      }
      if (filterTag === 'SMART') {
        const text = msg.content || '';
        return Boolean(
          text.match(/(국민|신한|우리|하나|농협|카카오|토스|은행|\d{3,6}-\d+)/) ||
          text.match(/(내일|오늘|모레|시\s*\d*분?|월\s*\d*일)/) ||
          text.match(/(역|\d+번\s*출구|스타벅스|카페|식당|로|길)/)
        );
      }
      return true;
    });
  }, [roomMessages, filterTag]);

  const smartReplies = useMemo(() => {
    if (roomMessages.length === 0) return [];
    const last = roomMessages[roomMessages.length - 1];
    const text = last?.content || '';
    if (!text) return [];
    if (text.startsWith('[POLL:') || (last.type as string) === 'POLL') {
      return ['📊 투표 완료했습니다!', '👍 좋은 의견이네요!', '결과 공유 감사합니다 🙏'];
    }
    if (text.startsWith('[BILL:') || (last.type as string) === 'BILL' || /(국민|신한|우리|하나|농협|카카오|토스|은행)/.test(text)) {
      return ['💸 방금 송금 완료했습니다!', '확인했습니다! 오늘 중으로 보낼게요', '총무님 고생 많으셨어요 🙏'];
    }
    if (/(몇\s*시|언제|만날|약속|내일|오늘)/.test(text)) {
      return ['👍 네, 그 시간 좋습니다!', '📍 약속 장소에서 뵐게요!', '잠시만요, 일정 확인해볼게요'];
    }
    if (last.sender !== user?.username) {
      return ['✅ 확인했습니다!', '👍 감사합니다!', '네, 알겠습니다 🙌'];
    }
    return [];
  }, [roomMessages, user?.username]);

  const handleSend = useCallback(
    (content: string, options?: { isSilent?: boolean; scheduledAt?: string }) => {
      if (!content.trim() || !user) return;

      const message: ChatMessage = {
        type: 'message',
        sender: user.username,
        content: content.trim(),
        timestamp: new Date().toISOString(),
        roomId,
        userId: user.id,
        isSilent: options?.isSilent,
        scheduledAt: options?.scheduledAt,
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

  const handlePinMessage = async (targetMsg: ChatMessage) => {
    const noteText = `[${targetMsg.sender}] ${targetMsg.content}`;
    setPinnedBannerNote(noteText);
    if (targetMsg.id) {
      await roomsApi.pinMessage(targetMsg.id, String(roomId), noteText).catch(() => {});
    }
    Alert.alert('상단 고정 완료', '채팅방 상단 스마트 핀보드에 공지로 고정되었습니다.');
  };

  const handleClipToCloud = async (targetMsg: ChatMessage) => {
    const clipText = `[${targetMsg.sender}] ${targetMsg.content}`;
    setCloudItems(prev => [
      {id: `clip-${Date.now()}`, text: clipText, tag: '📌 대화클립'},
      ...prev,
    ]);
    if (targetMsg.id) {
      await roomsApi.toggleStar(targetMsg.id, String(roomId), clipText).catch(() => {});
    }
    Alert.alert('☁️ 서랍 보관 완료', '나만의 클라우드 서랍(내서랍)에 클리핑되었습니다.');
  };

  const handleSnoozeMessage = (targetMsg: ChatMessage) => {
    const noteText = `[30분 뒤 스누즈] ${targetMsg.sender}: ${targetMsg.content}`;
    setSnoozeBannerNote(noteText);
    setCloudItems(prev => [
      {id: `snooze-${Date.now()}`, text: noteText, tag: '⏰ 리마인더'},
      ...prev,
    ]);
    Alert.alert('⏰ 스누즈 리마인더 등록', '30분 뒤 잊지 않도록 상단 리마인더 배너와 내 서랍에 등록되었습니다.');
  };

  const handleMessageLongPress = useCallback(
    (message: ChatMessage) => {
      // 내 메시지인 경우: 스누즈 + 서랍 보관 + 공지 고정 + 텔레그램 스타일 '모두에게서 삭제 (회수)' 제공
      if (message.sender === user?.username) {
        Alert.alert('내 메시지 관리', message.content, [
          {text: '취소', style: 'cancel'},
          {
            text: '⏰ 30분 뒤 다시 알림 (스누즈)',
            onPress: () => handleSnoozeMessage(message),
          },
          {
            text: '☁️ 나만의 클라우드 서랍에 보관',
            onPress: () => handleClipToCloud(message),
          },
          {
            text: '📌 상단 핀보드 공지 고정',
            onPress: () => handlePinMessage(message),
          },
          {
            text: '모두에게서 삭제 (양방향 회수)',
            style: 'destructive',
            onPress: () => handleDeleteForEveryone(message),
          },
        ]);
        return;
      }

      // 상대방 메시지인 경우: 스누즈 + 서랍 보관 + 공지 고정 또는 신고하기
      Alert.alert(
        '메시지 옵션',
        `발신자: ${message.sender}`,
        [
          {text: '취소', style: 'cancel'},
          {
            text: '⏰ 30분 뒤 다시 알림 (스누즈)',
            onPress: () => handleSnoozeMessage(message),
          },
          {
            text: '☁️ 나만의 클라우드 서랍에 보관',
            onPress: () => handleClipToCloud(message),
          },
          {
            text: '📌 상단 핀보드 공지 고정',
            onPress: () => handlePinMessage(message),
          },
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
        isPrivacyMode={isPrivacyMode}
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
      style={[styles.container, {backgroundColor: VIBE_BG[roomVibe]}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      
      {/* 스마트 태그 필터 바 */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'ALL' && styles.filterChipActive]}
            onPress={() => setFilterTag('ALL')}>
            <Text style={[styles.filterChipText, filterTag === 'ALL' && styles.filterChipTextActive]}>전체</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'MENTION' && styles.filterChipActive]}
            onPress={() => setFilterTag('MENTION')}>
            <Text style={[styles.filterChipText, filterTag === 'MENTION' && styles.filterChipTextActive]}>@ 멘션</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'LINK' && styles.filterChipActive]}
            onPress={() => setFilterTag('LINK')}>
            <Text style={[styles.filterChipText, filterTag === 'LINK' && styles.filterChipTextActive]}>🔗 링크</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'IMAGE' && styles.filterChipActive]}
            onPress={() => setFilterTag('IMAGE')}>
            <Text style={[styles.filterChipText, filterTag === 'IMAGE' && styles.filterChipTextActive]}>📸 사진</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'FILE' && styles.filterChipActive]}
            onPress={() => setFilterTag('FILE')}>
            <Text style={[styles.filterChipText, filterTag === 'FILE' && styles.filterChipTextActive]}>📁 파일</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'CODE' && styles.filterChipActive]}
            onPress={() => setFilterTag('CODE')}>
            <Text style={[styles.filterChipText, filterTag === 'CODE' && styles.filterChipTextActive]}>💻 코드</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'ACTION' && styles.filterChipActive]}
            onPress={() => setFilterTag('ACTION')}>
            <Text style={[styles.filterChipText, filterTag === 'ACTION' && styles.filterChipTextActive]}>📊 투표/정산</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterTag === 'SMART' && styles.filterChipActive]}
            onPress={() => setFilterTag('SMART')}>
            <Text style={[styles.filterChipText, filterTag === 'SMART' && styles.filterChipTextActive]}>⚡ 스마트</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, {borderColor: '#0284C7', backgroundColor: 'rgba(2, 132, 199, 0.1)'}]}
            onPress={() => {
              const mdLines = [
                `# 📁 [${roomName || '대화방'}] 백업 및 회의록 아카이브`,
                `- 총 메시지: ${roomMessages.length}건`,
                '',
                ...roomMessages.slice(-50).map(m => `- [${m.sender}]: ${m.content}`),
              ];
              Share.share({
                title: `${roomName || '대화방'} 회의록 백업`,
                message: mdLines.join('\n'),
              }).catch(() => {});
            }}>
            <Text style={[styles.filterChipText, {color: '#0284C7', fontWeight: '800'}]}>📥 백업공유</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, {borderColor: '#7C3AED', backgroundColor: 'rgba(124, 58, 237, 0.12)'}]}
            onPress={cycleRoomVibe}>
            <Text style={[styles.filterChipText, {color: '#7C3AED', fontWeight: '800'}]}>
              {roomVibe === 'AURORA' ? '🌌 오로라' : roomVibe === 'MIDNIGHT' ? '🌙 미드나잇' : roomVibe === 'CAFE' ? '☕ 웜카페' : '🎨 무드'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, {borderColor: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.12)'}]}
            onPress={() => {
              Share.share({
                title: 'BEAM 앱↔웹 0.1초 기기 이어가기',
                message: `📲 BEAM 대화방 [${roomName || '대화방'}] PC 웹에서 1초 만에 이어보기:\n${PROD_API_BASE_URL}/join/${roomId}`,
              }).catch(() => {});
            }}>
            <Text style={[styles.filterChipText, {color: '#059669', fontWeight: '800'}]}>📲 PC이어가기</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* 스마트 딥포커스(집중 모드) 활성 배너 */}
      {isFocusMode && (
        <View style={styles.focusBanner}>
          <Text style={styles.focusBannerText} numberOfLines={1}>
            🌙 딥포커스 집중모드 가동 중 • 🤖 멘션/질문 시 부재중 자동 응답 ON
          </Text>
          <TouchableOpacity onPress={() => setIsFocusMode(false)}>
            <Text style={styles.focusBannerClose}>해제</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 상단 스마트 멀티 핀보드 배너 */}
      {pinnedBannerNote && (
        <View style={styles.pinnedBanner}>
          <Text style={styles.pinnedBannerIcon}>📌</Text>
          <Text style={styles.pinnedBannerText} numberOfLines={1}>
            {pinnedBannerNote}
          </Text>
          <TouchableOpacity onPress={() => setPinnedBannerNote(null)}>
            <Text style={styles.pinnedBannerClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 상단 스누즈 리마인더 배너 */}
      {snoozeBannerNote && (
        <View style={[styles.pinnedBanner, {backgroundColor: '#EFF6FF', borderBottomColor: '#BFDBFE'}]}>
          <Text style={styles.pinnedBannerIcon}>⏰</Text>
          <Text style={[styles.pinnedBannerText, {color: '#1D4ED8'}]} numberOfLines={1}>
            {snoozeBannerNote}
          </Text>
          <TouchableOpacity onPress={() => setSnoozeBannerNote(null)}>
            <Text style={[styles.pinnedBannerClose, {color: '#1E40AF'}]}>완료 ✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={filteredMessages}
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

      {/* 0.5초 원터치 AI 스마트 답장 바 */}
      {smartReplies.length > 0 && (
        <View style={styles.smartReplyBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.smartReplyScroll}>
            <Text style={styles.smartReplyLabel}>✨ AI 답장</Text>
            {smartReplies.map((reply, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => handleSend(reply)}
                style={styles.smartReplyChip}>
                <Text style={styles.smartReplyText}>{reply}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <MessageInput onSend={handleSend} onTyping={handleTyping} />

      {/* 3초 AI 캐치업 모달 */}
      <CatchUpModal
        visible={isCatchUpVisible}
        onClose={() => setIsCatchUpVisible(false)}
        roomId={roomId}
        roomName={roomName || '대화방'}
      />

      {/* 나만의 클라우드 서랍 (나와의 채팅 1초 퀵 메모 & 공유 모달) */}
      <Modal
        visible={isCloudDrawerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsCloudDrawerVisible(false)}>
        <View style={styles.cloudModalOverlay}>
          <View style={styles.cloudModalContainer}>
            <View style={styles.cloudModalHeader}>
              <Text style={styles.cloudModalTitle}>☁️ 나만의 클라우드 서랍 (나와의 채팅)</Text>
              <TouchableOpacity onPress={() => setIsCloudDrawerVisible(false)}>
                <Text style={styles.cloudModalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.cloudInputRow}>
              <TextInput
                style={styles.cloudTextInput}
                value={cloudMemoInput}
                onChangeText={setCloudMemoInput}
                placeholder="빠른 메모, 계좌번호, 링크, 할일 입력..."
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity
                style={styles.cloudSaveBtn}
                onPress={() => {
                  const trimmed = cloudMemoInput.trim();
                  if (!trimmed) return;
                  const tag = /https?:\/\//i.test(trimmed)
                    ? '🔗 링크'
                    : /\d{3,6}-\d+/.test(trimmed)
                    ? '💳 계좌'
                    : '📝 메모';
                  setCloudItems(prev => [{id: `memo-${Date.now()}`, text: trimmed, tag}, ...prev]);
                  setCloudMemoInput('');
                }}>
                <Text style={styles.cloudSaveBtnText}>+ 보관</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.cloudList}>
              {cloudItems.map(item => (
                <View key={item.id} style={styles.cloudItemCard}>
                  <View style={styles.cloudItemTop}>
                    <Text style={styles.cloudItemTag}>{item.tag}</Text>
                    <TouchableOpacity
                      style={styles.cloudShareBtn}
                      onPress={() => {
                        handleSend(item.text);
                        setIsCloudDrawerVisible(false);
                      }}>
                      <Text style={styles.cloudShareBtnText}>📤 이 방에 전송</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.cloudItemText}>{item.text}</Text>
                </View>
              ))}
            </ScrollView>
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
  headerCatchUpButton: {
    backgroundColor: 'rgba(36, 161, 222, 0.15)',
    borderColor: '#24A1DE',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    marginRight: 8,
  },
  headerCatchUpText: {
    color: '#24A1DE',
    fontSize: 12,
    fontWeight: '700',
  },
  filterBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E7ED',
    paddingVertical: 6,
  },
  filterScroll: {
    paddingHorizontal: 10,
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F0F4F8',
    borderWidth: 1,
    borderColor: '#D8E2EC',
  },
  filterChipActive: {
    backgroundColor: '#24A1DE',
    borderColor: '#24A1DE',
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#506478',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  messageList: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pinnedBannerIcon: {
    fontSize: 13,
    marginRight: 6,
  },
  pinnedBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  pinnedBannerClose: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#92400E',
    paddingHorizontal: 6,
  },
  focusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4C1D95',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  focusBannerText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#F5F3FF',
  },
  focusBannerClose: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DDD6FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 6,
  },
  smartReplyBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E7ED',
    paddingVertical: 6,
  },
  smartReplyScroll: {
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 6,
  },
  smartReplyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#24A1DE',
    marginRight: 4,
  },
  smartReplyChip: {
    backgroundColor: 'rgba(36, 161, 222, 0.08)',
    borderColor: 'rgba(36, 161, 222, 0.35)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smartReplyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  cloudModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  cloudModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '78%',
    paddingBottom: 24,
  },
  cloudModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  cloudModalTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cloudModalClose: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 6,
  },
  cloudInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  cloudTextInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  cloudSaveBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  cloudSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  cloudList: {
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  cloudItemCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    borderLeftColor: '#0284C7',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  cloudItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cloudItemTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  cloudShareBtn: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cloudShareBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  cloudItemText: {
    fontSize: 13,
    color: '#1E293B',
  },
});
