import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView, Linking, Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { auth } from '../firebaseConfig';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!isLogin && !agreedToTerms) {
  setError('Please agree to the Terms of Service and Privacy Policy.');
  return;
}
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
      router.replace('/');
    } catch (err: any) {
      switch (err.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
        case 'auth/invalid-login-credentials':
          setError('Invalid email or password.');
          break;
        case 'auth/email-already-in-use':
          setError('An account with this email already exists.');
          break;
        case 'auth/invalid-email':
          setError('Please enter a valid email address.');
          break;
        case 'auth/too-many-requests':
          setError('Too many attempts. Please try again later.');
          break;
        default:
          setError(`Something went wrong. (${err.code})`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
  colors={['#1a1040', '#0d0d1a', '#0A0A0F']}
  style={styles.container}
>
<SafeAreaView style={[styles.container, { backgroundColor: 'transparent' }]}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Image
              source={require('../assets/images/StreamPick-icon-1024.png')}
              style={styles.logo}
            />
            <Text style={styles.appName}>StreamPick</Text>
            <Text style={styles.tagline}>Find what to watch tonight</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.formTitle}>
              {isLogin ? 'Welcome back 👋' : 'Create account'}
            </Text>
            <Text style={styles.formSubtitle}>
              {isLogin
                ? 'Sign in to access your watchlist and recommendations'
                : 'Join StreamPick and never wonder what to watch again'}
            </Text>

            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="your@email.com"
              placeholderTextColor="#555"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="At least 6 characters"
                placeholderTextColor="#555"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
{!isLogin && (
  <TouchableOpacity
    style={styles.checkboxRow}
    onPress={() => setAgreedToTerms(!agreedToTerms)}
  >
    <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
      {agreedToTerms && <Text style={styles.checkmark}>✓</Text>}
    </View>
    <Text style={styles.checkboxText}>
  I agree to the{' '}
  <Text
    style={styles.checkboxLink}
    onPress={() => Linking.openURL('https://anarat2022.github.io/streampick-legal/')}
  >
    Terms of Service
  </Text>
  {' '}and{' '}
  <Text
    style={styles.checkboxLink}
    onPress={(e) => {
      e.stopPropagation();
      Linking.openURL('https://anarat2022.github.io/streampick-legal/');
    }}
  >
    Privacy Policy
  </Text>
</Text>
  </TouchableOpacity>
)}
            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>⚠ {error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleAuth}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>
                  {isLogin ? 'Sign in' : 'Create account'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => { setIsLogin(!isLogin); setError(''); }}
            >
              <Text style={styles.switchText}>
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <Text style={styles.switchTextBold}>
                  {isLogin ? 'Sign up' : 'Sign in'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  inner: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 44,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 20,
    marginBottom: 14,
  },
  appName: {
    fontSize: 34,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    color: '#555',
  },
  form: {
    backgroundColor: '#141418',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1E1E2A',
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
  },
  formSubtitle: {
    fontSize: 13,
    color: '#555',
    marginBottom: 28,
    lineHeight: 20,
  },
  inputLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#0A0A0F',
    borderRadius: 12,
    padding: 14,
    color: '#fff',
    fontSize: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1E1E2A',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0A0F',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E1E2A',
    marginBottom: 20,
  },
  passwordInput: {
    flex: 1,
    padding: 14,
    color: '#fff',
    fontSize: 15,
  },
  eyeBtn: { padding: 14 },
  eyeIcon: { fontSize: 18 },
  errorContainer: {
    backgroundColor: 'rgba(255, 82, 82, 0.08)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 82, 82, 0.2)',
  },
  errorText: { color: '#FF5252', fontSize: 13 },
  btn: {
    backgroundColor: '#6C63FF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  switchBtn: { alignItems: 'center', marginTop: 20 },
  switchText: { color: '#555', fontSize: 14 },
  switchTextBold: { color: '#6C63FF', fontWeight: '600' },
  checkboxRow: {
  flexDirection: 'row', alignItems: 'flex-start',
  gap: 10, marginBottom: 16
},
checkbox: {
  width: 20, height: 20, borderRadius: 4,
  borderWidth: 1.5, borderColor: '#444',
  justifyContent: 'center', alignItems: 'center',
  marginTop: 2, flexShrink: 0
},
checkboxChecked: {
  backgroundColor: '#6C63FF', borderColor: '#6C63FF'
},
checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
checkboxText: { flex: 1, color: '#888', fontSize: 13, lineHeight: 20 },
checkboxLink: { color: '#6C63FF', fontWeight: '500' },
});