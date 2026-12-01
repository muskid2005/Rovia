import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { getRequest } from '../../api/getRequests';
import { postRequest } from '../../api/postRequests';
import CustomModal from '../../components/customModal';
import CustomSafeArea from '../../components/safeArea';

function normalizeApplications(response) {
  const raw =
    response?.data?.applications ||
    response?.applications ||
    response?.data ||
    response ||
    [];
  if (!Array.isArray(raw)) return [];

  return raw.map((app, index) => {
    const opportunityObj =
      app?.opportunity && typeof app.opportunity === 'object' ? app.opportunity : null;
    const opportunityId =
      app?.opportunityId ||
      app?.opportunity_id ||
      opportunityObj?.id ||
      opportunityObj?._id ||
      '';
    const title =
      app?.role ||
      app?.roleTitle ||
      app?.title ||
      opportunityObj?.title ||
      opportunityObj?.role ||
      `Application ${index + 1}`;
    const organisation =
      app?.organisation ||
      app?.organization ||
      app?.company ||
      opportunityObj?.organisation ||
      opportunityObj?.organization ||
      opportunityObj?.company ||
      'Opportunity';

    return {
      id: String(app?.id || app?._id || opportunityId || index),
      opportunityId: String(opportunityId),
      title,
      organisation,
      status: app?.status || app?.currentStage || '',
    };
  });
}

function normalizeChecklist(response) {
  const rawList =
    response?.data?.checklist ||
    response?.checklist ||
    response?.data?.items ||
    response?.items ||
    (Array.isArray(response?.data) ? response.data : null) ||
    (Array.isArray(response) ? response : []);

  if (!Array.isArray(rawList)) return [];

  return rawList.map((item, index) => ({
    id: String(item?.id || item?._id || item?.key || `item-${index}`),
    title:
      item?.title ||
      item?.label ||
      item?.name ||
      item?.area ||
      `Preparation step ${index + 1}`,
    subtitle: item?.description || item?.details || item?.category || '',
    completed: Boolean(item?.completed ?? item?.done ?? item?.isCompleted ?? false),
  }));
}

function normalizeSessions(response, selectedOpportunityId = '') {
  const rawList =
    response?.data?.sessions ||
    response?.sessions ||
    response?.data?.practices ||
    response?.practices ||
    (Array.isArray(response?.data) ? response.data : null) ||
    (Array.isArray(response) ? response : []);

  if (!Array.isArray(rawList)) return [];

  const filtered = selectedOpportunityId
    ? rawList.filter(
        (s) =>
          !s?.opportunityId ||
          String(s.opportunityId) === String(selectedOpportunityId)
      )
    : rawList;

  const listToUse = filtered.length > 0 ? filtered : rawList;

  return listToUse.map((session, index) => {
    const oppTitle = session?.opportunity?.title;
    const oppOrg = session?.opportunity?.organisation;
    const title = oppTitle
      ? `${oppTitle}${oppOrg ? ` — ${oppOrg}` : ''}`
      : session?.title ||
        session?.area ||
        session?.topic ||
        `Practice Session ${index + 1}`;

    return {
      id: String(session?.id || session?._id || session?.sessionId || `session-${index}`),
      title,
      status: session?.status || 'GENERATED',
      questionCount: Array.isArray(session?.questions) ? session.questions.length : 0,
      rawSession: session,
    };
  });
}

function extractSessionId(response) {
  const raw = response?.data || response || {};
  return String(
    raw?.id ||
      raw?._id ||
      raw?.sessionId ||
      raw?.practiceId ||
      raw?.session?.id ||
      raw?.session?._id ||
      ''
  );
}

