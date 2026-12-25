import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ThemeQuickPill } from '../components/ThemeToggle';

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, authError } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleLogin = async () => {
    if (loading) return;
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your account email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(identifier, password);
      if (!res.success) setError(res.error || 'Could not sign in.');
    } catch (loginError) {
      setError(loginError.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Quick Theme Switcher */}
          <View style={styles.topActionRow}>
            <ThemeQuickPill />
          </View>

          {/* Brand Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoIcon}>⚡</Text>
            </View>
            <Text style={styles.title}>Auto Care Intelligence</Text>
            <Text style={styles.subtitle}>Automotive Health & Service Platform</Text>
          </View>

          {/* Main Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>Sign In</Text>
            <Text style={styles.cardSub}>
              Sign in with the email and password for your customer or mechanic account.
            </Text>

            {error || authError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error || authError}</Text>
              </View>
            ) : null}

            {/* Credential Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor={colors.textMuted}
                value={identifier}
                onChangeText={setIdentifier}
                keyboardType="email-address"
                autoComplete="email"
                autoCapitalize="none"
              />
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter account password"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            {/* Login Action Button */}
            <TouchableOpacity style={[styles.button, loading && { opacity: 0.65 }]} onPress={handleLogin} activeOpacity={0.85} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Authenticate & Enter</Text>}
            </TouchableOpacity>

            <View style={styles.demoSection}>
              <Text style={styles.demoTitle}>Use your registered AutoCare account. Demo credentials are not available.</Text>
            </View>
          </View>

          {/* Footer Note */}
          <Text style={styles.footerNote}>
            Auto Care Intelligence • College Capstone Architecture
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    keyboardView: {
      flex: 1,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 20,
      maxWidth: 500,
      width: '100%',
      alignSelf: 'center',
    },
    topActionRow: {
      alignItems: 'flex-end',
      marginBottom: 10,
    },
    header: {
      alignItems: 'center',
      marginBottom: 28,
    },
    logoBadge: {
      width: 64,
      height: 64,
      borderRadius: 22,
      backgroundColor: colors.primarySoft,
      borderWidth: 1.5,
      borderColor: colors.primaryBorder,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
      shadowColor: colors.primary,
      shadowOpacity: colors.isDark ? 0.25 : 0.14,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
    },
    logoIcon: {
      fontSize: 28,
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: 0.4,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 4,
      fontWeight: '500',
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 24,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      shadowColor: '#000',
      shadowOpacity: colors.isDark ? 0.35 : 0.08,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 8 },
    },
    cardHeader: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.text,
    },
    cardSub: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 4,
      marginBottom: 20,
      lineHeight: 16,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.dangerSoft,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      padding: 12,
      borderRadius: 14,
      marginBottom: 16,
    },
    errorIcon: {
      fontSize: 14,
    },
    errorText: {
      color: colors.dangerText,
      fontSize: 11,
      fontWeight: '600',
      flex: 1,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: 8,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    input: {
      backgroundColor: colors.inputBg,
      borderWidth: 1.2,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 14,
      color: colors.text,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
      shadowColor: colors.primary,
      shadowOpacity: 0.25,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    buttonText: {
      color: colors.onPrimary,
      fontSize: 14,
      fontWeight: '800',
      letterSpacing: 0.4,
    },
    demoSection: {
      marginTop: 24,
      paddingTop: 18,
      borderTopWidth: 1,
      borderTopColor: colors.cardBorder,
    },
    demoTitle: {
      fontSize: 10,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: 10,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    demoButtonsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
    },
    demoBtn: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 6,
      borderRadius: 12,
      borderWidth: 1,
      alignItems: 'center',
    },
    ownerBtn: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryBorder,
    },
    mechBtn: {
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
    },
    tempBtn: {
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
    },
    demoBtnEmoji: {
      fontSize: 16,
      marginBottom: 4,
    },
    demoBtnText: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    footerNote: {
      fontSize: 10,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 24,
      fontWeight: '500',
    },
  });
