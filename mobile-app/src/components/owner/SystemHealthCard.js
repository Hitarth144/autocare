import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

const SYSTEM_ICONS = {
  Engine: '⚙️',
  Battery: '🔋',
  Brakes: '🛑',
  Tyres: '🛞',
  Suspension: '🏎️',
  Transmission: '🕹️',
  'Cooling System': '❄️',
  'Electrical System': '⚡',
};

export default function SystemHealthCard({ component, onPress }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!component) return null;

  const { name, score, status = 'GOOD', explanation, inspected = true } = component;
  const icon = SYSTEM_ICONS[name] || '🔧';

  const isGood = status === 'GOOD';
  const isWarning = status === 'WARNING' || status === 'ATTENTION';
  const isCritical = status === 'CRITICAL';

  const badgeColor = !inspected
    ? colors.textMuted
    : isGood
    ? colors.successText
    : isWarning
    ? colors.warningText
    : colors.dangerText;

  const badgeBg = !inspected
    ? colors.surfaceAlt
    : isGood
    ? colors.successSoft
    : isWarning
    ? colors.warningSoft
    : colors.dangerSoft;

  const badgeBorder = !inspected
    ? colors.cardBorder
    : isGood
    ? colors.successBorder
    : isWarning
    ? colors.warningBorder
    : colors.dangerBorder;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isCritical && styles.cardCritical,
        isWarning && styles.cardWarning,
        !inspected && styles.cardUninspected,
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.topRow}>
        <View style={styles.iconNameRow}>
          <Text style={styles.icon}>{icon}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        </View>

        <View style={[styles.badge, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>
            {inspected && score !== null ? `${score}%` : 'Unchecked'}
          </Text>
        </View>
      </View>

      <Text style={styles.explanation} numberOfLines={2}>
        {explanation || 'System inspected during physical check.'}
      </Text>

      <View style={styles.tapPrompt}>
        <Text style={styles.tapPromptText}>Inspect measurements ›</Text>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      borderRadius: 14,
      padding: 12,
      marginBottom: 8,
    },
    cardCritical: {
      borderColor: colors.dangerBorder,
      backgroundColor: colors.dangerSoft,
    },
    cardWarning: {
      borderColor: colors.warningBorder,
      backgroundColor: colors.warningSoft,
    },
    cardUninspected: {
      opacity: 0.75,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    iconNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
      paddingRight: 8,
    },
    icon: {
      fontSize: 18,
    },
    name: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
      flex: 1,
    },
    badge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
      borderWidth: 1,
    },
    badgeText: {
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    explanation: {
      fontSize: 11,
      color: colors.textMuted,
      lineHeight: 15,
    },
    tapPrompt: {
      marginTop: 8,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    tapPromptText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.primaryLight,
    },
  });
