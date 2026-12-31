import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Palette, Radii, Space } from '@/constants/design';
import { useAuth } from '@/context/AuthContext';
import { sendPasswordReset } from '@/services/authService';
import { validateEmail, validatePassword } from '@/utils/validation';

export default function AuthScreen() {
  const router = useRouter();
  const { isConfigured, signIn, signUp } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!isConfigured) {
      Alert.alert(
        'Supabase Not Configured',
        'Please provide your Supabase Project URL and publishable key in `.env` before signing in.'
      );
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      Alert.alert('Invalid Email', emailErr);
      return;
    }
    const passErr = validatePassword(password, mode === 'signup');
    if (passErr) {
      Alert.alert('Invalid Password', passErr);
      return;
    }
    if (mode === 'signup' && !fullName.trim()) {
      Alert.alert('Name Required', 'Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        router.replace('/');
      } else {
        const needsConfirmation = await signUp(email, password, fullName);
        if (needsConfirmation) {
          Alert.alert(
            'Verify Your Email',
            'We sent a confirmation link to your email address. Verify your account, then sign in.',
            [{ text: 'OK', onPress: () => setMode('signin') }]
          );
        } else {
          router.replace('/');
        }
      }
    } catch (err) {
      Alert.alert(
        mode === 'signin' ? 'Sign In Failed' : 'Sign Up Failed',
        err instanceof Error ? err.message : 'Authentication error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!isConfigured) {
      Alert.alert('Supabase Not Configured', 'Configure Supabase before requesting a password reset.');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      Alert.alert('Enter Your Email', 'Type your email address above, then tap Forgot Password.');
      return;
    }
    try {
      await sendPasswordReset(email);
      Alert.alert('Reset Email Sent', 'Check your inbox for a password reset link.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title={mode === 'signin' ? 'Sign In' : 'Create Account'}
        subtitle="Secure Supabase authentication"
        showBack
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!isConfigured ? (
            <View style={styles.pendingBanner}>
              <Ionicons name="cloud-offline-outline" size={20} color={Palette.warning} />
              <Text style={styles.pendingText}>
                Supabase credentials are not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your .env file to activate authentication.
              </Text>
            </View>
          ) : null}

          <View style={styles.hero}>
            <View style={styles.logoBox}>
              <Ionicons name="scan-outline" size={32} color={Palette.primary} />
            </View>
            <Text style={styles.title}>Smart Receipt Scanner</Text>
            <Text style={styles.subtitle}>
              Your receipts, analytics, and budgets are protected per-user with Row Level Security.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[styles.modeBtn, mode === 'signin' && styles.modeBtnActive]}
                onPress={() => setMode('signin')}
              >
                <Text style={[styles.modeText, mode === 'signin' && styles.modeTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, mode === 'signup' && styles.modeBtnActive]}
                onPress={() => setMode('signup')}
              >
                <Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'signup' ? (
              <>
                <Text style={styles.label}>FULL NAME</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Your name"
                  placeholderTextColor={Palette.textDim}
                  autoCapitalize="words"
                />
              </>
            ) : null}

            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Palette.textDim}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />

            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter password'}
                placeholderTextColor={Palette.textDim}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={Palette.textMuted}
                />
              </TouchableOpacity>
            </View>

            {mode === 'signin' ? (
              <TouchableOpacity style={styles.forgotBtn} onPress={() => void handleForgotPassword()}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
              onPress={() => void handleSubmit()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={Palette.primaryText} />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.bg },
  scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.xxxl },
  pendingBanner: {
    flexDirection: 'row',
    gap: Space.sm,
    backgroundColor: Palette.warningSoft,
    borderWidth: 1,
    borderColor: '#5B4523',
    borderRadius: Radii.md,
    padding: Space.md,
    marginBottom: Space.lg,
  },
  pendingText: { flex: 1, color: '#FDE68A', fontSize: 12, lineHeight: 17 },
  hero: { alignItems: 'center', marginVertical: Space.lg },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: Radii.lg,
    backgroundColor: Palette.primarySoft,
    borderWidth: 1,
    borderColor: '#2A595F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.md,
  },
  title: { color: Palette.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: Palette.textMuted, fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Space.xl,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    padding: 4,
    borderRadius: Radii.md,
    marginBottom: Space.sm,
  },
  modeBtn: { flex: 1, paddingVertical: Space.sm + 2, borderRadius: Radii.sm, alignItems: 'center' },
  modeBtnActive: { backgroundColor: Palette.primaryDeep },
  modeText: { color: Palette.textMuted, fontSize: 13, fontWeight: '600' },
  modeTextActive: { color: '#FFFFFF', fontWeight: '700' },
  label: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: Space.md,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.md,
    height: 46,
    color: Palette.text,
    fontSize: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Space.md,
    height: 46,
  },
  passwordInput: { flex: 1, color: Palette.text, fontSize: 14 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: Space.sm },
  forgotText: { color: Palette.primary, fontSize: 12, fontWeight: '600' },
  submitBtn: {
    backgroundColor: Palette.primary,
    borderRadius: Radii.md,
    paddingVertical: Space.lg,
    alignItems: 'center',
    marginTop: Space.xl,
  },
  submitText: { color: Palette.primaryText, fontSize: 15, fontWeight: '700' },
});
