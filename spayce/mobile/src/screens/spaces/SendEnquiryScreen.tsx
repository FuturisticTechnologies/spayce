import React, { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import { colors } from "../../theme/colors";
import { supabaseRequestService } from "../../services/supabase/supabaseRequestService";
import { useAuth } from "../../contexts/AuthContext";
import { useWalletState } from "../../hooks/useWalletState";

export function SendEnquiryScreen({ route, navigation }: any) {
  const { spaceId } = route.params;
  const { user } = useAuth();
  const { walletState, walletLoading, refreshWallet } = useWalletState();
  
  const [form, setForm] = useState({
    itemDetails: "",
    requestedKg: "",
    approxCost: "",
    comments: "",
  });

  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshWallet();
    }, [refreshWallet])
  );

  const updateForm = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSend = async () => {
    if (!user) {
      Alert.alert("Authentication Error", "You must be logged in to send an enquiry.");
      return;
    }

    if (!form.itemDetails || !form.requestedKg || !form.approxCost) {
      Alert.alert("Missing Fields", "Please fill out all required fields.");
      return;
    }

    // Check if user already has an active request for this space
    const alreadyHasRequest = await supabaseRequestService.hasActiveRequest(spaceId, user.id);
    if (alreadyHasRequest) {
      Alert.alert("Duplicate Request", "You already have an active enquiry for this space. Please wait for a response or check your existing requests.");
      return;
    }

    const totalRequestCredits = walletState ? walletState.requests_credit + walletState.requests_free_remaining : 0;
    if (!walletLoading && totalRequestCredits <= 0) {
      Alert.alert(
        "Insufficient Credits",
        "You do not have enough request credits to send this enquiry. Purchase more credits or wait for the monthly free allowance."
      );
      return;
    }

    const kg = parseFloat(form.requestedKg);
    const cost = parseFloat(form.approxCost);

    if (isNaN(kg) || kg <= 0) {
      Alert.alert("Invalid Input", "Please enter a valid weight in KG.");
      return;
    }

    if (isNaN(cost) || cost < 0) {
      Alert.alert("Invalid Input", "Please enter a valid approximate cost.");
      return;
    }

    try {
      setLoading(true);
      const result = await supabaseRequestService.createRequest({
        spaceId,
        senderUserId: user.id,
        itemDetails: form.itemDetails,
        requestedKg: kg,
        approxCost: cost,
        comments: form.comments,
      });

      await refreshWallet();

      const remaining = result.walletState.requests_credit + result.walletState.requests_free_remaining;
      const remainingText = `${remaining} available (${result.walletState.requests_credit} paid${result.walletState.requests_free_remaining ? ` + ${result.walletState.requests_free_remaining} free` : ""})`;

      Alert.alert("Success", `Your enquiry has been sent! Remaining requests: ${remainingText}`, [
        {
          text: "OK",
          onPress: () => {
            navigation.goBack();
          }
        }
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const availableRequests = walletState ? walletState.requests_credit + walletState.requests_free_remaining : 0;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Send Enquiry</Text>
        <Text style={styles.subtitle}>Provide details about the items you want to send.</Text>
        <View style={styles.walletBanner}>
          <Text style={styles.walletBannerTitle}>Request credit required</Text>
          <Text style={styles.walletBannerText}>
            {walletLoading
              ? "Checking wallet..."
              : walletState
              ? `Sending this enquiry consumes 1 request credit. ${availableRequests} available (${walletState.requests_credit} paid${walletState.requests_free_remaining ? ` + ${walletState.requests_free_remaining} free this month` : ""}).`
              : "Unable to load wallet balances."}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Items Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g. 2 books, a jacket, and some snacks"
            multiline
            numberOfLines={3}
            value={form.itemDetails}
            onChangeText={(v) => updateForm("itemDetails", v)}
          />

          <View style={styles.row}>
            <View style={styles.flex1}>
              <Text style={styles.label}>Weight (KG) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 2.5"
                keyboardType="numeric"
                value={form.requestedKg}
                onChangeText={(v) => updateForm("requestedKg", v)}
              />
            </View>
            <View style={{ width: 16 }} />
            <View style={styles.flex1}>
              <Text style={styles.label}>Approx Cost ($) *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 50"
                keyboardType="numeric"
                value={form.approxCost}
                onChangeText={(v) => updateForm("approxCost", v)}
              />
            </View>
          </View>

          <Text style={styles.label}>Additional Comments</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any special instructions or questions for the traveller?"
            multiline
            numberOfLines={3}
            value={form.comments}
            onChangeText={(v) => updateForm("comments", v)}
          />
        </View>

        <View style={styles.actionContainer}>
          <Pressable 
            style={[styles.btn, styles.btnPrimary, (loading || (!walletLoading && availableRequests <= 0)) && styles.btnDisabled]} 
            onPress={handleSend}
            disabled={loading || (!walletLoading && availableRequests <= 0)}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnPrimaryText}>Submit Enquiry</Text>
            )}
          </Pressable>
          <Pressable style={styles.btnCancel} onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={styles.btnCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: 24, paddingBottom: 60 },
  pageTitle: { fontSize: 24, fontWeight: "800", color: colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.textSecondary, marginBottom: 24, lineHeight: 22 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    marginBottom: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  walletBanner: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  walletBannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
  },
  walletBannerText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  flex1: { flex: 1 },
  actionContainer: { marginTop: 8 },
  btn: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnDisabled: { opacity: 0.7 },
  btnPrimaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  btnCancel: { alignItems: "center", paddingVertical: 12 },
  btnCancelText: { color: colors.textSecondary, fontSize: 16, fontWeight: "600" },
});