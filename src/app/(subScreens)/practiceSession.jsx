import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getRequest } from '../../api/getRequests';
import { putRequest } from '../../api/putRequests';
import CustomModal from '../../components/customModal';
import CustomSafeArea from '../../components/safeArea';

function normalizeQuestions(payload) {
  const root = payload?.data || payload || {};
  const rawQuestions =
    root?.questions ||
    root?.items ||
    root?.session?.questions ||
    (Array.isArray(root) ? root : []);

  if (!Array.isArray(rawQuestions)) return [];

  return rawQuestions.map((q, index) => {
    const rawOptions = Array.isArray(q?.options)
      ? q.options
      : Array.isArray(q?.choices)
      ? q.choices
      : [];

    const options = rawOptions.map((opt, optIdx) => {
      if (typeof opt === 'string') {
        return { id: String(optIdx), label: opt, isCorrect: false };
      }
      return {
        id: String(opt?.id || opt?._id || opt?.key || optIdx),
        label: opt?.text || opt?.label || opt?.value || String(optIdx + 1),
        isCorrect: Boolean(opt?.isCorrect ?? opt?.correct ?? false),
      };
    });

    return {
      id: String(q?.id ?? q?._id ?? `q-${index}`),
      prompt: q?.text || q?.question || q?.prompt || `Question ${index + 1}`,
      options,
      explanation: q?.explanation || '',
    };
  });
}

