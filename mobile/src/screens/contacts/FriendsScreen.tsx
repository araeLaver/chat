import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {friendsApi, roomsApi} from '../../api';
import type {Friend, FriendRequest, UserSearchResult} from '../../types';
import {Avatar} from '../../components/common/Avatar';

export function FriendsScreen() {
  const navigation = useNavigation<any>();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Record<number, boolean>>({});

  const fetchContactsData = useCallback(async () => {
    try {
      setErrorMessage(null);
      const [friendsRes, requestsRes] = await Promise.all([
        friendsApi.getFriends(),
        friendsApi.getPendingRequests().catch(() => [] as FriendRequest[]),
      ]);
      setFriends(Array.isArray(friendsRes) ? friendsRes : []);
      setPendingRequests(Array.isArray(requestsRes) ? requestsRes : []);
    } catch (error: any) {
      console.error('Failed to fetch friends:', error);
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        '연락처를 불러오지 못했습니다. 네트워크를 확인해 주세요.';
      setErrorMessage(msg);
      setFriends([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchContactsData();
  }, [fetchContactsData]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await friendsApi.searchUsers(trimmed);
        const friendIdSet = new Set(friends.map(f => f.friendId));
        setSearchResults(
          (Array.isArray(users) ? users : []).filter(
            u => u.id > 0 && !friendIdSet.has(u.id),
          ),
        );
      } catch (err) {
        console.warn('User search failed:', err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, friends]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchContactsData();
  };

  const handleSendRequest = async (user: UserSearchResult) => {
    try {
      await friendsApi.sendFriendRequest(user.id);
      setSentIds(prev => ({...prev, [user.id]: true}));
      Alert.alert('요청 완료', `${user.displayName || user.username}님에게 친구 요청을 보냈습니다.`);
    } catch (error: any) {
      Alert.alert(
        '요청 실패',
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          '이미 요청했거나 친구 요청을 보낼 수 없습니다.',
      );
    }
  };

  const handleAcceptRequest = async (req: FriendRequest) => {
    try {
      await friendsApi.acceptFriendRequest(req.senderId);
      await fetchContactsData();
    } catch (error: any) {
      Alert.alert('수락 실패', error?.response?.data?.message || '친구 요청 수락에 실패했습니다.');
    }
  };

  const handleRejectRequest = async (req: FriendRequest) => {
    try {
      await friendsApi.rejectFriendRequest(req.senderId);
      setPendingRequests(prev => prev.filter(r => r.senderId !== req.senderId));
    } catch (error: any) {
      Alert.alert('거절 실패', error?.response?.data?.message || '친구 요청 거절에 실패했습니다.');
    }
  };

  const handleStartChat = async (friend: Friend) => {
    try {
      const label = friend.displayName || friend.username;
      const room = await roomsApi.createRoom({
        roomName: `${label}님과의 대화`,
        roomType: 'PRIVATE',
        maxMembers: 2,
      });
      navigation.navigate('ChatTab', {
        screen: 'ChatRoom',
        params: {
          roomId: String(room.id),
          roomName: room.name || label,
          phoneNumber: friend.phoneNumber,
        },
      });
    } catch (error: any) {
      Alert.alert(
        '대화방 열기 실패',
        error?.response?.data?.message || '대화방을 생성하지 못했습니다.',
      );
    }
  };

  const handleFriendOptions = (friend: Friend) => {
    const label = friend.displayName || friend.username;
    Alert.alert(label, '작업을 선택하세요', [
      {text: '1:1 대화 시작', onPress: () => handleStartChat(friend)},
      {
        text: '친구 삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await friendsApi.unfriend(friend.friendId);
            setFriends(prev => prev.filter(f => f.friendId !== friend.friendId));
          } catch {
            Alert.alert('오류', '친구 삭제에 실패했습니다.');
          }
        },
      },
      {
        text: '사용자 차단',
        style: 'destructive',
        onPress: async () => {
          try {
            await friendsApi.blockUser(friend.friendId);
            setFriends(prev => prev.filter(f => f.friendId !== friend.friendId));
            Alert.alert('차단 완료', `${label}님을 차단했습니다.`);
          } catch {
            Alert.alert('오류', '사용자 차단에 실패했습니다.');
          }
        },
      },
      {text: '취소', style: 'cancel'},
    ]);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFriends = (Array.isArray(friends) ? friends : []).filter(
    friend => {
      if (!normalizedQuery) return true;
      const uname = (friend?.username || '').toLowerCase();
      const dname = (friend?.displayName || '').toLowerCase();
      return uname.includes(normalizedQuery) || dname.includes(normalizedQuery);
    },
  );

  const handleCallFriend = async (friend: Friend) => {
    const cleaned = (friend.phoneNumber || '').replace(/[^0-9+*#]/g, '');
    if (!cleaned) {
      Alert.alert('전화번호 없음', '상대방의 전화번호가 등록되어 있지 않습니다.');
      return;
    }
    try {
      await Linking.openURL(`tel:${cleaned}`);
    } catch {
      Alert.alert('전화 연결 실패', '전화 앱을 열지 못했습니다.');
    }
  };

  const renderFriend = ({item}: {item: Friend}) => (
    <TouchableOpacity
      style={styles.friendItem}
      onPress={() => handleStartChat(item)}
      onLongPress={() => handleFriendOptions(item)}>
      <View style={styles.avatarContainer}>
        <Avatar name={item.displayName || item.username || '?'} size={48} />
        {item.isOnline && <View style={styles.onlineIndicator} />}
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>
          {item.displayName || item.username}
        </Text>
        <Text style={styles.friendUsername}>
          @{item.username}{item.phoneNumber ? ` · ${item.phoneNumber}` : ''}
        </Text>
      </View>
      {item.phoneNumber ? (
        <TouchableOpacity
          style={styles.callBadge}
          onPress={() => handleCallFriend(item)}>
          <Text style={styles.callBadgeText}>📞</Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.chatBadge}>
        <Text style={styles.chatBadgeText}>대화</Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#24A1DE" />
        <Text style={styles.loadingText}>연락처를 불러오는 중...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="@username 또는 이름 검색 (2글자 이상 사용자 찾기)"
          placeholderTextColor="#94A3B8"
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {errorMessage && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={filteredFriends}
        renderItem={renderFriend}
        keyExtractor={(item, index) =>
          String(item.friendId ?? item.id ?? `friend-${index}`)
        }
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#24A1DE"
          />
        }
        ListHeaderComponent={
          <View>
            {pendingRequests.length > 0 && (
              <View>
                <Text style={styles.sectionHeader}>
                  받은 친구 요청 {pendingRequests.length}건
                </Text>
                {pendingRequests.map((req, idx) => (
                  <View
                    key={`req-${req.id || req.senderId || idx}`}
                    style={styles.requestItem}>
                    <Avatar name={req.senderUsername || '?'} size={42} />
                    <View style={styles.friendInfo}>
                      <Text style={styles.friendName}>{req.senderUsername}</Text>
                      <Text style={styles.friendUsername}>친구 요청을 보냈습니다</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      onPress={() => handleAcceptRequest(req)}>
                      <Text style={styles.acceptButtonText}>수락</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectButton}
                      onPress={() => handleRejectRequest(req)}>
                      <Text style={styles.rejectButtonText}>거절</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {searchQuery.trim().length >= 2 && (
              <View>
                <Text style={styles.sectionHeader}>
                  새 사용자 검색 {isSearching ? '(검색 중...)' : `${searchResults.length}명`}
                </Text>
                {!isSearching && searchResults.length === 0 ? (
                  <Text style={styles.noSearchResult}>
                    일치하는 새 사용자가 없습니다
                  </Text>
                ) : (
                  searchResults.map((user, idx) => (
                    <View
                      key={`search-${user.id || idx}`}
                      style={styles.friendItem}>
                      <Avatar name={user.displayName || user.username} size={44} />
                      <View style={styles.friendInfo}>
                        <Text style={styles.friendName}>
                          {user.displayName || user.username}
                        </Text>
                        <Text style={styles.friendUsername}>@{user.username}</Text>
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.addButton,
                          sentIds[user.id] && styles.addButtonDisabled,
                        ]}
                        disabled={Boolean(sentIds[user.id])}
                        onPress={() => handleSendRequest(user)}>
                        <Text style={styles.addButtonText}>
                          {sentIds[user.id] ? '요청됨' : '+ 추가'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            )}

            <Text style={styles.sectionHeader}>
              내 친구 {filteredFriends.length}명
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {searchQuery ? '일치하는 친구가 없습니다' : '아직 등록된 친구가 없습니다'}
            </Text>
            <Text style={styles.emptySubtitle}>
              상단 검색창에 @username을 2글자 이상 입력해 친구를 찾아보세요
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
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  searchContainer: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    marginRight: 10,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    flexGrow: 1,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#F0F9FF',
  },
  avatarContainer: {
    position: 'relative',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  friendInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  friendUsername: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  chatBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  callBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 6,
  },
  callBadgeText: {
    fontSize: 13,
  },
  chatBadgeText: {
    color: '#0284C7',
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: '#24A1DE',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  acceptButton: {
    backgroundColor: '#24A1DE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  rejectButton: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  rejectButtonText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  noSearchResult: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 13,
    color: '#94A3B8',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
});
