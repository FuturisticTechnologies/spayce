import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors } from "../../theme/colors";
import { useAuth } from "../../contexts/AuthContext";
import { supabaseSpaceService } from "../../services/supabase/supabaseSpaceService";
import { COMMON_CURRENCIES, getCurrencyForCountry } from "../../lib/currencies";
import { useWalletState } from "../../hooks/useWalletState";

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "India",
  "Germany",
  "France",
  "Japan",
  "United Arab Emirates",
  "Singapore",
];

export function CreateSpaceScreen({ navigation }: any) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    fromCountry: "",
    fromCity: "",
    fromArea: "",
    fromPostcode: "",
    travelDate: null as Date | null,
    toCountry: "",
    toCity: "",
    toArea: "",
    toPostcode: "",
    landingDate: null as Date | null,
    availableKg: "",
    specifications: "",
    costPerKg: "",
    currency: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDatePicker, setShowDatePicker] = useState<"travel" | "landing" | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [publishedWalletState, setPublishedWalletState] = useState<import("../../types/wallet").WalletState | null>(null);
  const [isCheckingOverlap, setIsCheckingOverlap] = useState(false);

  const { walletState, walletLoading, refreshWallet } = useWalletState();

  // Reset form when screen is focused
  useFocusEffect(
    useCallback(() => {
      setForm({
        fromCountry: "",
        fromCity: "",
        fromArea: "",
        fromPostcode: "",
        travelDate: null,
        toCountry: "",
        toCity: "",
        toArea: "",
        toPostcode: "",
        landingDate: null,
        availableKg: "",
        specifications: "",
        costPerKg: "",
        currency: "",
      });
      setErrors({});
      setShowDatePicker(null);
      setShowSuccessModal(false);
      setIsCheckingOverlap(false);
      refreshWallet();
    }, [refreshWallet])
  );

  const updateForm = (key: keyof typeof form, value: any) => {
    setForm((prev) => {
      const updated = { ...prev, [key]: value };
      if (key === "fromCountry" && value && !updated.currency) {
        updated.currency = getCurrencyForCountry(value);
      }
      return updated;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!form.fromCountry) newErrors.fromCountry = "Required";
    if (!form.fromCity) newErrors.fromCity = "Required";
    if (!form.toCountry) newErrors.toCountry = "Required";
    if (!form.toCity) newErrors.toCity = "Required";
    if (!form.travelDate) newErrors.travelDate = "Required";
    if (!form.landingDate) newErrors.landingDate = "Required";

    const kg = parseFloat(form.availableKg);
    if (!form.availableKg || isNaN(kg) || kg <= 0) {
      newErrors.availableKg = "Must be > 0";
    }

    // Validate cost (optional, but if provided must be positive)
    if (form.costPerKg) {
      const cost = parseFloat(form.costPerKg);
      if (isNaN(cost) || cost <= 0) {
        newErrors.costPerKg = "Must be > 0";
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (form.travelDate && form.travelDate <= today) {
      newErrors.travelDate = "Must be a future date";
    }

    if (form.travelDate && form.landingDate && form.travelDate > form.landingDate) {
      newErrors.landingDate = "Must be after travel date";
      newErrors.travelDate = "Must be before landing date";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkOverlap = async () => {
    if (!form.travelDate || !form.landingDate) return false;
    
    try {
      setIsCheckingOverlap(true);
      const hasOverlap = await supabaseSpaceService.checkDateOverlap(
        user!.id,
        form.travelDate,
        form.landingDate
      );

      if (hasOverlap) {
        Alert.alert(
          "Date Overlap",
          "You already have a space published during these dates. Please edit the existing space or change your dates.",
          [{ text: "OK", style: "default" }]
        );
        return true;
      }
      return false;
    } catch (error: any) {
      Alert.alert("Error", "Could not check for date overlaps. Please try again.");
      return false;
    } finally {
      setIsCheckingOverlap(false);
    }
  };

  const totalSpaceCredits = walletState ? walletState.spaces_credit + walletState.spaces_free_remaining : 0;
  const publishDisabled = !walletLoading && totalSpaceCredits <= 0;

  const handlePublish = async () => {
    if (!validate()) {
      Alert.alert("Validation Error", "Please fill all required fields correctly.");
      return;
    }

    if (!user) {
      Alert.alert("Authentication Error", "You must be logged in to create a space.");
      return;
    }

    if (!walletLoading && totalSpaceCredits <= 0) {
      Alert.alert(
        "Insufficient Credits",
        "You do not have enough space credits to publish. Save a draft or purchase more credits."
      );
      return;
    }

    if (!user) {
      Alert.alert("Authentication Error", "You must be logged in to create a space.");
      return;
    }

    if (await checkOverlap()) {
      return;
    }

    try {
      const result = await supabaseSpaceService.createSpace(user.id, {
        fromCountry: form.fromCountry,
        fromCity: form.fromCity,
        fromArea: form.fromArea,
        fromPostcode: form.fromPostcode,
        toCountry: form.toCountry,
        toCity: form.toCity,
        toArea: form.toArea,
        toPostcode: form.toPostcode,
        travelDate: form.travelDate!,
        landingDate: form.landingDate!,
        availableKg: parseFloat(form.availableKg),
        specifications: form.specifications,
        status: "active",
        costPerKg: form.costPerKg ? parseFloat(form.costPerKg) : undefined,
        currency: form.currency || undefined,
      });

      setPublishedWalletState(result.walletState ?? null);
      await refreshWallet();
      setShowSuccessModal(true);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleSaveDraft = async () => {
    if (!user) {
      Alert.alert("Authentication Error", "You must be logged in to create a space.");
      return;
    }

    // Quick partial validation for draft (ensure we at least have cities and dates)
    if (!form.fromCity || !form.toCity || !form.travelDate || !form.landingDate || !form.availableKg) {
      Alert.alert("Missing Fields", "Please provide at least From City, To City, Available KG, and both Dates to save a draft.");
      return;
    }

    try {
      await supabaseSpaceService.createSpace(user.id, {
        fromCountry: form.fromCountry,
        fromCity: form.fromCity,
        fromArea: form.fromArea,
        fromPostcode: form.fromPostcode,
        toCountry: form.toCountry,
        toCity: form.toCity,
        toArea: form.toArea,
        toPostcode: form.toPostcode,
        travelDate: form.travelDate!,
        landingDate: form.landingDate!,
        availableKg: parseFloat(form.availableKg),
        specifications: form.specifications,
        status: "draft",
        costPerKg: form.costPerKg ? parseFloat(form.costPerKg) : undefined,
        currency: form.currency || undefined,
      });

      Alert.alert("Draft Saved", "Your space has been saved as a draft.");
      navigation.goBack();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    const currentPicker = showDatePicker;
    setShowDatePicker(Platform.OS === "ios" ? showDatePicker : null);
    if (selectedDate && currentPicker) {
      if (currentPicker === "travel") {
        updateForm("travelDate", selectedDate);
      } else {
        updateForm("landingDate", selectedDate);
      }
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Create Space</Text>
        <View style={styles.walletBanner}>
          <Text style={styles.walletBannerTitle}>Space credit required</Text>
          <Text style={styles.walletBannerText}>
            {walletLoading
              ? "Checking your wallet..."
              : walletState
              ? `Publishing this space consumes 1 credit. ${totalSpaceCredits} available (${walletState.spaces_credit} paid${walletState.spaces_free_remaining ? ` + ${walletState.spaces_free_remaining} free this month` : ""}).`
              : "Unable to load wallet balances."}
          </Text>
          {!walletLoading && totalSpaceCredits <= 0 ? (
            <Text style={styles.walletBannerWarning}>
              You need credits to publish. Save a draft or add funds in the wallet.
            </Text>
          ) : null}
        </View>

        {/* SECTION: TRIP ROUTE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Route</Text>

          {/* FROM */}
          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>From</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={form.fromCountry}
                onValueChange={(v) => updateForm("fromCountry", v)}
                style={styles.picker}
              >
                <Picker.Item label="Select Country *" value="" color={colors.textMuted} />
                {COUNTRIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>
            {errors.fromCountry && <Text style={styles.errorText}>{errors.fromCountry}</Text>}

            <TextInput
              style={[styles.input, errors.fromCity && styles.inputError]}
              placeholder="City *"
              value={form.fromCity}
              onChangeText={(v) => updateForm("fromCity", v)}
            />
            {errors.fromCity && <Text style={styles.errorText}>{errors.fromCity}</Text>}

            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex1, { marginRight: 8 }]}
                placeholder="Area (Optional)"
                value={form.fromArea}
                onChangeText={(v) => updateForm("fromArea", v)}
              />
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="Postcode"
                value={form.fromPostcode}
                onChangeText={(v) => updateForm("fromPostcode", v)}
              />
            </View>

            <Pressable style={styles.dateButton} onPress={() => setShowDatePicker("travel")}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={form.travelDate ? styles.dateText : styles.datePlaceholder}>
                {form.travelDate ? form.travelDate.toLocaleDateString() : "Travel Date *"}
              </Text>
            </Pressable>
            {errors.travelDate && <Text style={styles.errorText}>{errors.travelDate}</Text>}
          </View>

          {/* TO */}
          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>To</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={form.toCountry}
                onValueChange={(v) => updateForm("toCountry", v)}
                style={styles.picker}
              >
                <Picker.Item label="Select Country *" value="" color={colors.textMuted} />
                {COUNTRIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>
            {errors.toCountry && <Text style={styles.errorText}>{errors.toCountry}</Text>}

            <TextInput
              style={[styles.input, errors.toCity && styles.inputError]}
              placeholder="City *"
              value={form.toCity}
              onChangeText={(v) => updateForm("toCity", v)}
            />
            {errors.toCity && <Text style={styles.errorText}>{errors.toCity}</Text>}

            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex1, { marginRight: 8 }]}
                placeholder="Area (Optional)"
                value={form.toArea}
                onChangeText={(v) => updateForm("toArea", v)}
              />
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="Postcode"
                value={form.toPostcode}
                onChangeText={(v) => updateForm("toPostcode", v)}
              />
            </View>

            <Pressable style={styles.dateButton} onPress={() => setShowDatePicker("landing")}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={form.landingDate ? styles.dateText : styles.datePlaceholder}>
                {form.landingDate ? form.landingDate.toLocaleDateString() : "Landing Date *"}
              </Text>
            </Pressable>
            {errors.landingDate && <Text style={styles.errorText}>{errors.landingDate}</Text>}
          </View>
        </View>

        {/* SECTION: SPACE DETAILS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Space Details</Text>
          <TextInput
            style={[styles.input, errors.availableKg && styles.inputError]}
            placeholder="Available space (KG) *"
            keyboardType="numeric"
            value={form.availableKg}
            onChangeText={(v) => updateForm("availableKg", v)}
          />
          {errors.availableKg && <Text style={styles.errorText}>{errors.availableKg}</Text>}

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Specifications / Constraints (Optional)"
            multiline
            numberOfLines={4}
            value={form.specifications}
            onChangeText={(v) => updateForm("specifications", v)}
          />

          {/* COST SECTION */}
          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>Shipping Cost (Optional)</Text>
            
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex1, { marginRight: 8 }, errors.costPerKg && styles.inputError]}
                placeholder="Cost per KG"
                keyboardType="decimal-pad"
                value={form.costPerKg}
                onChangeText={(v) => updateForm("costPerKg", v)}
              />
              <View style={[styles.pickerContainer, styles.flex1]}>
                <Picker
                  selectedValue={form.currency}
                  onValueChange={(v) => updateForm("currency", v)}
                  style={styles.picker}
                >
                  <Picker.Item label="Select Currency" value="" color={colors.textMuted} />
                  {COMMON_CURRENCIES.map((c) => (
                    <Picker.Item key={c} label={c} value={c} />
                  ))}
                </Picker>
              </View>
            </View>
            {errors.costPerKg && <Text style={styles.errorText}>{errors.costPerKg}</Text>}
            <Text style={styles.helperText}>Leave empty if you prefer to quote individually</Text>
          </View>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionContainer}>
          <Pressable
            style={[styles.btn, styles.btnPrimary, publishDisabled && styles.btnDisabled]}
            onPress={handlePublish}
            disabled={publishDisabled}
          >
            <Text style={styles.btnPrimaryText}>Publish Space</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnSecondary]} onPress={handleSaveDraft}>
            <Text style={styles.btnSecondaryText}>Save Draft</Text>
          </Pressable>
          <Pressable style={styles.btnCancel} onPress={() => navigation.goBack()}>
            <Text style={styles.btnCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* DATE PICKER */}
      {showDatePicker && (
        <DateTimePicker
          value={
            showDatePicker === "travel"
              ? form.travelDate || new Date()
              : form.landingDate || new Date()
          }
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}
      {Platform.OS === "ios" && showDatePicker && (
         <View style={styles.iosPickerDoneBar}>
            <Pressable onPress={() => setShowDatePicker(null)}>
              <Text style={styles.iosPickerDoneText}>Done</Text>
            </Pressable>
         </View>
      )}

      {/* SUCCESS MODAL */}
      <Modal visible={showSuccessModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark" size={32} color="#fff" />
            </View>
            <Text style={styles.modalTitle}>Space Published!</Text>
            <Text style={styles.modalBody}>
              Your {form.availableKg}KG space from {form.fromCity} to {form.toCity} is now live.
            </Text>
            {publishedWalletState ? (
              <Text style={[styles.modalBody, { marginTop: 12 }]}> 
                Remaining: {publishedWalletState.spaces_credit + publishedWalletState.spaces_free_remaining} total ({publishedWalletState.spaces_credit} paid{publishedWalletState.spaces_free_remaining ? ` + ${publishedWalletState.spaces_free_remaining} free` : ""})
              </Text>
            ) : null}
            <Pressable
              style={[styles.btn, styles.btnPrimary, { width: "100%", marginTop: 24 }]}
              onPress={() => {
                setShowSuccessModal(false);
                // MySpaces is in the Home stack, so we need to navigate to the Home tab -> MySpaces screen
                navigation.getParent()?.navigate("Home", { screen: "MySpaces" });
              }}
            >
              <Text style={styles.btnPrimaryText}>View My Spaces</Text>
            </Pressable>
            <Pressable
              style={{ marginTop: 16 }}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.getParent()?.navigate("Home", { screen: "Dashboard" });
              }}
            >
              <Text style={styles.btnCancelText}>Back to Dashboard</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: 24, paddingBottom: 60 },
  pageTitle: { fontSize: 24, fontWeight: "800", color: colors.text, marginBottom: 24 },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 16 },
  subSection: { marginBottom: 16 },
  subSectionTitle: { fontSize: 14, fontWeight: "600", color: colors.textSecondary, marginBottom: 8, textTransform: "uppercase" },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: -8,
    marginBottom: 12,
    marginLeft: 4,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  flex1: { flex: 1 },
  pickerContainer: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 12,
    overflow: "hidden",
  },
  picker: {
    height: 50,
    width: "100%",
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
  walletBannerWarning: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "600",
    color: colors.danger,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  datePlaceholder: { color: colors.textMuted, fontSize: 16, marginLeft: 10 },
  dateText: { color: colors.text, fontSize: 16, marginLeft: 10 },
  actionContainer: { marginTop: 8 },
  btn: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  btnSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
  btnSecondaryText: { color: colors.primary, fontSize: 16, fontWeight: "700" },
  btnCancel: { alignItems: "center", paddingVertical: 12 },
  btnCancelText: { color: colors.textSecondary, fontSize: 16, fontWeight: "600" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 22, fontWeight: "800", color: colors.text, marginBottom: 8 },
  modalBody: { fontSize: 15, color: colors.textSecondary, textAlign: "center", lineHeight: 22 },
  iosPickerDoneBar: {
    position: 'absolute',
    bottom: 215, // Approx height of iOS picker
    right: 0,
    left: 0,
    backgroundColor: '#f8f8f8',
    padding: 10,
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  iosPickerDoneText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: -8,
    marginBottom: 12,
    marginLeft: 4,
  },
});
