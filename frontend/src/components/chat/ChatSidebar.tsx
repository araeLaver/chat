import { useState } from 'react';
import {
  Box,
  Tabs,
  Tab,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Typography,
  Badge,
  Fab,
  TextField,
  InputAdornment,
  IconButton,
  Chip,
  Divider,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Person,
  Group,
  Add,
  Search,
  Close,
  Bookmark,
  Campaign,
  Lock,
  Star,
  StarBorder,
} from '@mui/icons-material';
import { Avatar } from '../common/Avatar';
import { useRoomStore } from '../../stores/roomStore';
import { roomsApi } from '../../api/rooms';
import { showError } from '../../stores/notificationStore';
import { CreateRoomDialog } from '../rooms/CreateRoomDialog';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

interface ChatSidebarProps {
  onClose?: () => void;
}

const FAVORITE_ROOMS_KEY = 'beam_favorite_rooms_v1';

export function ChatSidebar({ onClose }: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [folderFilter, setFolderFilter] = useState<'ALL' | 'UNREAD' | 'FAVORITES' | 'CHANNEL'>('ALL');
  const [favoriteRoomIds, setFavoriteRoomIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITE_ROOMS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const toggleFavoriteRoom = (roomId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteRoomIds((prev) => {
      const next = prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : [roomId, ...prev];
      try {
        localStorage.setItem(FAVORITE_ROOMS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const {
    rooms,
    conversations,
    currentRoomId,
    currentConversationId,
    sidebarTab,
    setSidebarTab,
    setCurrentRoom,
    setCurrentConversation,
  } = useRoomStore();

  const handleTabChange = (_event: React.SyntheticEvent, newValue: 'rooms' | 'dm' | 'friends') => {
    setSidebarTab(newValue);
  };

  const handleRoomClick = (roomId: string) => {
    setCurrentRoom(roomId);
    onClose?.();
  };

  const handleSavedMessagesClick = async () => {
    try {
      const savedRoom = await roomsApi.getSavedMessagesRoom();
      const roomId = String((savedRoom as any).roomId || savedRoom.id || 'saved');
      setCurrentRoom(roomId);
      onClose?.();
    } catch {
      showError('저장된 메시지 보관함을 불러오지 못했습니다.');
    }
  };

  const handleConversationClick = (conversationId: string) => {
    setCurrentConversation(conversationId);
    onClose?.();
  };

  const unreadRoomCount = rooms.filter((r) => (r.unreadCount || 0) > 0).length;

  // 검색 및 스마트 폴더 필터링 + 즐겨찾기 상단 자동 정렬
  const filteredRooms = rooms
    .filter((room) => {
      const q = searchQuery.toLowerCase();
      const safeName = (room.name || (room as any).roomName || '').toLowerCase();
      const matchesSearch =
        safeName.includes(q) ||
        (room.handle && room.handle.toLowerCase().includes(q));
      if (!matchesSearch) return false;
      if (folderFilter === 'UNREAD') return (room.unreadCount || 0) > 0;
      if (folderFilter === 'FAVORITES') return favoriteRoomIds.includes(String(room.id));
      if (folderFilter === 'CHANNEL') return room.roomType === 'CHANNEL';
      return true;
    })
    .sort((a, b) => {
      const aFav = favoriteRoomIds.includes(String(a.id)) ? 1 : 0;
      const bFav = favoriteRoomIds.includes(String(b.id)) ? 1 : 0;
      return bFav - aFav;
    });

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch = conv.otherUser?.username.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (folderFilter === 'UNREAD') return (conv.unreadCount1 || conv.unreadCount2 || 0) > 0;
    return true;
  });

  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true, locale: ko });
    } catch {
      return '';
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* 검색 */}
      <Box sx={{ p: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="채팅방, @채널 핸들 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: searchQuery && (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearchQuery('')}>
                  <Close fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>

      {/* 1초 스마트 폴더 & 안읽음 필터 바 */}
      <Box sx={{ px: 1, pb: 0.75, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
        <Chip
          label="전체"
          size="small"
          onClick={() => setFolderFilter('ALL')}
          sx={{
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 700,
            cursor: 'pointer',
            bgcolor: folderFilter === 'ALL' ? 'primary.main' : 'action.hover',
            color: folderFilter === 'ALL' ? '#fff' : 'text.secondary',
          }}
        />
        <Chip
          label={`🔴 안읽음${unreadRoomCount > 0 ? ` (${unreadRoomCount})` : ''}`}
          size="small"
          onClick={() => setFolderFilter('UNREAD')}
          sx={{
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 700,
            cursor: 'pointer',
            bgcolor: folderFilter === 'UNREAD' ? '#E11D48' : 'action.hover',
            color: folderFilter === 'UNREAD' ? '#fff' : 'text.secondary',
          }}
        />
        <Chip
          label={`⭐ 즐겨찾기${favoriteRoomIds.length > 0 ? ` (${favoriteRoomIds.length})` : ''}`}
          size="small"
          onClick={() => setFolderFilter('FAVORITES')}
          sx={{
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 700,
            cursor: 'pointer',
            bgcolor: folderFilter === 'FAVORITES' ? '#F59E0B' : 'action.hover',
            color: folderFilter === 'FAVORITES' ? '#fff' : 'text.secondary',
          }}
        />
        <Chip
          label="📢 채널"
          size="small"
          onClick={() => setFolderFilter('CHANNEL')}
          sx={{
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 700,
            cursor: 'pointer',
            bgcolor: folderFilter === 'CHANNEL' ? '#0284C7' : 'action.hover',
            color: folderFilter === 'CHANNEL' ? '#fff' : 'text.secondary',
          }}
        />
      </Box>

      {/* 탭 */}
      <Tabs
        value={sidebarTab}
        onChange={handleTabChange}
        variant="fullWidth"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab
          value="rooms"
          icon={<ChatIcon fontSize="small" />}
          label="채널·그룹"
          sx={{ minHeight: 48 }}
        />
        <Tab
          value="dm"
          icon={<Person fontSize="small" />}
          label="1:1 대화"
          sx={{ minHeight: 48 }}
        />
        <Tab
          value="friends"
          icon={<Group fontSize="small" />}
          label="연락처"
          sx={{ minHeight: 48 }}
        />
      </Tabs>

      {/* 채팅방 목록 */}
      {sidebarTab === 'rooms' && (
        <List sx={{ flex: 1, overflow: 'auto', pt: 0.5 }}>
          {/* 텔레그램 스타일 Saved Messages (나에게 보내기 / 개인 클라우드) 상단 고정 */}
          <ListItemButton onClick={handleSavedMessagesClick}>
            <ListItemAvatar>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bookmark fontSize="small" />
              </Box>
            </ListItemAvatar>
            <ListItemText
              primary="저장된 메시지 (Saved Messages)"
              secondary="나만의 무제한 클라우드 메모 및 파일 보관함"
              primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
              secondaryTypographyProps={{ noWrap: true, fontSize: '0.75rem' }}
            />
          </ListItemButton>
          <Divider sx={{ my: 0.5 }} />

          {filteredRooms.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {searchQuery ? '검색 결과가 없습니다.' : '참여 중인 채널이나 그룹이 없습니다.'}
              </Typography>
            </Box>
          ) : (
            filteredRooms.map((room) => (
              <ListItemButton
                key={room.id}
                selected={currentRoomId === room.id}
                onClick={() => handleRoomClick(room.id)}
              >
                <ListItemAvatar>
                  <Badge
                    badgeContent={room.unreadCount}
                    color="primary"
                    max={99}
                  >
                    <Avatar name={room.name} />
                  </Badge>
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      {room.roomType === 'CHANNEL' && (
                        <Campaign sx={{ fontSize: 16, color: 'primary.main' }} />
                      )}
                      {room.roomType === 'SECRET' && (
                        <Lock sx={{ fontSize: 14, color: 'success.main' }} />
                      )}
                      <Typography
                        variant="body2"
                        fontWeight={room.unreadCount ? 'bold' : 'normal'}
                        noWrap
                      >
                        {room.name}
                      </Typography>
                      {room.handle && (
                        <Chip
                          label={room.handle}
                          size="small"
                          variant="outlined"
                          sx={{ height: 18, fontSize: '0.65rem' }}
                        />
                      )}
                    </Box>
                  }
                  secondary={room.lastMessage || '새 대화방'}
                  secondaryTypographyProps={{ noWrap: true }}
                />
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.25 }}>
                  {room.lastMessageTime && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                      {formatTime(room.lastMessageTime)}
                    </Typography>
                  )}
                  <IconButton
                    size="small"
                    onClick={(e) => toggleFavoriteRoom(String(room.id), e)}
                    title={favoriteRoomIds.includes(String(room.id)) ? '즐겨찾기 해제' : '즐겨찾기 상단 고정'}
                    sx={{ p: 0.2, color: favoriteRoomIds.includes(String(room.id)) ? '#F59E0B' : 'text.disabled' }}
                  >
                    {favoriteRoomIds.includes(String(room.id)) ? (
                      <Star sx={{ fontSize: 15 }} />
                    ) : (
                      <StarBorder sx={{ fontSize: 15 }} />
                    )}
                  </IconButton>
                </Box>
              </ListItemButton>
            ))
          )}
        </List>
      )}

      {/* DM 목록 */}
      {sidebarTab === 'dm' && (
        <List sx={{ flex: 1, overflow: 'auto' }}>
          {filteredConversations.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {searchQuery ? '검색 결과가 없습니다.' : '대화가 없습니다.'}
              </Typography>
            </Box>
          ) : (
            filteredConversations.map((conv) => {
              const unreadCount = conv.unreadCount1 || conv.unreadCount2 || 0;
              return (
                <ListItemButton
                  key={conv.conversationId}
                  selected={currentConversationId === conv.conversationId}
                  onClick={() => handleConversationClick(conv.conversationId)}
                >
                  <ListItemAvatar>
                    <Badge badgeContent={unreadCount} color="primary" max={99}>
                      <Avatar
                        name={conv.otherUser?.username}
                        src={conv.otherUser?.profileImage}
                        isOnline={conv.otherUser?.isOnline}
                        showStatus
                      />
                    </Badge>
                  </ListItemAvatar>
                  <ListItemText
                    primary={conv.otherUser?.username || '알 수 없음'}
                    secondary={conv.lastMessage || '대화 시작하기'}
                    primaryTypographyProps={{
                      fontWeight: unreadCount > 0 ? 'bold' : 'normal',
                      noWrap: true,
                    }}
                    secondaryTypographyProps={{ noWrap: true }}
                  />
                  {conv.lastMessageTime && (
                    <Typography variant="caption" color="text.secondary">
                      {formatTime(conv.lastMessageTime)}
                    </Typography>
                  )}
                </ListItemButton>
              );
            })
          )}
        </List>
      )}

      {/* 친구 목록 */}
      {sidebarTab === 'friends' && (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            @username 또는 전화번호 비공개 연락처 목록
          </Typography>
        </Box>
      )}

      {/* FAB - 새 채팅 */}
      {sidebarTab === 'rooms' && (
        <Fab
          color="primary"
          size="medium"
          onClick={() => setCreateDialogOpen(true)}
          sx={{
            position: 'absolute',
            bottom: 16,
            right: 16,
          }}
        >
          <Add />
        </Fab>
      )}

      {/* 채팅방 생성 다이얼로그 */}
      <CreateRoomDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
      />
    </Box>
  );
}
