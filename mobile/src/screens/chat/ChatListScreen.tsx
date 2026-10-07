import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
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

  const fetchRooms = async () => {
    try {
      const response = await roomsApi.getRooms();
      setRooms(response.rooms || []);
    } catch (error) {
      console.error('Failed to fetch rooms:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchRooms();
  };

  const handleRoomPress = (room: ChatRoom) => {
    navigation.navigate('ChatRoom', {roomId: room.id, roomName: room.name});
  };

  const handleSavedMessagesPress = async () => {
    try {
      const saved = await roomsApi.getSavedMessagesRoom();
      const id = String((saved as any).roomId || saved.id || 'saved');
      navigation.navigate('ChatRoom', {
        roomId: id,
        roomName: '저장된 메시지 (Saved Messages)',
      });
    } catch {
      navigation.navigate('ChatRoom', {
        roomId: 'saved',
        roomName: '저장된 메시지 (Saved Messages)',
      });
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
      onPress={() => handleRoomPress(item)}>
      <Avatar name={item.name} size={50} />
      <View style={styles.roomInfo}>
        <View style={styles.roomHeader}>
          <Text style={styles.roomName} numberOfLines={1}>
            {(item as any).roomType === 'CHANNEL' ? '📢 ' : (item as any).roomType === 'SECRET' ? '🔒 ' : ''}
            {item.name}
          </Text>
          <Text style={styles.roomTime}>{formatTime(item.lastMessageTime)}</Text>
        </View>
        <View style={styles.roomFooter}>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.lastMessage || '새 대화를 시작해보세요'}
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
      <FlatList
        data={rooms}
        renderItem={renderRoom}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <TouchableOpacity
            style={[styles.roomItem, styles.savedMessagesItem]}
            onPress={handleSavedMessagesPress}>
            <View style={styles.savedAvatar}>
              <Text style={styles.savedAvatarIcon}>🔖</Text>
            </View>
            <View style={styles.roomInfo}>
              <Text style={styles.roomName}>저장된 메시지 (Saved Messages)</Text>
              <Text style={styles.lastMessage} numberOfLines={1}>
                나만의 무제한 클라우드 메모 및 파일 보관함
              </Text>
            </View>
          </TouchableOpacity>
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#24A1DE"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>참여 중인 채널이나 그룹이 없습니다</Text>
            <Text style={styles.emptySubtext}>
              새로운 채널, 슈퍼그룹 또는 비밀채팅을 시작해보세요
            </Text>
          </View>
        }
      />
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
  list: {
    flexGrow: 1,
  },
  roomItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F4F8',
  },
  savedMessagesItem: {
    backgroundColor: '#F7FAFC',
  },
  savedAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#24A1DE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savedAvatarIcon: {
    fontSize: 22,
  },
  roomInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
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
    color: '#17212B',
    flex: 1,
  },
  roomTime: {
    fontSize: 12,
    color: '#708499',
    marginLeft: 8,
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#708499',
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: '#24A1DE',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  unreadCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    color: '#17212B',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#708499',
  },
});
