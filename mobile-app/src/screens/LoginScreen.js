import React, { useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';
import { AppIcon } from '../components/ui';

export default function LoginScreen() {
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { login, signup, authError } = useAuth();

  const handleLogin = async () => {
    setError('');
    setNotice('');
    if ((isSignup && !fullName.trim()) || !identifier.trim() || !password.trim()) {
      setError(isSignup ? 'Please enter your name, email, and password.' : 'Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const result = isSignup
        ? await signup(fullName, identifier, password)
        : await login(identifier, password);
      if (!result.success) setError(result.error || 'Unable to authenticate.');
      else if (result.confirmationRequired) setNotice('Check your email to confirm your account, then sign in.');
    } catch (err) {
      setError(err?.message || 'Unable to authenticate.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Brand Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <AppIcon name="lightning-bolt" size={30} color={colors.primary} />
            </View>
            <Text style={styles.title}>Auto Care Intelligence</Text>
            <Text style={styles.subtitle}>Automotive Health & Service Platform</Text>
          </View>

          {/* Main Card */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>{isSignup ? 'Create Customer Account' : 'Sign In'}</Text>
            <Text style={styles.cardSub}>
              {isSignup ? 'Create a customer account with your email address.' : 'Sign in with the email and password for your customer or mechanic account.'}
            </Text>

            {error || authError ? (
              <View style={styles.errorBox}>
                <AppIcon name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{error || authError}</Text>
              </View>
            ) : null}

            {notice ? <Text style={styles.cardSub}>{notice}</Text> : null}

            {isSignup ? (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput style={styles.input} placeholder="Your name" placeholderTextColor={colors.textMuted} value={fullName} onChangeText={setFullName} autoCapitalize="words" />
              </View>
            ) : null}

            {/* Credential Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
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
            <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={busy} activeOpacity={0.85}>
              <Text style={styles.buttonText}>{busy ? 'Please wait…' : isSignup ? 'Create Account' : 'Sign In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => { setIsSignup((value) => !value); setError(''); setNotice(''); }} style={{ paddingVertical: 12 }}>
              <Text style={[styles.cardSub, { textAlign: 'center' }]}>{isSignup ? 'Already have an account? Sign in' : 'New customer? Create an account'}</Text>
            </TouchableOpacity>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: '#2563eb18',
    borderWidth: 1.5,
    borderColor: '#2563eb40',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#2563eb',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  logoIcon: {
    fontSize: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  cardHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f43f5e15',
    borderWidth: 1,
    borderColor: '#f43f5e40',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
  },
  errorIcon: {
    fontSize: 14,
  },
  errorText: {
    color: '#fda4af',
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
    color: '#cbd5e1',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  buttonText: {
    color: '#020617',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  demoSection: {
    marginTop: 24,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  demoTitle: {
    fontSize: 10,
    color: '#64748b',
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
    backgroundColor: '#2563eb15',
    borderColor: '#2563eb35',
  },
  mechBtn: {
    backgroundColor: '#f59e0b15',
    borderColor: '#f59e0b35',
  },
  tempBtn: {
    backgroundColor: '#10b98115',
    borderColor: '#10b98135',
  },
  demoBtnEmoji: {
    fontSize: 16,
    marginBottom: 4,
  },
  demoBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
});