export default function PreparationScreen() {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingPrep, setLoadingPrep] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  const showCustomModal = (title, message) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  };

  const loadPreparationData = useCallback(async (appItem, isMountedRef = { current: true }) => {
    if (!appItem) {
      if (isMountedRef.current) {
        setChecklist([]);
        setSessions([]);
      }
      return;
    }

    if (isMountedRef.current) setLoadingPrep(true);

    const querySuffix = appItem.opportunityId
      ? `?opportunityId=${encodeURIComponent(appItem.opportunityId)}`
      : '';

    try {
      const [checklistRes, sessionsRes] = await Promise.allSettled([
        getRequest(`/preparation/checklist${querySuffix}`),
        getRequest('/practice'),
      ]);

      if (!isMountedRef.current) return;

      if (checklistRes.status === 'fulfilled') {
        setChecklist(normalizeChecklist(checklistRes.value));
      } else {
        setChecklist([]);
      }

      if (sessionsRes.status === 'fulfilled') {
        setSessions(normalizeSessions(sessionsRes.value, appItem.opportunityId));
      } else {
        setSessions([]);
      }
    } finally {
      if (isMountedRef.current) setLoadingPrep(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const isMountedRef = { current: true };

      async function init() {
        setLoadingApps(true);
        try {
          const appRes = await getRequest('/applications');
          if (!isMountedRef.current) return;

          const parsedApps = normalizeApplications(appRes);
          setApplications(parsedApps);

          const activeApp =
            parsedApps.find((a) => a.id === selectedApp?.id) || parsedApps[0] || null;
          setSelectedApp(activeApp);

          if (activeApp) {
            await loadPreparationData(activeApp, isMountedRef);
          }
        } catch (error) {
          if (!isMountedRef.current) return;
          const msg =
            error?.response?.data?.message ||
            error?.message ||
            'Could not load your applications.';
          showCustomModal('Error', msg);
        } finally {
          if (isMountedRef.current) setLoadingApps(false);
        }
      }

      init();

      return () => {
        isMountedRef.current = false;
      };
    }, [loadPreparationData, selectedApp?.id])
  );

  const handleSelectApplication = async (appItem) => {
    setSelectedApp(appItem);
    await loadPreparationData(appItem);
  };

  const handleToggleChecklistItem = (itemId) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleGeneratePractice = async () => {
    if (!selectedApp) {
      showCustomModal('Select an Application', 'Choose an application first to prepare.');
      return;
    }

    setGenerating(true);
    try {
      const payload = {
        ...(selectedApp.opportunityId ? { opportunityId: selectedApp.opportunityId } : {}),
        ...(selectedApp.id ? { applicationId: selectedApp.id } : {}),
      };

      const response = await postRequest('/practice/generate', payload);
      const sessionId = extractSessionId(response);

      router.push({
        pathname: '/(subScreens)/practiceSession',
        params: {
          sessionId,
          opportunityId: selectedApp.opportunityId || '',
          title: selectedApp.title || 'Practice Session',
          initialPayload: JSON.stringify(response?.data || response || {}),
        },
      });
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Could not generate practice questions right now.';
      showCustomModal('Practice Generation', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenSession = (session) => {
    router.push({
      pathname: '/(subScreens)/practiceSession',
      params: {
        sessionId: session.id,
        opportunityId: selectedApp?.opportunityId || '',
        title: session.title,
        initialPayload: JSON.stringify(session.rawSession || {}),
      },
    });
  };

  return (
    <CustomSafeArea>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerIconButton} onPress={() => router.back()}>
            <Feather name="chevron-left" size={22} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Prepare</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.subtitleText}>
          Select an application, and start a practice session.
        </Text>

        {/* Applications List */}
        <Text style={styles.sectionHeading}>Your Applications</Text>
        {loadingApps ? (
          [1, 2].map((_, index) => (
            <View key={index} style={styles.skeletonCard}>
              <View style={styles.skeletonLineShort} />
              <View style={styles.skeletonLineLong} />
            </View>
          ))
        ) : applications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No applications found.</Text>
          </View>
        ) : (
          applications.map((appItem) => {
            const isSelected = selectedApp?.id === appItem.id;
            return (
              <Pressable
                key={appItem.id}
                style={[styles.card, isSelected && styles.selectedCard]}
                onPress={() => handleSelectApplication(appItem)}
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      isSelected ? styles.activeBadge : styles.neutralBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isSelected ? styles.activeText : styles.neutralText,
                      ]}
                    >
                      {isSelected ? 'SELECTED' : 'APPLICATION'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.jobTitle}>{appItem.title}</Text>
                <Text style={styles.companyName}>{appItem.organisation}</Text>
              </Pressable>
            );
          })
        )}

        {/* Generate Practice Button */}
        <TouchableOpacity
          style={[styles.primaryButton, (!selectedApp || generating) && styles.disabledButton]}
          onPress={handleGeneratePractice}
          disabled={!selectedApp || generating}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Generate Practice Questions</Text>
          )}
        </TouchableOpacity>


        {/* Practice Sessions */}
        <Text style={styles.sectionHeading}>Practice Sessions</Text>
        {loadingPrep ? (
          <View style={styles.skeletonCard}>
            <View style={styles.skeletonLineShort} />
            <View style={styles.skeletonLineLong} />
          </View>
        ) : sessions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No practice sessions found.</Text>
          </View>
        ) : (
          sessions.map((session) => (
            <Pressable
              key={session.id}
              style={styles.card}
              onPress={() => handleOpenSession(session)}
            >
              <View style={styles.cardTopRow}>
                <View style={[styles.statusBadge, styles.activeBadge]}>
                  <Text style={styles.activeText}>
                    {String(session.status || 'GENERATED').replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
                {session.questionCount > 0 && (
                  <View style={[styles.statusBadge, styles.neutralBadge]}>
                    <Text style={styles.neutralText}>
                      {session.questionCount} QUESTIONS
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.jobTitle}>{session.title}</Text>
              <Text style={styles.companyName}>Tap to answer questions</Text>
            </Pressable>
          ))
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
  },
  subtitleText: {
    fontSize: 13,
    fontFamily: 'regular',
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 19,
  },
  sectionHeading: {
    fontSize: 16,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 10,
    marginTop: 4,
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
  jobTitle: {
    fontSize: 16,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 13,
    fontFamily: 'regular',
    color: '#4B5563',
  },
  primaryButton: {
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButtonText: {
    fontSize: 14,
    fontFamily: 'semiBold',
    color: '#FFFFFF',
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