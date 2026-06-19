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
import type { UserRole } from "../../types/models";

export function RegisterScreen({ navigation }: AuthScreenProps<"Register">) {
  const mockMode = useMockAuth();
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit() {
    setMessage(null);
    if (!displayName.trim()) {
      setMessage("Please enter your name.");
      return;
    }
    setBusy(true);
    // Since roles are combined, we can default to 'sender' or 'traveler', 
    // but the backend will treat them as the same user capabilities.
    const { error } = await signUp(email.trim(), password, "sender", displayName.trim());
    setBusy(false);
    if (error) setMessage(error.message);
    else
      setMessage(
        "Check your email to confirm your account (if confirmation is enabled in Supabase)."
      );
  }

  if (mockMode) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.mockTitle}>Dummy mode is on</Text>
          <Text style={styles.mockBody}>
            Registration is disabled while EXPO_PUBLIC_USE_MOCK_AUTH is set. Use Sign in → test as sender or
            traveler.
          </Text>
          <Pressable style={styles.button} onPress={() => navigation.navigate("Login")}>
            <Text style={styles.buttonText}>Back to sign in</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.label}>Display name</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Your name"
        />
        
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
          placeholder="At least 6 characters"
        />
        {message ? (
          <Text style={[styles.feedback, message.startsWith("Check") && styles.success]}>
            {message}
          </Text>
        ) : null}
        <Pressable
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={onSubmit}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign up</Text>}
        </Pressable>
        <Pressable onPress={() => navigation.navigate("Login")} style={styles.linkWrap}>
          <Text style={styles.link}>Already have an account? Sign in</Text>
        </Pressable>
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
  roleRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  roleChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
  },
  roleChipActive: {
    borderColor: "#2563eb",
    backgroundColor: "#eff6ff",
  },
  roleChipText: { color: "#64748b", fontWeight: "600" },
  roleChipTextActive: { color: "#2563eb" },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  feedback: { color: "#dc2626", marginBottom: 8, fontSize: 14 },
  success: { color: "#15803d" },
  linkWrap: { marginTop: 16, alignItems: "center" },
  link: { color: "#2563eb", fontSize: 15 },
  mockTitle: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginBottom: 10 },
  mockBody: { fontSize: 15, color: "#475569", lineHeight: 22, marginBottom: 20 },
});
