import React from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity} from 'react-native';
import {format} from 'date-fns';
import {Avatar} from '../common/Avatar';
import type {ChatMessage} from '../../types';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showAvatar: boolean;
  showTime: boolean;
  onLongPress?: (message: ChatMessage) => void;
}

function formatSafeTime(timestamp?: string): string {
  if (!timestamp) return '';
  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';
    return format(date, 'HH:mm');
  } catch {
    return '';
  }
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar,
  showTime,
  onLongPress,
}: MessageBubbleProps) {
  const isSystem = message.type === 'system';
  const isImage =
    message.type === 'image' || message.mimeType?.startsWith('image/');

  if (isSystem) {
    return (
      <View style={styles.systemContainer}>
        <Text style={styles.systemText}>{message.content}</Text>
      </View>
    );
  }

  const timeStr = formatSafeTime(message.timestamp);

  return (
    <View
      style={[
        styles.container,
        isOwn ? styles.ownContainer : styles.otherContainer,
      ]}>
      {!isOwn && showAvatar && (
        <View style={styles.avatarContainer}>
          <Avatar name={message.sender || '?'} size={32} />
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
          {isImage && message.fileUrl ? (
            <Image
              source={{uri: message.fileUrl}}
              style={styles.messageImage}
              resizeMode="cover"
            />
          ) : null}

          {message.content ? (
            <Text
              style={[
                styles.messageText,
                isOwn ? styles.ownMessageText : styles.otherMessageText,
              ]}>
              {message.content}
            </Text>
          ) : null}
        </TouchableOpacity>

        {showTime && timeStr ? (
          <View style={[styles.metaContainer, isOwn && styles.ownMetaContainer]}>
            <Text style={styles.timeText}>{timeStr}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 3,
    paddingHorizontal: 10,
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
    maxWidth: '76%',
  },
  ownBubbleWrapper: {
    alignItems: 'flex-end',
  },
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 3,
    marginLeft: 4,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  ownBubble: {
    backgroundColor: '#24A1DE',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  ownMessageText: {
    color: '#FFFFFF',
  },
  otherMessageText: {
    color: '#0F172A',
  },
  messageImage: {
    width: 210,
    height: 150,
    borderRadius: 10,
    marginBottom: 4,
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
    color: '#64748B',
  },
  systemContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemText: {
    fontSize: 12,
    color: '#475569',
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
});
