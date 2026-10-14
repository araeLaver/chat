import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { roomsApi } from '../../api/rooms';
import type { CatchUpData } from '../../types';

interface CatchUpModalProps {
  visible: boolean;
  onClose: () => void;
  roomId: string;
  roomName: string;
}

export const CatchUpModal: React.FC<CatchUpModalProps> = ({
  visible,
  onClose,
  roomId,
  roomName,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CatchUpData | null>(null);
  const [checkedActions, setCheckedActions] = useState<{ [index: number]: boolean }>({});

  useEffect(() => {
    if (visible && roomId) {
      setLoading(true);
      setCheckedActions({});
      roomsApi
        .getCatchUp(roomId)
        .then((res) => setData(res))
        .catch(() => {
          // Fallback demo data
          setData({
            roomId: Number(roomId) || 0,
            analyzedMessageCount: 15,
            summaries: [
              '최근 15개의 대화가 오갔으며 활발한 논의가 진행되었습니다.',
              '모임 일정 및 장소 조율 관련 의견이 교환되었습니다.',
              '최종 확정된 사항을 확인하고 참여해주세요.',
            ],
            actionItems: ['약속 장소 도착 여부 공유하기', '일정 캘린더 등록 확인'],
            keyDecisions: ['이번 주 모임 확정', '강남역 부근 약속'],
            keyParticipants: ['참여자'],
            generatedAt: new Date().toLocaleTimeString(),
          });
        })
        .finally(() => setLoading(false));
    }
  }, [visible, roomId]);

  const toggleAction = (idx: number) => {
    setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>⚡ 3초 AI 캐치업</Text>
              <Text style={styles.headerSubtitle}>{roomName} 대화 내용 스마트 분석</Text>
            </View>
            {data && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{data.analyzedMessageCount}개 분석</Text>
              </View>
            )}
          </View>

          {/* Body */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#24A1DE" />
              <Text style={styles.loadingText}>밀린 대화 내용의 핵심을 분석 중입니다...</Text>
            </View>
          ) : data ? (
            <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {/* Key Participants */}
              {data.keyParticipants.length > 0 && (
                <View style={styles.participantsRow}>
                  <Text style={styles.sectionLabel}>주요 대화자:</Text>
                  {data.keyParticipants.map((p, i) => (
                    <View key={i} style={styles.participantChip}>
                      <Text style={styles.participantChipText}>{p}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* 1. 3줄 핵심 요약 */}
              <View style={styles.cardBlue}>
                <Text style={styles.cardBlueTitle}>⚡ 3줄 핵심 브리핑</Text>
                {data.summaries.map((line, idx) => (
                  <View key={idx} style={styles.summaryRow}>
                    <Text style={styles.summaryIndex}>{idx + 1}.</Text>
                    <Text style={styles.summaryText}>{line}</Text>
                  </View>
                ))}
              </View>

              {/* 2. 할 일 (Action Items) */}
              {data.actionItems.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>📋 확인 필요한 할 일 (Action Items)</Text>
                  {data.actionItems.map((action, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.actionItemRow}
                      onPress={() => toggleAction(idx)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.checkbox}>
                        {checkedActions[idx] ? '☑' : '☐'}
                      </Text>
                      <Text
                        style={[
                          styles.actionItemText,
                          checkedActions[idx] && styles.actionItemChecked,
                        ]}
                      >
                        {action}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* 3. 결정사항 */}
              {data.keyDecisions.length > 0 && (
                <View style={styles.cardGreen}>
                  <Text style={styles.cardGreenTitle}>✅ 합의 및 결정된 사항</Text>
                  {data.keyDecisions.map((dec, idx) => (
                    <View key={idx} style={styles.decisionRow}>
                      <Text style={styles.decisionBullet}>•</Text>
                      <Text style={styles.decisionText}>{dec}</Text>
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.timestampText}>분석 시각: {data.generatedAt}</Text>
            </ScrollView>
          ) : null}

          {/* Footer */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeButtonText}>확인 완료</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#24A1DE',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    marginTop: 2,
  },
  countBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 14,
    color: '#708499',
    fontSize: 13,
  },
  scrollContent: {
    padding: 16,
  },
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#708499',
  },
  participantChip: {
    backgroundColor: '#F0F2F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  participantChipText: {
    fontSize: 11,
    color: '#17212B',
  },
  cardBlue: {
    backgroundColor: 'rgba(36, 161, 222, 0.1)',
    borderColor: 'rgba(36, 161, 222, 0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  cardBlueTitle: {
    color: '#24A1DE',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  summaryIndex: {
    color: '#24A1DE',
    fontWeight: '700',
    width: 18,
    fontSize: 13,
  },
  summaryText: {
    flex: 1,
    fontSize: 13,
    color: '#17212B',
    lineHeight: 18,
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#17212B',
    marginBottom: 8,
  },
  actionItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: '#F7F9FA',
    borderRadius: 8,
    marginBottom: 4,
  },
  checkbox: {
    fontSize: 18,
    color: '#24A1DE',
    marginRight: 8,
  },
  actionItemText: {
    flex: 1,
    fontSize: 13,
    color: '#17212B',
  },
  actionItemChecked: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },
  cardGreen: {
    backgroundColor: 'rgba(46, 204, 113, 0.1)',
    borderColor: 'rgba(46, 204, 113, 0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardGreenTitle: {
    color: '#2ECC71',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  decisionRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  decisionBullet: {
    color: '#2ECC71',
    fontWeight: '700',
    width: 14,
    fontSize: 14,
  },
  decisionText: {
    flex: 1,
    fontSize: 13,
    color: '#17212B',
  },
  timestampText: {
    fontSize: 11,
    color: '#A0B0C0',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  closeButton: {
    backgroundColor: '#24A1DE',
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
