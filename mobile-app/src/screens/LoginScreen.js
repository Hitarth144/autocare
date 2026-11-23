import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('9876543210');
  const [password, setPassword] = useState('OwnerPass@123');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleLogin = () => {
    setError('');
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your Phone Number or 4-Digit Mechanic Code.');
      return;
    }

    const res = login(identifier, password);
    if (!res.success) {
      setError('Invalid login credentials.');
    }
  };

  const fillQuick = (id, pass) => {
    setIdentifier(id);
    setPassword(pass);
    setError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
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
              Enter your mobile phone number as an Owner, or your 4-digit code as a Mechanic.
            </Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Credential Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number / 4-Digit Code</Text>
              <TextInput
                style={styles.input}
                placeholder="Phone (Owner) or 4-digit Code (Mechanic)"
                placeholderTextColor={colors.textMuted}
                value={identifier}
                onChangeText={setIdentifier}
                keyboardType="numeric"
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
            <TouchableOpacity style={styles.button} onPress={handleLogin} activeOpacity={0.85}>
              <Text style={styles.buttonText}>Authenticate & Enter</Text>
            </TouchableOpacity>

            {/* One-Tap Demo Quick Fill Section */}
            <View style={styles.demoSection}>
              <Text style={styles.demoTitle}>Instant Demo Profiles:</Text>
              <View style={styles.demoButtonsRow}>
                <TouchableOpacity
                  style={[styles.demoBtn, styles.ownerBtn]}
                  onPress={() => fillQuick('9876543210', 'OwnerPass@123')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.demoBtnEmoji}>🚗</Text>
                  <Text style={styles.demoBtnText}>Vehicle Owner</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.demoBtn, styles.mechBtn]}
                  onPress={() => fillQuick('1001', 'MechPass@123')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.demoBtnEmoji}>🔧</Text>
                  <Text style={styles.demoBtnText}>Mechanic (#1001)</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.demoBtn, styles.tempBtn]}
                  onPress={() => fillQuick('9811223344', 'TempPass@123')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.demoBtnEmoji}>🔑</Text>
                  <Text style={styles.demoBtnText}>Temp Password</Text>
                </TouchableOpacity>
              </View>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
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
    backgroundColor: '#0284c718',
    borderWidth: 1.5,
    borderColor: '#0284c740',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#0284c7',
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
    color: '#f8fafc',
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  cardHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
  },
  cardSub: {
    fontSize: 11,
    color: '#94a3b8',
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
    backgroundColor: '#090d16',
    borderWidth: 1.2,
    borderColor: '#1e293b',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#f8fafc',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  button: {
    backgroundColor: '#0284c7',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#0284c7',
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
    borderTopColor: '#1e293b',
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
    backgroundColor: '#0284c715',
    borderColor: '#0284c735',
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
    color: '#f1f5f9',
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 10,
    color: '#475569',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
});
