import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View, ActivityIndicator } from "react-native";
import { colors } from "../../theme/colors";
import { AvatarWithInitials } from "../../components/dashboard/AvatarWithInitials";
import { supabaseSpaceService } from "../../services/supabase/supabaseSpaceService";
import { MatchItem } from "../../services/contracts/spaceService";

export function SearchResultsScreen({ route, navigation }: any) {
  // `filters` payload passed from SearchSpacesScreen
  const { filters } = route.params || {};

  const [data, setData] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const results = await supabaseSpaceService.searchSpaces(filters);
      setData(results);
    } catch (error: any) {
      Alert.alert("Search Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEnquiry = (item: MatchItem) => {
    navigation.navigate("SendEnquiry", { spaceId: item.id });
  };

  const handleViewDetails = (item: MatchItem) => {
    navigation.navigate("SpaceDetails", { spaceId: item.id });
  };

  const renderItem = ({ item }: { item: MatchItem }) => {
    return (
      <View style={styles.card}>
        {/* Header: Traveller Info */}
        <View style={styles.cardHeader}>
          <AvatarWithInitials uri={item.travellerAvatarUrl} name={item.travellerName} email={null} size={40} />
          <View style={styles.travellerInfo}>
            <Text style={styles.travellerName}>{item.travellerName}</Text>
            <View style={styles.matchBadge}>
              <Ionicons name="sparkles" size={12} color={colors.accent} style={{ marginRight: 4 }} />
              <Text style={styles.matchText}>{item.matchScoreReason}</Text>
            </View>
          </View>
        </View>

        {/* Body: Route & Date */}
        <View style={styles.routeContainer}>
          <Text style={styles.cityText}>{item.fromCity}</Text>
          <Ionicons name="arrow-forward" size={20} color={colors.textMuted} style={styles.routeIcon} />
          <Text style={styles.cityText}>{item.toCity}</Text>
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>{item.travelDate}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="briefcase-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>{item.availableKg} KG Available</Text>
          </View>
        </View>

        {item.costPerKg && item.currency && (
          <View style={styles.costRow}>
            <Ionicons name="pricetag-outline" size={16} color={colors.accent} />
            <Text style={styles.costText}>
              {item.currency} {item.costPerKg.toFixed(2)} per KG
            </Text>
          </View>
        )}

        <Text style={styles.specsExcerpt} numberOfLines={2}>
          &quot;{item.specsExcerpt}&quot;
        </Text>

        {/* Actions */}
        <View style={styles.cardActions}>
          <Pressable style={[styles.btn, styles.btnSecondary]} onPress={() => handleViewDetails(item)}>
            <Text style={styles.btnSecondaryText}>View Details</Text>
          </Pressable>
          <Pressable 
            style={[styles.btn, styles.btnPrimary, item.hasActiveRequest && styles.btnDisabled]} 
            onPress={() => !item.hasActiveRequest && handleSendEnquiry(item)}
            disabled={item.hasActiveRequest}
          >
            <Text style={styles.btnPrimaryText}>{item.hasActiveRequest ? "Sent" : "Send Enquiry"}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.textSecondary }}>Searching spaces...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Search Results</Text>
            {data.length > 0 && (
              <Text style={styles.hint}>Found {data.length} travellers matching your criteria.</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="search-outline" size={32} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No matching spaces found</Text>
            <Text style={styles.emptyHint}>
              We couldn&apos;t find any travellers matching your exact filters right now.
            </Text>
            
            <View style={styles.suggestionsBox}>
              <Text style={styles.suggestionsTitle}>Try broadening your search:</Text>
              <Text style={styles.suggestionItem}>• Remove specific Area or City filters</Text>
              <Text style={styles.suggestionItem}>• Increase your travel date range</Text>
              <Text style={styles.suggestionItem}>• Clear the Contents description</Text>
            </View>

            <Pressable style={styles.emptyBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.emptyBtnText}>Adjust Filters</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  listContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 6,
  },
  hint: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  travellerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  travellerName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  matchBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.accentMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  matchText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.accent,
  },
  routeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cityText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  routeIcon: {
    marginHorizontal: 12,
  },
  detailsRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  detailText: {
    marginLeft: 6,
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  costRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: colors.accentMuted,
    borderRadius: 8,
  },
  costText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "600",
    color: colors.accent,
  },
  specsExcerpt: {
    fontSize: 14,
    color: colors.textSecondary,
    fontStyle: "italic",
    marginBottom: 16,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  cardActions: {
    flexDirection: "row",
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
  },
  btn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnPrimary: {
    backgroundColor: colors.primary,
    marginLeft: 6,
  },
  btnPrimaryText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  btnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  btnSecondaryText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  btnDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.8,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  suggestionsBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 24,
  },
  suggestionsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
  },
  suggestionItem: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 6,
    lineHeight: 20,
  },
  emptyBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  emptyBtnText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "600",
  },
});