export default function PracticeSessionScreen() {
  const params = useLocalSearchParams();
  const sessionId = params?.sessionId ? String(params.sessionId) : '';
  const headerTitle = params?.title ? String(params.title) : 'Practice Session';

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showReview, setShowReview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  const showCustomModal = (title, message) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  };

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      setLoading(true);
      try {
        if (params?.initialPayload) {
          try {
            const parsed = JSON.parse(String(params.initialPayload));
            const initialQs = normalizeQuestions(parsed);
            if (initialQs.length > 0 && isMounted) {
              setQuestions(initialQs);
              setLoading(false);
              return;
            }
          } catch (_) {
            // Fall through to GET /practice/{id}
          }
        }

        if (sessionId) {
          const res = await getRequest(`/practice/${sessionId}`);
          if (!isMounted) return;
          setQuestions(normalizeQuestions(res));
        } else if (isMounted) {
          setQuestions([]);
        }
      } catch (error) {
        if (!isMounted) return;
        const msg =
          error?.response?.data?.message ||
          error?.message ||
          'Could not load practice questions.';
        showCustomModal('Error', msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSession();
    return () => {
      isMounted = false;
    };
  }, [sessionId, params?.initialPayload]);

  const activeQuestion = questions[currentIndex] || null;
  const activeAnswer = activeQuestion ? answers[activeQuestion.id] || '' : '';

  const handleAnswerChange = (text) => {
    if (!activeQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [activeQuestion.id]: text,
    }));
  };

  const handleSelectOption = (optionLabel) => {
    if (!activeQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [activeQuestion.id]: optionLabel,
    }));
  };

  const handleFinishAndViewAnswers = async () => {
    setFinishing(true);
    try {
      if (sessionId) {
        // Attempt status update; never block viewing answers if backend endpoint differs
        await putRequest(`/practice/${sessionId}/status`, { status: 'COMPLETED' }).catch(
          () => null
        );
      }
      setShowReview(true);
    } finally {
      setFinishing(false);
    }
  };

  const answeredCount = questions.filter(
    (q) => (answers[q.id] || '').trim().length > 0
  ).length;

  return (
    <CustomSafeArea>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => {
              if (showReview) {
                setShowReview(false);
              } else {
                router.back();
              }
            }}
          >
            <Feather name="chevron-left" size={22} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {showReview ? 'My Answers' : headerTitle}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.subtitleText}>
          Self-practice questions generated by Rovia — not an official employer assessment.
        </Text>

        {loading ? (
          [1, 2].map((_, index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={styles.skeletonLineShort} />
              <View style={styles.skeletonLineLong} />
            </View>
          ))
        ) : questions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No questions are available in this session yet.</Text>
          </View>
        ) : showReview ? (
          /* View My Answers Summary (Easy to review or screenshot) */
          <>
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <View style={[styles.statusBadge, styles.activeBadge]}>
                  <Text style={styles.activeText}>COMPLETED REVIEW</Text>
                </View>
                <View style={[styles.statusBadge, styles.neutralBadge]}>
                  <Text style={styles.neutralText}>
                    ANSWERED {answeredCount}/{questions.length}
                  </Text>
                </View>
              </View>
              <Text style={styles.jobTitle}>{headerTitle}</Text>
              <Text style={styles.companyName}>
                All questions and your responses are listed below so you can review or screenshot them.
              </Text>
            </View>

            {questions.map((q, idx) => {
              const userAns = (answers[q.id] || '').trim();
              return (
                <View key={q.id} style={styles.card}>
                  <View style={styles.cardTopRow}>
                    <View style={[styles.statusBadge, styles.activeBadge]}>
                      <Text style={styles.activeText}>QUESTION {idx + 1}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setCurrentIndex(idx);
                        setShowReview(false);
                      }}
                    >
                      <Text style={styles.editLink}>Edit Answer</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.jobTitle}>{q.prompt}</Text>

                  <View style={styles.answerReviewBox}>
                    <Text style={styles.answerReviewLabel}>Your Answer:</Text>
                    <Text style={userAns ? styles.answerReviewText : styles.unansweredText}>
                      {userAns || 'No answer entered yet.'}
                    </Text>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setShowReview(false)}
            >
              <Text style={styles.secondaryButtonText}>Back to Questions</Text>
            </TouchableOpacity>
          </>
        ) : (
          /* Question Answering View */
          <>
            <View style={styles.card}>
              <View style={styles.cardTopRow}>
                <View style={[styles.statusBadge, styles.activeBadge]}>
                  <Text style={styles.activeText}>
                    QUESTION {currentIndex + 1} OF {questions.length}
                  </Text>
                </View>
                <View style={[styles.statusBadge, styles.neutralBadge]}>
                  <Text style={styles.neutralText}>
                    ANSWERED {answeredCount}/{questions.length}
                  </Text>
                </View>
              </View>

              <Text style={styles.jobTitle}>{activeQuestion.prompt}</Text>

              {activeQuestion.options.length > 0 ? (
                activeQuestion.options.map((opt) => {
                  const isPicked = activeAnswer === opt.label;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[styles.optionCard, isPicked && styles.selectedCard]}
                      onPress={() => handleSelectOption(opt.label)}
                    >
                      <Text style={styles.optionText}>{opt.label}</Text>
                      <Text style={isPicked ? styles.activeText : styles.neutralText}>
                        {isPicked ? 'SELECTED' : 'SELECT'}
                      </Text>
                    </Pressable>
                  );
                })
              ) : (
                <TextInput
                  style={styles.answerInput}
                  placeholder="Type your response here..."
                  placeholderTextColor="#9CA3AF"
                  multiline
                  textAlignVertical="top"
                  value={activeAnswer}
                  onChangeText={handleAnswerChange}
                />
              )}
            </View>

            {/* Previous / Next Controls */}
            <View style={styles.navRow}>
              <TouchableOpacity
                style={[styles.secondaryButton, currentIndex === 0 && styles.disabledButton]}
                disabled={currentIndex === 0}
                onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <Text style={styles.secondaryButtonText}>Previous</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  currentIndex === questions.length - 1 && styles.disabledButton,
                ]}
                disabled={currentIndex === questions.length - 1}
                onPress={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
              >
                <Text style={styles.secondaryButtonText}>Next</Text>
              </TouchableOpacity>
            </View>

            {/* View My Answers Action */}
            <TouchableOpacity
              style={[styles.primaryButton, finishing && styles.disabledButton]}
              onPress={handleFinishAndViewAnswers}
              disabled={finishing}
            >
              {finishing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>View My Answers</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <CustomModal
        visible={modalVisible}
        title={modalTitle}
        message={modalMessage}
        onClose={() => setModalVisible(false)}
      />
    </CustomSafeArea>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerIconButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  headerSpacer: {
    width: 38,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'semiBold',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  subtitleText: {
    fontSize: 13,
    fontFamily: 'regular',
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 19,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedCard: {
    borderColor: '#16A34A',
    backgroundColor: '#F0FDF4',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeBadge: {
    backgroundColor: '#DCFCE7',
  },
  neutralBadge: {
    backgroundColor: '#F3F4F6',
  },
  activeText: {
    fontSize: 10,
    fontFamily: 'semiBold',
    color: '#16A34A',
  },
  neutralText: {
    fontSize: 10,
    fontFamily: 'semiBold',
    color: '#4B5563',
  },
  editLink: {
    fontSize: 12,
    fontFamily: 'semiBold',
    color: '#16A34A',
  },
  jobTitle: {
    fontSize: 16,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 10,
    lineHeight: 22,
  },
  companyName: {
    fontSize: 13,
    fontFamily: 'regular',
    color: '#4B5563',
    lineHeight: 19,
  },
  answerInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    minHeight: 130,
    fontSize: 14,
    fontFamily: 'regular',
    color: '#111827',
    lineHeight: 20,
  },
  optionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionText: {
    fontSize: 14,
    fontFamily: 'regular',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  answerReviewBox: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
  },
  answerReviewLabel: {
    fontSize: 11,
    fontFamily: 'semiBold',
    color: '#6B7280',
    marginBottom: 4,
  },
  answerReviewText: {
    fontSize: 14,
    fontFamily: 'regular',
    color: '#111827',
    lineHeight: 20,
  },
  unansweredText: {
    fontSize: 13,
    fontFamily: 'regular',
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontFamily: 'semiBold',
    color: '#111827',
  },
  primaryButton: {
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    fontSize: 14,
    fontFamily: 'semiBold',
    color: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  skeletonLineShort: {
    width: '60%',
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonLineLong: {
    width: '40%',
    height: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'regular',
    textAlign: 'center',
  },
});