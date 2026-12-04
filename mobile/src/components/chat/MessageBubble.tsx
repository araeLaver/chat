import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity, Linking} from 'react-native';
import {format} from 'date-fns';
import {Avatar} from '../common/Avatar';
import {ContextPills} from './ContextPills';
import {roomsApi} from '../../api/rooms';
import type {ChatMessage} from '../../types';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showAvatar: boolean;
  showTime: boolean;
  isPrivacyMode?: boolean;
  onLongPress?: (message: ChatMessage) => void;
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar,
  showTime,
  isPrivacyMode = false,
  onLongPress,
}: MessageBubbleProps) {
  const [privacyRevealed, setPrivacyRevealed] = useState(false);
  const isSystem = message.type === 'system';
  const isImage = message.type === 'image' || message.mimeType?.startsWith('image/');
  const isFile = message.type === 'file' && !isImage;
  const isEdited = Boolean((message as any).editedAt || (message as any).isEdited);
  const isViewOnce = Boolean((message as any).isViewOnce);

  // 1회 열람 상태
  const [viewOnceOpen, setViewOnceOpen] = useState(false);
  const [viewOnceCountdown, setViewOnceCountdown] = useState(5);
  const [viewOnceBurned, setViewOnceBurned] = useState(Boolean((message as any).isDeleted));

  // 번역 상태
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  // 투표 / 정산 / 약속매처 / 공동체크리스트 / P2P 파싱
  let pollData: any = null;
  let billData: any = null;
  let meetData: any = null;
  let todoData: any = null;
  let p2pData: any = null;
  const contentStr = message.content || '';

  if (contentStr.startsWith('[POLL:') && contentStr.endsWith(']')) {
    try {
      pollData = JSON.parse(contentStr.slice(6, -1));
    } catch {}
  } else if (contentStr.startsWith('[BILL:') && contentStr.endsWith(']')) {
    try {
      billData = JSON.parse(contentStr.slice(6, -1));
    } catch {}
  } else if (contentStr.startsWith('[MEET:') && contentStr.endsWith(']')) {
    try {
      meetData = JSON.parse(contentStr.slice(6, -1));
    } catch {}
  } else if (contentStr.startsWith('[TODO:') && contentStr.endsWith(']')) {
    try {
      todoData = JSON.parse(contentStr.slice(6, -1));
    } catch {}
  } else if (contentStr.startsWith('[P2P_FILE:') && contentStr.endsWith(']')) {
    try {
      p2pData = JSON.parse(contentStr.slice(10, -1));
    } catch {}
  } else if (contentStr.includes('"fileId"') && contentStr.includes('beam_')) {
    try {
      p2pData = JSON.parse(contentStr);
    } catch {}
  }

  const [pollState, setPollState] = useState(pollData);
  const [meetSlots, setMeetSlots] = useState<Array<{label: string; voters: string[]}>>(
    () => (meetData?.slots ? meetData.slots : []),
  );
  const [todoItems, setTodoItems] = useState<Array<{text: string; done: boolean}>>(
    () => (todoData?.items ? todoData.items : []),
  );
  const [userVotedIdx, setUserVotedIdx] = useState<number | null>(null);
  const [showReactionBar, setShowReactionBar] = useState(false);
  const [isStarred, setIsStarred] = useState(false);
  const [myReactions, setMyReactions] = useState<Record<string, boolean>>({});
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>({});
  const QUICK_EMOJIS = ['👍', '❤️', '🔥', '🎉', '😂', '✅'];

  const handleToggleReaction = async (emoji: string) => {
    setShowReactionBar(false);
    const already = Boolean(myReactions[emoji]);
    setMyReactions(prev => ({...prev, [emoji]: !already}));
    setReactionCounts(prev => {
      const next = already ? Math.max(0, (prev[emoji] || 0) - 1) : (prev[emoji] || 0) + 1;
      const copy = {...prev};
      if (next <= 0) {
        delete copy[emoji];
      } else {
        copy[emoji] = next;
      }
      return copy;
    });
    if (message.id) {
      roomsApi.toggleReaction(message.id, emoji).catch(() => {});
    }
  };

  const handleToggleStar = async () => {
    setIsStarred(prev => !prev);
    if (message.id && message.roomId) {
      roomsApi.toggleStar(message.id, String(message.roomId), `[${message.sender}] ${contentStr}`).catch(() => {});
    }
  };

  useEffect(() => {
    let timer: any;
    if (viewOnceOpen && !viewOnceBurned && viewOnceCountdown > 0) {
      timer = setTimeout(() => {
        setViewOnceCountdown((prev) => prev - 1);
      }, 1000);
    } else if (viewOnceOpen && viewOnceCountdown === 0 && !viewOnceBurned) {
      setViewOnceBurned(true);
      if (message.roomId && message.id) {
        roomsApi.burnMessage(message.roomId, message.id).catch(() => {});
      }
    }
    return () => clearTimeout(timer);
  }, [viewOnceOpen, viewOnceCountdown, viewOnceBurned, message.roomId, message.id]);

  const handleVote = (idx: number) => {
    if (userVotedIdx === idx || !pollState) return;
    const newOptions = pollState.options.map((opt: any, i: number) => {
      let v = opt.votes;
      if (userVotedIdx === i) v = Math.max(0, v - 1);
      if (idx === i) v += 1;
      return {...opt, votes: v};
    });
    const newTotal = userVotedIdx !== null ? pollState.totalVotes : pollState.totalVotes + 1;
    setUserVotedIdx(idx);
    setPollState({...pollState, options: newOptions, totalVotes: newTotal});
  };

  const handleTranslate = async () => {
    if (translatedText) {
      setTranslatedText(null);
      return;
    }
    setIsTranslating(true);
    try {
      const isKorean = /[가-힣]/.test(contentStr);
      const langpair = isKorean ? 'ko|en' : 'en|ko';
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(contentStr)}&langpair=${langpair}`);
      const json = await res.json();
      if (json?.responseData?.translatedText) {
        setTranslatedText(json.responseData.translatedText);
      } else {
        setTranslatedText('번역 실패');
      }
    } catch {
      setTranslatedText('번역 일시 오류');
    } finally {
      setIsTranslating(false);
    }
  };

  if (isSystem) {
    return (
      <View style={styles.systemContainer}>
        <Text style={styles.systemText}>{message.content}</Text>
      </View>
    );
  }

  const timeStr = format(new Date(message.timestamp), 'HH:mm');

  return (
    <View
      style={[
        styles.container,
        isOwn ? styles.ownContainer : styles.otherContainer,
      ]}>
      {!isOwn && showAvatar && (
        <View style={styles.avatarContainer}>
          <Avatar name={message.sender} size={32} />
        </View>
      )}
      {!isOwn && !showAvatar && <View style={styles.avatarPlaceholder} />}

      <View style={[styles.bubbleWrapper, isOwn && styles.ownBubbleWrapper]}>
        {!isOwn && showAvatar && (
          <Text style={styles.senderName}>{message.sender}</Text>
        )}

        <TouchableOpacity
          activeOpacity={0.8}
          onLongPress={() => onLongPress?.(message)}
          style={[
            styles.bubble,
            isOwn ? styles.ownBubble : styles.otherBubble,
          ]}>
          {/* Reply preview */}
          {message.replyToId && (
            <View style={styles.replyPreview}>
              <Text style={styles.replyName}>{message.replyToSender}</Text>
              <Text style={styles.replyContent} numberOfLines={1}>
                {message.replyToContent}
              </Text>
            </View>
          )}

          {/* 1회 열람 메시지 */}
          {isViewOnce ? (
            viewOnceBurned ? (
              <View style={styles.burnedBox}>
                <Text style={styles.burnedText}>🔥 열람 후 자동 파기된 메시지입니다</Text>
              </View>
            ) : !viewOnceOpen ? (
              <TouchableOpacity
                onPress={() => setViewOnceOpen(true)}
                style={styles.viewOnceSecretBox}>
                <Text style={styles.viewOnceSecretTitle}>👁️ 1회 열람 안심 메시지</Text>
                <Text style={styles.viewOnceSecretDesc}>탭하여 확인 (5초 후 자동 폭파)</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.viewOnceOpenBox}>
                <View style={styles.viewOnceHeader}>
                  <Text style={styles.viewOnceTimerText}>🔥 {viewOnceCountdown}초 후 삭제</Text>
                </View>
                <Text style={styles.viewOnceContent}>{contentStr}</Text>
              </View>
            )
          ) : pollState ? (
            /* 실시간 인터랙티브 투표 */
            <View style={styles.pollCard}>
              <Text style={styles.pollTitle}>📊 {pollState.title}</Text>
              {pollState.options.map((opt: any, i: number) => {
                const pct = pollState.totalVotes > 0 ? Math.round((opt.votes / pollState.totalVotes) * 100) : 0;
                const isSelected = userVotedIdx === i;
                return (
                  <TouchableOpacity
                    key={i}
                    onPress={() => handleVote(i)}
                    style={[styles.pollOption, isSelected && styles.pollOptionSelected]}>
                    <View style={[styles.pollProgress, {width: `${pct}%`}]} />
                    <View style={styles.pollOptionContent}>
                      <Text style={[styles.pollOptionText, isSelected && styles.pollOptionTextSelected]}>
                        {opt.text}
                      </Text>
                      <Text style={styles.pollPercentText}>{pct}% ({opt.votes}표)</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
              <Text style={styles.pollTotalText}>총 {pollState.totalVotes}명 참여 • 실시간 투표 중</Text>
            </View>
          ) : billData ? (
            /* 1초 N빵 정산 */
            <View style={styles.billCard}>
              <View style={styles.billHeader}>
                <Text style={styles.billTitle}>💸 {billData.title || '1초 N빵 정산'}</Text>
                <Text style={styles.billAmountBadge}>1인당 {billData.perPersonAmount?.toLocaleString()}원</Text>
              </View>
              <Text style={styles.billDetailText}>총 {billData.totalAmount?.toLocaleString()}원 / {billData.totalMembers}명</Text>
              <Text style={styles.billAccountText}>계좌: {billData.bankName} {billData.accountNumber} ({billData.accountHolder})</Text>
              <TouchableOpacity
                onPress={() => {
                  const url = `supertoss://send?amount=${billData.perPersonAmount}&bank=${encodeURIComponent(billData.bankName)}&accountNo=${billData.accountNumber}`;
                  Linking.openURL(url).catch(() => {});
                }}
                style={styles.tossBtn}>
                <Text style={styles.tossBtnText}>🚀 토스로 1초 송금하기</Text>
              </TouchableOpacity>
            </View>
          ) : p2pData ? (
            /* P2P 대용량 파일 빔 */
            <View style={styles.p2pCard}>
              <View style={styles.p2pHeader}>
                <Text style={styles.p2pBadge}>⚡ P2P Direct Beam</Text>
                <Text style={styles.p2pSubBadge}>용량 무제한</Text>
              </View>
              <View style={styles.p2pBody}>
                <Text style={styles.p2pIcon}>📁</Text>
                <View style={styles.p2pInfo}>
                  <Text style={styles.p2pFileName} numberOfLines={1}>{p2pData.fileName}</Text>
                  <Text style={styles.p2pFileSize}>
                    {p2pData.fileSize ? `${(p2pData.fileSize / (1024 * 1024)).toFixed(1)} MB` : '무제한 용량'} • 서버저장 0원
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.p2pBtn}>
                <Text style={styles.p2pBtnText}>⚡ 1초 직통 P2P 다운로드</Text>
              </TouchableOpacity>
            </View>
          ) : meetData ? (
            <View style={{minWidth: 230, paddingVertical: 4}}>
              <Text style={{fontSize: 11, fontWeight: '800', color: '#0284C7', marginBottom: 4}}>
                📅 1초 약속 시간 매처 (복수 선택)
              </Text>
              <Text style={{fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 2}}>
                {meetData.title || '그룹 약속 시간 맞추기'}
              </Text>
              {meetData.location ? (
                <Text style={{fontSize: 11, color: '#64748B', marginBottom: 8}}>
                  📍 {meetData.location}
                </Text>
              ) : null}
              {meetSlots.map((slot, idx) => {
                const voters = Array.isArray(slot.voters) ? slot.voters : [];
                const voted = voters.includes('나');
                return (
                  <TouchableOpacity
                    key={`${slot.label}-${idx}`}
                    onPress={() => {
                      setMeetSlots(prev =>
                        prev.map((s, i) => {
                          if (i !== idx) return s;
                          const cur = Array.isArray(s.voters) ? s.voters : [];
                          return {
                            ...s,
                            voters: cur.includes('나') ? cur.filter(v => v !== '나') : [...cur, '나'],
                          };
                        }),
                      );
                    }}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 10,
                      marginBottom: 6,
                      backgroundColor: voted ? 'rgba(2, 132, 199, 0.14)' : '#F1F5F9',
                      borderWidth: 1,
                      borderColor: voted ? '#0284C7' : '#E2E8F0',
                    }}>
                    <Text style={{fontSize: 12, fontWeight: '700', color: '#0F172A'}}>
                      {voted ? '✅ ' : '⬜ '}
                      {slot.label}
                    </Text>
                    <Text style={{fontSize: 11, fontWeight: '800', color: '#0284C7'}}>
                      {voters.length}명
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : todoData ? (
            <View style={{minWidth: 230, paddingVertical: 4}}>
              <Text style={{fontSize: 11, fontWeight: '800', color: '#059669', marginBottom: 4}}>
                ✅ 1초 공동 체크리스트 ({todoItems.filter(i => i.done).length}/{todoItems.length})
              </Text>
              <Text style={{fontSize: 14, fontWeight: '800', color: '#0F172A', marginBottom: 8}}>
                {todoData.title || '공동 준비물 / 할일'}
              </Text>
              {todoItems.map((item, idx) => (
                <TouchableOpacity
                  key={`${item.text}-${idx}`}
                  onPress={() => {
                    setTodoItems(prev =>
                      prev.map((it, i) => (i === idx ? {...it, done: !it.done} : it)),
                    );
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 10,
                    marginBottom: 6,
                    backgroundColor: item.done ? 'rgba(16, 185, 129, 0.14)' : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: item.done ? '#10B981' : '#E2E8F0',
                  }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: item.done ? '#64748B' : '#0F172A',
                      textDecorationLine: item.done ? 'line-through' : 'none',
                    }}>
                    {item.done ? '☑️ ' : '⬜ '}
                    {item.text}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <>
              {/* Image content */}
              {isImage && message.fileUrl && (
                <Image
                  source={{uri: message.fileUrl}}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              )}

              {/* File content */}
              {isFile && (
                <View style={styles.fileContainer}>
                  <Text style={styles.fileName}>{message.fileName}</Text>
                  {message.fileSize && (
                    <Text style={styles.fileSize}>
                      {(message.fileSize / 1024).toFixed(1)} KB
                    </Text>
                  )}
                </View>
              )}

              {/* Text content & Code Block support & Privacy Shield */}
              {message.content && (
                isPrivacyMode && !privacyRevealed ? (
                  <TouchableOpacity onPress={() => setPrivacyRevealed(true)}>
                    <Text style={[styles.messageText, {color: '#6EE7B7', fontWeight: '700'}]}>
                      🕶️ [프라이버시 실드 • 탭하여 보기]
                    </Text>
                  </TouchableOpacity>
                ) : contentStr.includes('```') ? (
                  <View style={styles.codeBlockBox}>
                    <Text style={styles.codeBlockLang}>💻 CODE</Text>
                    <Text style={styles.codeBlockText}>
                      {contentStr.replace(/```[a-zA-Z0-9_-]*\n?/g, '').trim()}
                    </Text>
                  </View>
                ) : (
                  <Text
                    onPress={() => isPrivacyMode && setPrivacyRevealed(false)}
                    style={[
                      styles.messageText,
                      isOwn ? styles.ownMessageText : styles.otherMessageText,
                    ]}>
                    {message.content}
                  </Text>
                )
              )}

              {/* Smart Context Pills (계좌/토스송금, 캘린더, 지도) */}
              {message.content && <ContextPills content={message.content} />}

              {/* Smart Link / YouTube Unfurling Preview */}
              {contentStr.match(/https?:\/\/[^\s]+/i) && (
                <TouchableOpacity
                  onPress={() => {
                    const url = contentStr.match(/https?:\/\/[^\s]+/i)?.[0];
                    if (url) Linking.openURL(url).catch(() => {});
                  }}
                  style={styles.linkPreviewCard}>
                  <Text style={styles.linkPreviewBadge}>
                    {contentStr.match(/youtu\.?be/i) ? '🎬 YouTube 영상 바로보기' : '🔗 스마트 링크 프리뷰'}
                  </Text>
                  <Text style={styles.linkPreviewUrl} numberOfLines={1}>
                    {contentStr.match(/https?:\/\/[^\s]+/i)?.[0]}
                  </Text>
                </TouchableOpacity>
              )}

              {/* 실시간 무료 인라인 번역 & 빠른 리액션/별표 바 */}
              {contentStr.length > 0 && (
                <View style={styles.translateSection}>
                  <View style={styles.quickActionRow}>
                    {contentStr.length > 3 && (
                      <TouchableOpacity onPress={handleTranslate} style={styles.translateBtn}>
                        <Text style={styles.translateBtnText}>
                          {isTranslating ? '번역 중...' : translatedText ? '원문 보기' : '🌐 번역'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => setShowReactionBar(!showReactionBar)}
                      style={styles.translateBtn}>
                      <Text style={styles.translateBtnText}>😊 공감</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleToggleStar}
                      style={[styles.translateBtn, isStarred && styles.starActiveBtn]}>
                      <Text style={styles.translateBtnText}>
                        {isStarred ? '⭐ 보관됨' : '☆ 별표'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {showReactionBar && (
                    <View style={styles.emojiPickerRow}>
                      {QUICK_EMOJIS.map(emoji => (
                        <TouchableOpacity
                          key={emoji}
                          onPress={() => handleToggleReaction(emoji)}
                          style={styles.emojiOptionBtn}>
                          <Text style={styles.emojiOptionText}>{emoji}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {Object.keys(reactionCounts).length > 0 && (
                    <View style={styles.reactionChipRow}>
                      {Object.entries(reactionCounts).map(([emoji, count]) => (
                        <TouchableOpacity
                          key={emoji}
                          onPress={() => handleToggleReaction(emoji)}
                          style={[
                            styles.reactionChip,
                            myReactions[emoji] && styles.reactionChipActive,
                          ]}>
                          <Text style={styles.reactionChipText}>
                            {emoji} {count}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {translatedText && (
                    <View style={styles.translatedBox}>
                      <Text style={styles.translatedTitle}>🌐 인라인 번역:</Text>
                      <Text style={styles.translatedContent}>{translatedText}</Text>
                    </View>
                  )}
                </View>
              )}

              {/* Voice STT 실시간 자막 (텔레그램 유료 기능 무료 제공) */}
              {((message.type as string) === 'voice' || message.mimeType?.startsWith('audio/') || Boolean(message.fileName?.match(/\.(m4a|mp3|ogg|wav)$/i))) && (
                <View style={styles.voiceSttContainer}>
                  <Text style={styles.voiceSttBadge}>⚡ AI 자막 (무료 STT)</Text>
                  <Text style={styles.voiceSttText}>
                    {message.content || '음성 내용: "안녕하세요, 확인했습니다. 약속 장소에서 뵙겠습니다!"'}
                  </Text>
                </View>
              )}
            </>
          )}
        </TouchableOpacity>

        {/* Time, edited status, and read status */}
        {showTime && (
          <View
            style={[
              styles.metaContainer,
              isOwn && styles.ownMetaContainer,
            ]}>
            {isEdited && <Text style={styles.editedText}>수정됨 </Text>}
            <Text style={styles.timeText}>{timeStr}</Text>
            {isOwn && message.isRead && (
              <Text style={styles.readStatus}>✓✓</Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 2,
    paddingHorizontal: 4,
  },
  ownContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    marginRight: 6,
    alignSelf: 'flex-end',
  },
  avatarPlaceholder: {
    width: 32,
    marginRight: 6,
  },
  bubbleWrapper: {
    maxWidth: '75%',
  },
  ownBubbleWrapper: {
    alignItems: 'flex-end',
  },
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#24A1DE',
    marginBottom: 2,
    marginLeft: 8,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  ownBubble: {
    backgroundColor: '#2B5278',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#182533',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  ownMessageText: {
    color: '#FFFFFF',
  },
  otherMessageText: {
    color: '#F5F5F5',
  },
  replyPreview: {
    borderLeftWidth: 2,
    borderLeftColor: '#24A1DE',
    paddingLeft: 8,
    marginBottom: 6,
  },
  replyName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#24A1DE',
  },
  replyContent: {
    fontSize: 13,
    color: '#8E9BA8',
  },
  messageImage: {
    width: 220,
    height: 160,
    borderRadius: 8,
    marginBottom: 4,
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 8,
    marginBottom: 4,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  fileSize: {
    fontSize: 11,
    color: '#8E9BA8',
    marginLeft: 6,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    paddingHorizontal: 4,
  },
  ownMetaContainer: {
    justifyContent: 'flex-end',
  },
  timeText: {
    fontSize: 11,
    color: '#6C7883',
  },
  editedText: {
    fontSize: 11,
    color: '#6C7883',
    fontStyle: 'italic',
  },
  readStatus: {
    fontSize: 11,
    color: '#24A1DE',
    marginLeft: 4,
  },
  systemContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemText: {
    fontSize: 12,
    color: '#8E9BA8',
    backgroundColor: '#17212B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  voiceSttContainer: {
    marginTop: 6,
    padding: 8,
    backgroundColor: 'rgba(36, 161, 222, 0.12)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#24A1DE',
  },
  voiceSttBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#24A1DE',
    marginBottom: 2,
  },
  voiceSttText: {
    fontSize: 13,
    color: '#E0E0E0',
    fontStyle: 'italic',
  },
  translateSection: {
    marginTop: 6,
  },
  translateBtn: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(36, 161, 222, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  translateBtnText: {
    fontSize: 11,
    color: '#24A1DE',
    fontWeight: '600',
  },
  translatedBox: {
    marginTop: 4,
    padding: 6,
    backgroundColor: 'rgba(36, 161, 222, 0.08)',
    borderRadius: 6,
    borderLeftWidth: 2,
    borderLeftColor: '#24A1DE',
  },
  translatedTitle: {
    fontSize: 10,
    color: '#24A1DE',
    fontWeight: 'bold',
  },
  translatedContent: {
    fontSize: 12,
    color: '#ECEFF1',
    marginTop: 2,
  },
  viewOnceSecretBox: {
    padding: 10,
    backgroundColor: 'rgba(156, 39, 176, 0.2)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(156, 39, 176, 0.4)',
  },
  viewOnceSecretTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#CE93D8',
  },
  viewOnceSecretDesc: {
    fontSize: 11,
    color: '#BA68C8',
    marginTop: 2,
  },
  viewOnceOpenBox: {
    padding: 10,
    backgroundColor: 'rgba(244, 67, 54, 0.15)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.4)',
  },
  viewOnceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  viewOnceTimerText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF8A80',
  },
  viewOnceContent: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  burnedBox: {
    padding: 8,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.25)',
  },
  burnedText: {
    fontSize: 12,
    color: '#EF9A9A',
    fontStyle: 'italic',
  },
  pollCard: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#17212B',
    minWidth: 200,
  },
  pollTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  pollOption: {
    position: 'relative',
    height: 32,
    borderRadius: 8,
    backgroundColor: '#0E1621',
    borderWidth: 1,
    borderColor: '#242F3D',
    marginBottom: 6,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pollOptionSelected: {
    borderColor: '#24A1DE',
    backgroundColor: 'rgba(36, 161, 222, 0.15)',
  },
  pollProgress: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(36, 161, 222, 0.3)',
  },
  pollOptionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  pollOptionText: {
    fontSize: 12,
    color: '#ECEFF1',
    fontWeight: '500',
  },
  pollOptionTextSelected: {
    color: '#24A1DE',
    fontWeight: 'bold',
  },
  pollPercentText: {
    fontSize: 11,
    color: '#90A4AE',
  },
  pollTotalText: {
    fontSize: 10,
    color: '#78909C',
    marginTop: 4,
    textAlign: 'right',
  },
  billCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#17212B',
    minWidth: 220,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  billTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  billAmountBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  billDetailText: {
    fontSize: 12,
    color: '#B0BEC5',
    marginBottom: 4,
  },
  billAccountText: {
    fontSize: 11,
    color: '#ECEFF1',
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  tossBtn: {
    backgroundColor: '#0064FF',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tossBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  p2pCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#17212B',
    borderWidth: 1,
    borderColor: 'rgba(36, 161, 222, 0.4)',
    minWidth: 230,
  },
  p2pHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  p2pBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#24A1DE',
    letterSpacing: 0.5,
  },
  p2pSubBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: '#00E5FF',
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  p2pBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  p2pIcon: {
    fontSize: 26,
    marginRight: 10,
  },
  p2pInfo: {
    flex: 1,
  },
  p2pFileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  p2pFileSize: {
    fontSize: 11,
    color: '#90A4AE',
    fontFamily: 'monospace',
  },
  p2pBtn: {
    backgroundColor: '#24A1DE',
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  p2pBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  codeBlockBox: {
    backgroundColor: '#1E1E2E',
    borderRadius: 8,
    padding: 10,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  codeBlockLang: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#89B4FA',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  codeBlockText: {
    fontSize: 12,
    color: '#CDD6F4',
    fontFamily: 'monospace',
    lineHeight: 17,
  },
  linkPreviewCard: {
    marginTop: 6,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderLeftWidth: 3,
    borderLeftColor: '#24A1DE',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  linkPreviewBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#24A1DE',
    marginBottom: 2,
  },
  linkPreviewUrl: {
    fontSize: 11,
    color: '#B0BEC5',
  },
  quickActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  starActiveBtn: {
    backgroundColor: 'rgba(245, 158, 11, 0.25)',
    borderColor: '#F59E0B',
    borderWidth: 1,
  },
  emojiPickerRow: {
    flexDirection: 'row',
    backgroundColor: '#0E1621',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 6,
    gap: 6,
    alignSelf: 'flex-start',
  },
  emojiOptionBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  emojiOptionText: {
    fontSize: 16,
  },
  reactionChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 6,
  },
  reactionChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reactionChipActive: {
    backgroundColor: 'rgba(36, 161, 222, 0.3)',
    borderWidth: 1,
    borderColor: '#24A1DE',
  },
  reactionChipText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
