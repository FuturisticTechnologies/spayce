import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { AuthScreenProps } from "../../navigation/types";
import { useMockAuth } from "../../config/dev";
import { useAuth } from "../../contexts/AuthContext";
import { isBackendConfigured } from "../../services";

export function LoginScreen({ navigation }: AuthScreenProps<"Login">) {
  const mockMode = useMockAuth();
  const { signIn, signInDummyUser, signInAnonymously } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit() {
    setMessage(null);
    setBusy(true);
    const { error } = await signIn(email.trim(), password);
    setBusy(false);
    if (error) setMessage(error.message);
  }

  async function onAnonymous() {
    setMessage(null);
    setBusy(true);
    const { error } = await signInAnonymously();
    setBusy(false);
    if (error) {
      setMessage(
        `${error.message} If anonymous sign-in is disabled, enable it in Supabase Dashboard → Authentication → Providers → Anonymous.`
      );
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        {mockMode ? (
          <>
            <Text style={styles.banner}>
              Dummy mode (EXPO_PUBLIC_USE_MOCK_AUTH): no emails and no Supabase auth. Not for production.
            </Text>
            <Text style={styles.dummyLabel}>Quick test accounts</Text>
            <Pressable
              style={[styles.dummyButton, busy && styles.buttonDisabled]}
              onPress={() => {
                setMessage(null);
                signInDummyUser("sender");
              }}
              disabled={busy}
            >
              <Text style={styles.dummyButtonText}>Test as sender</Text>
            </Pressable>
            <Pressable
              style={[styles.dummyButton, styles.dummyButtonAlt, busy && styles.buttonDisabled]}
              onPress={() => {
                setMessage(null);
                signInDummyUser("traveler");
              }}
              disabled={busy}
            >
              <Text style={styles.dummyButtonTextAlt}>Test as traveler</Text>
            </Pressable>
            <Text style={styles.hint}>
              Turn off EXPO_PUBLIC_USE_MOCK_AUTH in .env when you want real signup with Supabase.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
            />
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
            />
            {message ? <Text style={styles.error}>{message}</Text> : null}
            <Pressable
              style={[styles.button, busy && styles.buttonDisabled]}
              onPress={onSubmit}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
            </Pressable>
            {isBackendConfigured() ? (
              <>
                <View style={styles.dividerRow}>
                  <View style={styles.divider} />
                  <Text style={styles.dividerText}>or test without email</Text>
                  <View style={styles.divider} />
                </View>
                <Pressable
                  style={[styles.anonButton, busy && styles.buttonDisabled]}
                  onPress={onAnonymous}
                  disabled={busy}
                >
                  <Text style={styles.anonButtonText}>Continue anonymously (Supabase)</Text>
                </Pressable>
              </>
            ) : null}
          </>
        )}

        {!mockMode ? (
          <Pressable onPress={() => navigation.navigate("Register")} style={styles.linkWrap}>
            <Text style={styles.link}>New here? Create an account</Text>
          </Pressable>
        ) : (
          <Text style={styles.linkMuted}>Registration is skipped in dummy mode.</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  banner: {
    fontSize: 13,
    color: "#92400e",
    backgroundColor: "#fef3c7",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    lineHeight: 18,
  },
  dummyLabel: { fontSize: 15, fontWeight: "600", color: "#334155", marginBottom: 10 },
  dummyButton: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  dummyButtonAlt: { backgroundColor: "#0d9488" },
  dummyButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  dummyButtonTextAlt: { color: "#fff", fontSize: 16, fontWeight: "600" },
  hint: { fontSize: 12, color: "#64748b", marginTop: 8, lineHeight: 17 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 14,
    color: "#0f172a",
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  error: { color: "#dc2626", marginBottom: 8, fontSize: 14 },
  linkWrap: { marginTop: 16, alignItems: "center" },
  link: { color: "#2563eb", fontSize: 15 },
  linkMuted: { marginTop: 16, fontSize: 14, color: "#64748b", textAlign: "center" },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  divider: { flex: 1, height: 1, backgroundColor: "#e2e8f0" },
  dividerText: { paddingHorizontal: 10, fontSize: 12, color: "#94a3b8" },
  anonButton: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  anonButtonText: { color: "#475569", fontSize: 15, fontWeight: "600" },
});
