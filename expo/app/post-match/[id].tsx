import { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Trophy, Check, X, Crown } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { safeHaptics, Haptics } from '@/lib/haptics';

import { useUser } from '@/providers/UserProvider';
import { useCustomAlert } from '@/components/CustomAlert';
import { supabase } from '@/lib/supabase-client';
import CricketAvatar from '@/components/CricketAvatar';
import { Game, GameParticipant } from '@/types';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
  red: '#FF453A',
  orange: '#FF9F0A',
  gold: '#FFD60A',
};

/**
 * Post-match flow — deliberately radically simpler than the old 4-category
 * player_ratings grid. Two questions, one optional host scorecard:
 *
 *  1. "Did you play?"  (yes / no)   — the attended flag
 *  2. "Who was the MVP?" — one vote for any other participant
 *  3. (host only) enter Team A vs Team B runs + pick winner
 *
 * Everything persists to game_participants (attended, mvp_vote_user_id)
 * and games (team_a_runs, team_b_runs, winning_team, result_notes).
 *
 * The old player_ratings table is still there for backwards-compat but
 * newer clients stop writing to it — this screen is the "new" post-match.
 */
export default function PostMatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useUser();
  const { showAlert, AlertComponent } = useCustomAlert();

  const [game, setGame] = useState<Game | null>(null);
  const [participants, setParticipants] = useState<(GameParticipant & { user?: any })[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [attended, setAttended] = useState<boolean | null>(null);
  const [mvpUserId, setMvpUserId] = useState<string | null>(null);

  // Host-only scorecard
  const [teamARuns, setTeamARuns] = useState('');
  const [teamBRuns, setTeamBRuns] = useState('');
  const [winningTeam, setWinningTeam] = useState<'A' | 'B' | 'tie' | null>(null);
  const [resultNotes, setResultNotes] = useState('');

  const fetchData = useCallback(async () => {
    if (!id) return;
    try {
      const { data: gameData } = await supabase
        .from('games')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!gameData) { setGame(null); setLoading(false); return; }
      setGame(gameData as Game);
      setTeamARuns(gameData.team_a_runs != null ? String(gameData.team_a_runs) : '');
      setTeamBRuns(gameData.team_b_runs != null ? String(gameData.team_b_runs) : '');
      setWinningTeam(gameData.winning_team || null);
      setResultNotes(gameData.result_notes || '');

      const { data: parts } = await supabase
        .from('game_participants')
        .select('*, user:users(id, name, avatar_id)')
        .eq('game_id', id);

      if (parts) {
        setParticipants(parts as any);
        // Hydrate the signed-in user's existing answers, if any.
        const mine = (parts as any[]).find((p) => p.user_id === user?.id);
        if (mine) {
          setAttended(mine.attended ?? null);
          setMvpUserId(mine.mvp_vote_user_id ?? null);
        }
      }
    } catch (e) {
      console.warn('Failed to load post-match:', e);
    } finally {
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}><ActivityIndicator size="large" color={DARK.green} /></View>
      </SafeAreaView>
    );
  }

  if (!game) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Match</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <Text style={{ color: DARK.secondaryText }}>Match not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isHost = game.creator_id === user?.id;
  const myParticipant = participants.find((p) => p.user_id === user?.id);
  const isParticipant = !!myParticipant;

  // Other attendees we can vote for (not ourselves).
  const mvpCandidates = participants.filter((p) => p.user_id !== user?.id);

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      // 1. Save participant-level answers (did you play + MVP vote).
      if (isParticipant && myParticipant) {
        const { error: pErr } = await supabase
          .from('game_participants')
          .update({
            attended: attended,
            mvp_vote_user_id: mvpUserId,
          })
          .eq('id', myParticipant.id);
        if (pErr) throw pErr;
      }

      // 2. Save scorecard if host.
      if (isHost) {
        const parsedA = teamARuns.trim() === '' ? null : parseInt(teamARuns, 10);
        const parsedB = teamBRuns.trim() === '' ? null : parseInt(teamBRuns, 10);
        if ((parsedA != null && Number.isNaN(parsedA)) || (parsedB != null && Number.isNaN(parsedB))) {
          showAlert('Invalid score', 'Team runs must be whole numbers.');
          setSaving(false);
          return;
        }
        const { error: gErr } = await supabase
          .from('games')
          .update({
            team_a_runs: parsedA,
            team_b_runs: parsedB,
            winning_team: winningTeam,
            result_notes: resultNotes.trim() || null,
            // Auto-transition to completed once the host logs a result.
            status: (parsedA != null || parsedB != null || winningTeam) ? 'completed' : game.status,
          })
          .eq('id', game.id);
        if (gErr) throw gErr;
      }

      safeHaptics.notification(Haptics.NotificationFeedbackType.Success);
      showAlert('Saved', 'Thanks for wrapping up the match.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.warn('Post-match save failed:', e);
      showAlert('Error', e.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft color={DARK.text} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Match Wrap-up</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.gameCard}>
            <Text style={styles.gameName} numberOfLines={1}>{game.venue_name || 'Cricket match'}</Text>
            <Text style={styles.gameMeta}>{game.date}  ·  {game.start_time}</Text>
          </View>

          {/* Did you play? */}
          {isParticipant && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Did you play?</Text>
              <View style={styles.yesNoRow}>
                <TouchableOpacity
                  style={[styles.yesNoBtn, attended === true && styles.yesNoBtnYes]}
                  onPress={() => {
                    setAttended(true);
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Check color={attended === true ? '#000' : DARK.green} size={18} />
                  <Text style={[styles.yesNoText, attended === true && { color: '#000' }]}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.yesNoBtn, attended === false && styles.yesNoBtnNo]}
                  onPress={() => {
                    setAttended(false);
                    // If they didn't play, MVP vote doesn't make sense.
                    setMvpUserId(null);
                    safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <X color={attended === false ? '#fff' : DARK.red} size={18} />
                  <Text style={[styles.yesNoText, attended === false && { color: '#fff' }]}>No</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* MVP vote (only if they played) */}
          {isParticipant && attended === true && mvpCandidates.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Who was the MVP?</Text>
              <Text style={styles.sectionHint}>One vote — pick the player who made the biggest impact.</Text>
              {mvpCandidates.map((p) => {
                const picked = mvpUserId === p.user_id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.mvpRow, picked && styles.mvpRowActive]}
                    onPress={() => {
                      setMvpUserId(picked ? null : p.user_id);
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    activeOpacity={0.75}
                  >
                    <CricketAvatar avatarId={p.user?.avatar_id} fallbackName={p.user?.name} size={36} />
                    <Text style={styles.mvpName} numberOfLines={1}>{p.user?.name || 'Player'}</Text>
                    {picked && <Crown color={DARK.gold} size={18} fill={DARK.gold} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Host-only scorecard */}
          {isHost && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Scorecard</Text>
              <Text style={styles.sectionHint}>Log the result so everyone sees who won.</Text>

              <View style={styles.scoreRow}>
                <View style={styles.scoreCol}>
                  <Text style={styles.scoreLabel}>Team A runs</Text>
                  <TextInput
                    style={styles.scoreInput}
                    value={teamARuns}
                    onChangeText={setTeamARuns}
                    placeholder="0"
                    placeholderTextColor={DARK.secondaryText}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                </View>
                <View style={styles.scoreCol}>
                  <Text style={styles.scoreLabel}>Team B runs</Text>
                  <TextInput
                    style={styles.scoreInput}
                    value={teamBRuns}
                    onChangeText={setTeamBRuns}
                    placeholder="0"
                    placeholderTextColor={DARK.secondaryText}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                </View>
              </View>

              <Text style={[styles.scoreLabel, { marginTop: 14 }]}>Winner</Text>
              <View style={styles.winnerRow}>
                {(['A', 'B', 'tie'] as const).map((w) => (
                  <TouchableOpacity
                    key={w}
                    style={[styles.winnerBtn, winningTeam === w && styles.winnerBtnActive]}
                    onPress={() => {
                      setWinningTeam(winningTeam === w ? null : w);
                      safeHaptics.impact(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    {w === 'tie' ? null : <Trophy color={winningTeam === w ? '#000' : DARK.gold} size={14} />}
                    <Text style={[styles.winnerText, winningTeam === w && { color: '#000' }]}>
                      {w === 'tie' ? 'Tie' : `Team ${w}`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.scoreLabel, { marginTop: 14 }]}>Notes (optional)</Text>
              <TextInput
                style={styles.notesInput}
                value={resultNotes}
                onChangeText={setResultNotes}
                placeholder="Star performer, close finish, etc."
                placeholderTextColor={DARK.secondaryText}
                multiline
                maxLength={200}
              />
            </View>
          )}

          <View style={{ height: 80 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.saveBtnText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>
        <AlertComponent />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARK.bg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: DARK.cardBorder,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DARK.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: DARK.text },
  content: { padding: 20 },
  gameCard: {
    backgroundColor: DARK.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    marginBottom: 20,
  },
  gameName: { fontSize: 17, fontWeight: '700', color: DARK.text },
  gameMeta: { fontSize: 13, color: DARK.secondaryText, marginTop: 4 },

  section: { marginTop: 10, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: DARK.text, marginBottom: 6 },
  sectionHint: { fontSize: 13, color: DARK.secondaryText, marginBottom: 12 },

  yesNoRow: { flexDirection: 'row', gap: 10 },
  yesNoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  yesNoBtnYes: { backgroundColor: DARK.green, borderColor: DARK.green },
  yesNoBtnNo: { backgroundColor: DARK.red, borderColor: DARK.red },
  yesNoText: { fontSize: 15, fontWeight: '700', color: DARK.text },

  mvpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    marginBottom: 8,
  },
  mvpRowActive: { borderColor: DARK.gold, backgroundColor: DARK.gold + '14' },
  mvpName: { flex: 1, fontSize: 15, fontWeight: '600', color: DARK.text },

  scoreRow: { flexDirection: 'row', gap: 12 },
  scoreCol: { flex: 1 },
  scoreLabel: { fontSize: 13, color: DARK.secondaryText, marginBottom: 6, fontWeight: '600' },
  scoreInput: {
    backgroundColor: DARK.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 20,
    fontWeight: '700',
    color: DARK.text,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
    textAlign: 'center',
  },
  winnerRow: { flexDirection: 'row', gap: 8 },
  winnerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: DARK.card,
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },
  winnerBtnActive: { backgroundColor: DARK.gold, borderColor: DARK.gold },
  winnerText: { fontSize: 14, fontWeight: '700', color: DARK.text },
  notesInput: {
    backgroundColor: DARK.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: DARK.text,
    minHeight: 80,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: DARK.cardBorder,
  },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: DARK.bg,
    borderTopWidth: 1,
    borderTopColor: DARK.cardBorder,
  },
  saveBtn: {
    backgroundColor: DARK.green,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, fontWeight: '800', color: '#000' },
});
