import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../theme';

export function AppIcon({ name, size = 20, color = theme.colors.textSecondary, style }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
}

export function IconButton({ name, onPress, accessibilityLabel, color = theme.colors.textSecondary, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed, style]}>
      <AppIcon name={name} size={20} color={color} />
    </Pressable>
  );
}

export function ScreenScroll({ children, contentContainerStyle, ...props }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
      {...props}
    >
      {children}
    </ScrollView>
  );
}

export function Header({ title, subtitle, eyebrow, right, style }) {
  return (
    <View style={[styles.header, style]}>
      <View style={styles.headerText}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.headerTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const BUTTON_VARIANTS = ['primary', 'secondary', 'danger', 'ghost'];

export function Button({
  title,
  label,
  children,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  // FIX: pehle sirf `title` padha jaata tha, isliye `label="Camera"` wale buttons khaali dikhte the.
  // Ab title, label aur children teeno support hain.
  const text = title ?? label ?? (typeof children === 'string' ? children : null);
  const safeVariant = BUTTON_VARIANTS.includes(variant) ? variant : 'primary';
  const unavailable = disabled || loading;
  const textColor = styles[`buttonText_${safeVariant}`].color;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || (typeof text === 'string' ? text : undefined)}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${safeVariant}`],
        pressed && !unavailable && styles.buttonPressed,
        unavailable && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        <AppIcon name={icon} size={18} color={textColor} />
      ) : null}
      {text != null ? (
        <Text numberOfLines={1} style={[styles.buttonText, styles[`buttonText_${safeVariant}`], textStyle]}>
          {text}
        </Text>
      ) : (
        typeof children !== 'string' && children
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress, contentStyle, ...props }) {
  const content = <View style={[styles.cardContent, contentStyle]}>{children}</View>;
  if (!onPress) return <View style={[styles.card, style]} {...props}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.cardPressed, style]} {...props}>
      {content}
    </Pressable>
  );
}

export function StatCard({ label, value, icon, tone = 'primary', detail, style }) {
  const color = tone === 'danger' ? theme.colors.danger : tone === 'warning' ? theme.colors.warning : tone === 'success' ? theme.colors.success : theme.colors.primary;
  return (
    <View style={[styles.statCard, style]}>
      {icon ? <View style={[styles.statIconWrap, { backgroundColor: `${color}14` }]}><AppIcon name={icon} size={18} color={color} /></View> : null}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {!!detail && <Text style={styles.statDetail}>{detail}</Text>}
    </View>
  );
}

export function Badge({ label, tone = 'neutral', icon }) {
  const safeTone = styles[`badge_${tone}`] ? tone : 'neutral';
  return (
    <View style={[styles.badge, styles[`badge_${safeTone}`]]}>
      {icon ? <AppIcon name={icon} size={13} color={styles[`badgeText_${safeTone}`].color} /> : null}
      <Text style={[styles.badgeText, styles[`badgeText_${safeTone}`]]}>{label}</Text>
    </View>
  );
}

export function AlertCard({ title, description, action, tone = 'danger', style }) {
  const isWarning = tone === 'warning';
  return (
    <View style={[styles.alertCard, isWarning ? styles.alertWarning : styles.alertDanger, style]}>
      <View style={styles.alertIcon}><AppIcon name={isWarning ? 'alert' : 'alert-circle'} size={20} color={isWarning ? theme.colors.warning : theme.colors.danger} /></View>
      <View style={styles.alertContent}>
        <Text style={[styles.alertTitle, { color: isWarning ? theme.colors.warning : theme.colors.danger }]}>{title}</Text>
        {!!description && <Text style={styles.alertDescription}>{description}</Text>}
        {!!action && <Text style={styles.alertAction}>{action}</Text>}
      </View>
    </View>
  );
}

export function EmptyState({ icon = 'car-off', title, description, action, onAction, style }) {
  return (
    <View style={[styles.empty, style]}>
      <View style={styles.emptyIcon}><AppIcon name={icon} size={28} color={theme.colors.primary} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!description && <Text style={styles.emptyDescription}>{description}</Text>}
      {!!action && <Button title={action} onPress={onAction} style={styles.emptyButton} />}
    </View>
  );
}

export function TabBar({ tabs, activeKey, onChange }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8), minHeight: 64 + insets.bottom }]}>
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(tab.key)} style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}>
            <AppIcon name={tab.icon} size={21} color={active ? theme.colors.primary : theme.colors.textMuted} />
            <Text numberOfLines={1} style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md, marginBottom: theme.spacing.lg },
  headerText: { flex: 1 },
  eyebrow: { color: theme.colors.primary, fontSize: theme.typography.micro, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  headerTitle: { color: theme.colors.text, fontSize: theme.typography.display, fontWeight: '800', letterSpacing: -0.5 },
  headerSubtitle: { color: theme.colors.textSecondary, fontSize: theme.typography.body, marginTop: 4, lineHeight: 20 },

  button: { minHeight: 48, borderRadius: theme.radius.md, paddingHorizontal: theme.spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  button_primary: { backgroundColor: theme.colors.primary },
  button_secondary: { backgroundColor: theme.colors.primarySoft, borderWidth: 1, borderColor: '#DBEAFE' },
  button_danger: { backgroundColor: theme.colors.danger },
  button_ghost: { backgroundColor: 'transparent' },
  buttonPressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { fontSize: theme.typography.body, fontWeight: '700' },
  buttonText_primary: { color: theme.colors.white },
  buttonText_secondary: { color: theme.colors.primaryDark },
  buttonText_danger: { color: theme.colors.white },
  buttonText_ghost: { color: theme.colors.textSecondary },

  card: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.lg, marginBottom: theme.spacing.md, shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  cardPressed: { opacity: 0.92 },
  cardContent: { padding: theme.spacing.md },
  statCard: { flex: 1, minWidth: 88, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, padding: theme.spacing.md, minHeight: 104 },
  statIconWrap: { width: 30, height: 30, borderRadius: theme.radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  statValue: { color: theme.colors.text, fontSize: 22, fontWeight: '800' },
  statLabel: { color: theme.colors.textSecondary, fontSize: theme.typography.caption, fontWeight: '600', marginTop: 2 },
  statDetail: { color: theme.colors.textMuted, fontSize: theme.typography.micro, marginTop: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: theme.radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  badge_neutral: { backgroundColor: '#F1F5F9' }, badge_danger: { backgroundColor: theme.colors.dangerSoft }, badge_warning: { backgroundColor: theme.colors.warningSoft }, badge_success: { backgroundColor: theme.colors.successSoft }, badge_primary: { backgroundColor: theme.colors.primarySoft },
  badgeText: { fontSize: theme.typography.micro, fontWeight: '700' }, badgeText_neutral: { color: theme.colors.textSecondary }, badgeText_danger: { color: theme.colors.danger }, badgeText_warning: { color: theme.colors.warning }, badgeText_success: { color: theme.colors.success }, badgeText_primary: { color: theme.colors.primaryDark },
  alertCard: { flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.md, borderRadius: theme.radius.md, borderWidth: 1, marginBottom: theme.spacing.md },
  alertDanger: { backgroundColor: theme.colors.dangerSoft, borderColor: '#FECACA' }, alertWarning: { backgroundColor: theme.colors.warningSoft, borderColor: '#FED7AA' },
  alertIcon: { width: 32, alignItems: 'center', paddingTop: 1 }, alertContent: { flex: 1 }, alertTitle: { fontSize: theme.typography.body, fontWeight: '800' }, alertDescription: { color: theme.colors.text, fontSize: theme.typography.caption, lineHeight: 18, marginTop: 4 }, alertAction: { color: theme.colors.text, fontSize: theme.typography.caption, fontWeight: '700', marginTop: 6 },
  empty: { alignItems: 'center', paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.xl, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
  emptyIcon: { width: 56, height: 56, borderRadius: theme.radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primarySoft, marginBottom: theme.spacing.md }, emptyTitle: { color: theme.colors.text, fontSize: theme.typography.subtitle, fontWeight: '800', textAlign: 'center' }, emptyDescription: { color: theme.colors.textSecondary, fontSize: theme.typography.body, lineHeight: 21, textAlign: 'center', marginTop: theme.spacing.sm }, emptyButton: { alignSelf: 'stretch', marginTop: theme.spacing.md },
  tabBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: 6 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, gap: 3 }, tabPressed: { opacity: 0.6 }, tabLabel: { color: theme.colors.textMuted, fontSize: 10, fontWeight: '700' }, tabLabelActive: { color: theme.colors.primary },
  iconButton: { minWidth: 48, minHeight: 48, borderRadius: theme.radius.pill, alignItems: 'center', justifyContent: 'center' },
});