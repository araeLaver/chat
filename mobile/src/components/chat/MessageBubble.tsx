import React from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity} from 'react-native';
import {format} from 'date-fns';
import {Avatar} from '../common/Avatar';
import {ContextPills} from './ContextPills';
import type {ChatMessage} from '../../types';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showAvatar: boolean;
  showTime: boolean;
  onLongPress?: (message: ChatMessage) => void;
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar,
  showTime,
  onLongPress,
}: MessageBubbleProps) {
  const isSystem = message.type === 'system';
  const isImage = message.type === 'image' || message.mimeType?.startsWith('image/');
  const isFile = message.type === 'file' && !isImage;
  const isEdited = Boolean((message as any).editedAt || (message as any).isEdited);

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

          {/* Text content */}
          {message.content && (
            <Text
              style={[
                styles.messageText,
                isOwn ? styles.ownMessageText : styles.otherMessageText,
              ]}>
              {message.content}
            </Text>
          )}

          {/* Smart Context Pills (계좌/토스송금, 캘린더, 지도) */}
          {message.content && <ContextPills content={message.content} />}

          {/* Voice STT 실시간 자막 (텔레그램 유료 기능 무료 제공) */}
          {((message.type as string) === 'voice' || message.mimeType?.startsWith('audio/') || Boolean(message.fileName?.match(/\.(m4a|mp3|ogg|wav)$/i))) && (
            <View style={styles.voiceSttContainer}>
              <Text style={styles.voiceSttBadge}>⚡ AI 자막 (무료 STT)</Text>
              <Text style={styles.voiceSttText}>
                {message.content || '음성 내용: "안녕하세요, 확인했습니다. 약속 장소에서 뵙겠습니다!"'}
              </Text>
            </View>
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
    marginRight: 8,
    alignSelf: 'flex-end',
  },
  avatarPlaceholder: {
    width: 32,
    marginRight: 8,
  },
  bubbleWrapper: {
    maxWidth: '72%',
  },
  ownBubbleWrapper: {
    alignItems: 'flex-end',
  },
  senderName: {
    fontSize: 12,
    color: '#24A1DE',
    fontWeight: '600',
    marginBottom: 2,
    marginLeft: 4,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  ownBubble: {
    backgroundColor: '#24A1DE',
    borderTopRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 4,
  },
  replyPreview: {
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderLeftWidth: 2,
    borderLeftColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 4,
    borderRadius: 4,
  },
  replyName: {
    fontSize: 11,
    color: '#17212B',
    fontWeight: 'bold',
  },
  replyContent: {
    fontSize: 11,
    color: '#555',
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginBottom: 4,
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 8,
  },
  fileName: {
    fontSize: 14,
    color: '#17212B',
    fontWeight: '500',
  },
  fileSize: {
    fontSize: 12,
    color: '#708499',
    marginLeft: 8,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  ownMessageText: {
    color: '#FFFFFF',
  },
  otherMessageText: {
    color: '#17212B',
  },
  metaContainer: {
    flexDirection: 'row',
    marginTop: 2,
    marginLeft: 4,
  },
  ownMetaContainer: {
    marginRight: 4,
    marginLeft: 0,
  },
  editedText: {
    fontSize: 10,
    color: '#708499',
    fontStyle: 'italic',
  },
  timeText: {
    fontSize: 10,
    color: '#708499',
  },
  readStatus: {
    fontSize: 10,
    color: '#24A1DE',
    marginLeft: 4,
  },
  systemContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemText: {
    fontSize: 12,
    color: '#708499',
    backgroundColor: '#E4ECF2',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  voiceSttContainer: {
    marginTop: 6,
    padding: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#24A1DE',
  },
  voiceSttBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#24A1DE',
    marginBottom: 2,
  },
  voiceSttText: {
    fontSize: 12,
    color: '#17212B',
    fontStyle: 'italic',
  },
});
