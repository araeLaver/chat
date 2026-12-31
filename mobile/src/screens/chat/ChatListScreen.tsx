import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {ChatStackParamList} from '../../navigation';
import {roomsApi} from '../../api';
import type {ChatRoom} from '../../types';
import {Avatar} from '../../components/common/Avatar';
import {formatDistanceToNow} from 'date-fns';
import {ko} from 'date-fns/locale';

type ChatListScreenNavigationProp = NativeStackNavigationProp<
  ChatStackParamList,
  'ChatList'
>;

interface Props {
  navigation: ChatListScreenNavigationProp;
}

export function ChatListScreen({navigation}: Props) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreateVisible, setIsCreateVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');

  const fetchRooms = useCallback(async () => {
    try {
      const response = await roomsApi.getRooms();
      setRooms(Array.isArray(response?.rooms) ? response.rooms : []);
    } catch (error) {
      console.error('Failed to fetch rooms:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    navigation.setOptions({
      title: 'BEAM',
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerNewBtn}
          onPress={() => setIsCreateVisible(true)}
          activeOpacity={0.7}>
          <Text style={styles.headerNewText}>+ 새 채팅</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    fetchRooms();
    const unsubscribe = navigation.addListener('focus', fetchRooms);
    return unsubscribe;
  }, [navigation, fetchRooms]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchRooms();
  };

  const handleCreateRoom = async () => {
    const trimmed = newRoomName.trim();
    if (!trimmed) {
      Alert.alert('알림', '채팅방 이름을 입력해 주세요.');
      return;
    }
    try {
      const created = await roomsApi.createRoom({
        roomName: trimmed,
        roomType: 'PUBLIC',
        maxMembers: 50,
      });
      setNewRoomName('');
      setIsCreateVisible(false);
      fetchRooms();
      navigation.navigate('ChatRoom', {
        roomId: String(created.id),
        roomName: created.name || trimmed,
      });
    } catch {
      Alert.alert('생성 실패', '채팅방을 만들지 못했습니다. 다시 시도해 주세요.');
    }
  };

  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';
    try {
      return formatDistanceToNow(new Date(timestamp), {
        addSuffix: true,
        locale: ko,
      });
    } catch {
      return '';
    }
  };

  const renderRoom = ({item}: {item: ChatRoom}) => (
    <TouchableOpacity
      style={styles.roomItem}
      onPress={() =>
        navigation.navigate('ChatRoom', {
          roomId: String(item.id),
          roomName: item.name,
        })
      }>
      <Avatar name={item.name} size={48} />
      <View style={styles.roomInfo}>
        <View style={styles.roomHeader}>
          <Text style={styles.roomName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.roomTime}>{formatTime(item.lastMessageTime)}</Text>
        </View>
        <View style={styles.roomFooter}>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.lastMessage || '새 대화를 시작해 보세요'}
          </Text>
          {item.unreadCount ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {item.unreadCount > 99 ? '99+' : item.unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#24A1DE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.quickActionBar}>
        <TouchableOpacity
          style={styles.quickActionBtn}
          onPress={() => setIsCreateVisible(true)}>
          <Text style={styles.quickActionText}>💬 새 채팅방</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickActionBtn, styles.quickActionSecondary]}
          onPress={() => (navigation as any).navigate('FriendsTab')}>
          <Text style={styles.quickActionSecondaryText}>👥 친구 · 전화</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={rooms}
        renderItem={renderRoom}
        keyExtractor={(item, idx) => String(item.id ?? `room-${idx}`)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#24A1DE"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>참여 중인 채팅방이 없습니다</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => setIsCreateVisible(true)}>
              <Text style={styles.emptyButtonText}>+ 새 채팅방 만들기</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Modal
        visible={isCreateVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>새 채팅방 만들기</Text>
            <TextInput
              style={styles.modalInput}
              value={newRoomName}
              onChangeText={setNewRoomName}
              placeholder="채팅방 이름을 입력하세요"
              placeholderTextColor="#94A3B8"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsCreateVisible(false)}>
                <Text style={styles.modalCancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCreateBtn}
                onPress={handleCreateRoom}>
                <Text style={styles.modalCreateText}>만들기</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  headerNewBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  headerNewText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    flexGrow: 1,
  },
  quickActionBar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  quickActionBtn: {
    flex: 1,
    backgroundColor: '#24A1DE',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  quickActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  quickActionSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  quickActionSecondaryText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
  },
  roomItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  roomInfo: {
    flex: 1,
    marginLeft: 12,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  roomName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  roomTime: {
    fontSize: 12,
    color: '#94A3B8',
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: '#24A1DE',
    borderRadius: 12,
    minWidth: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 16,
  },
  emptyButton: {
    backgroundColor: '#24A1DE',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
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
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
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
  modalCreateBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#24A1DE',
  },
  modalCreateText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
