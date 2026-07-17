import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useWalletState } from "../../hooks/useWalletState";
import { colors } from "../../theme/colors";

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

const SORT_OPTIONS = [
  { label: "Best match", value: "best" },
  { label: "Earliest travel", value: "earliest" },
  { label: "Closest route", value: "closest" },
];

export function SearchSpacesScreen({ navigation }: any) {
  const [filters, setFilters] = useState({
    fromCountry: "",
    fromCity: "",
    toCountry: "",
    toCity: "",
    sortBy: "best",
  });

  const updateFilter = (key: keyof typeof filters, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClear = () => {
    setFilters({
      fromCountry: "",
      fromCity: "",
      toCountry: "",
      toCity: "",
      sortBy: "best",
    });
  };

  const { walletState, walletLoading, refreshWallet } = useWalletState();

  useFocusEffect(
    useCallback(() => {
      refreshWallet();
    }, [refreshWallet])
  );

  const requestBalanceLabel = walletLoading
    ? "Loading available requests..."
    : walletState
    ? `Requests available: ${walletState.requests_credit + walletState.requests_free_remaining} (${walletState.requests_credit} paid${walletState.requests_free_remaining ? ` + ${walletState.requests_free_remaining} free` : ""})`
    : "Requests available: 0";

  const handleApplyFilters = () => {
    navigation.navigate("SearchResults", { filters });
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Search Spaces</Text>
        <View style={styles.walletInfoBanner}>
          <Text style={styles.walletLabel}>{requestBalanceLabel}</Text>
        </View>

        {/* SECTION: ROUTE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route</Text>

          {/* FROM */}
          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>From</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={filters.fromCountry}
                onValueChange={(v) => updateFilter("fromCountry", v)}
                style={styles.picker}
              >
                <Picker.Item label="Any Country" value="" color={colors.textMuted} />
                {COUNTRIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>

            <TextInput
              style={styles.input}
              placeholder="City"
              value={filters.fromCity}
              onChangeText={(v) => updateFilter("fromCity", v)}
            />
          </View>

          {/* TO */}
          <View style={styles.subSection}>
            <Text style={styles.subSectionTitle}>To</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={filters.toCountry}
                onValueChange={(v) => updateFilter("toCountry", v)}
                style={styles.picker}
              >
                <Picker.Item label="Any Country" value="" color={colors.textMuted} />
                {COUNTRIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>

            <TextInput
              style={styles.input}
              placeholder="City"
              value={filters.toCity}
              onChangeText={(v) => updateFilter("toCity", v)}
            />
          </View>
        </View>

        {/* SECTION: DATES & SORTING */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sorting</Text>
          
          <Text style={styles.subSectionTitle}>Sort Results By</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={filters.sortBy}
              onValueChange={(v) => updateFilter("sortBy", v)}
              style={styles.picker}
            >
              {SORT_OPTIONS.map((opt) => (
                <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
              ))}
            </Picker>
          </View>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionContainer}>
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={handleApplyFilters}>
            <Ionicons name="search" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.btnPrimaryText}>Apply Filters</Text>
          </Pressable>
          
          <Pressable style={styles.btnCancel} onPress={handleClear}>
            <Text style={styles.btnCancelText}>Clear All</Text>
          </Pressable>
        </View>
      </ScrollView>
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
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
  },
  datePlaceholder: { color: colors.textMuted, fontSize: 14, marginLeft: 8 },
  dateText: { color: colors.text, fontSize: 14, marginLeft: 8 },
  actionContainer: { marginTop: 8 },
  btn: {
    flexDirection: "row",
    justifyContent: "center",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  btnCancel: { alignItems: "center", paddingVertical: 12 },
  btnCancelText: { color: colors.textSecondary, fontSize: 16, fontWeight: "600" },
  walletInfoBanner: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  walletLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  iosPickerDoneBar: {
    position: 'absolute',
    bottom: 215,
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
  }
});