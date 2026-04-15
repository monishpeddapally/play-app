import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { AvatarId } from '@/types';
import { AVATARS, AvatarOption } from '@/constants/avatars';
import CricketAvatar from './CricketAvatar';

const DARK = {
  bg: '#0F1419',
  card: '#1A2028',
  cardBorder: '#2A3038',
  text: '#FFFFFF',
  secondaryText: '#8E8E93',
  green: '#00D084',
};

interface Props {
  visible: boolean;
  currentAvatar?: AvatarId | null;
  onSelect: (avatarId: AvatarId) => void;
  onClose: () => void;
}

export default function AvatarPicker({ visible, currentAvatar, onSelect, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          <Text style={styles.title}>Choose Your Avatar</Text>
          <Text style={styles.subtitle}>Pick your cricket legend</Text>

          <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
            {AVATARS.map((avatar) => (
              <TouchableOpacity
                key={avatar.id}
                style={[
                  styles.avatarCard,
                  currentAvatar === avatar.id && styles.avatarCardSelected,
                ]}
                activeOpacity={0.7}
                onPress={() => onSelect(avatar.id)}
              >
                <CricketAvatar avatarId={avatar.id} size={56} />
                <Text style={styles.avatarName}>{avatar.name}</Text>
                <Text style={styles.avatarRole}>{avatar.role}</Text>
                {currentAvatar === avatar.id && (
                  <View style={styles.checkBadge}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: DARK.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: DARK.cardBorder,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: DARK.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: DARK.secondaryText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  avatarCard: {
    width: '23%',
    alignItems: 'center',
    backgroundColor: DARK.card,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 4,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: DARK.cardBorder,
  },
  avatarCardSelected: {
    borderColor: DARK.green,
    backgroundColor: DARK.green + '12',
  },
  avatarName: {
    fontSize: 12,
    fontWeight: '700',
    color: DARK.text,
    marginTop: 8,
  },
  avatarRole: {
    fontSize: 9,
    fontWeight: '500',
    color: DARK.secondaryText,
    marginTop: 2,
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: DARK.green,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '800',
  },
  closeButton: {
    backgroundColor: DARK.green,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
});
