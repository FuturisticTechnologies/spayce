import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { useAuth } from "../../contexts/AuthContext";
import { supabaseSpaceService } from "../../services/supabase/supabaseSpaceService";
import { SpaceItem } from "../../services/contracts/spaceService";
import { useFocusEffect } from "@react-navigation/native";

type SpaceStatus = "active" | "draft" | "closed";

export function MySpacesScreen({ navigation }: any) {
  const { user } = useAuth();
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSpaces = async () => {
    if (!user) return;
    
    try {
      const data = await supabaseSpaceService.getMySpaces(user.id);
      setSpaces(data);
    } catch (err: any) {
      console.warn("Failed to load spaces:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSpaces();
    }, [user])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSpaces();
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Space",
      "This will hide the space from your account and preserve an audit record of the transaction.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!user) return;
            try {
              await supabaseSpaceService.deleteSpace(id, user.id);
              setSpaces((prev) => prev.filter((s) => s.id !== id));
            } catch (error) {
              Alert.alert("Error", "Could not delete space.");
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: SpaceStatus) => {
    switch (status) {
      case "active":
        return { bg: colors.accentMuted, text: colors.accent };
      case "closed":
        return { bg: "#fee2e2", text: colors.danger };
      case "draft":
        return { bg: colors.border, text: colors.textSecondary };
      default:
        return { bg: colors.border, text: colors.textSecondary };
    }
  };

  const renderItem = ({ item }: { item: SpaceItem }) => {
    const statusColor = getStatusColor(item.status);

    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => navigation.navigate("SpaceDetails", { spaceId: item.id })}
      >
        {/* Card Header: Status & Requests Badge */}
        <View style={styles.cardHeader}>
          <View style={[styles.badge, { backgroundColor: statusColor.bg }]}>
            <Text style={[styles.badgeText, { color: statusColor.text }]}>{item.status}</Text>
          </View>
          {item.requestsCount > 0 && (
            <View style={[styles.badge, styles.requestsBadge]}>
              <Text style={styles.requestsBadgeText}>{item.requestsCount} Requests</Text>
            </View>
          )}
        </View>

        {/* Card Body: Route */}
        <View style={styles.routeContainer}>
          <Text style={styles.cityText}>{item.title}</Text>
        </View>

        {/* Card Body: Details */}
        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Ionicons name="briefcase-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText} numberOfLines={2}>{item.description}</Text>
          </View>
        </View>

        {item.costPerKg && item.currency && (
          <View style={styles.costRow}>
            <Ionicons name="pricetag-outline" size={14} color={colors.accent} />
            <Text style={styles.costText}>
              {item.currency} {item.costPerKg.toFixed(2)} per KG
            </Text>
          </View>
        )}

        {/* Card Footer: Actions */}
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.actionBtn}
            onPress={() => navigation.navigate("SpaceDetails", { spaceId: item.id })}
          >
            <Ionicons name="eye-outline" size={18} color={colors.primary} />
            <Text style={styles.actionText}>View</Text>
          </Pressable>

          <Pressable style={styles.actionBtn} onPress={() => Alert.alert("Edit Space", "Edit is coming soon...")}>
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Text style={styles.actionText}>Edit</Text>
          </Pressable>

          <Pressable style={[styles.actionBtn, styles.actionBtnDanger]} onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text style={styles.actionTextDanger}>Delete</Text>
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={spaces}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>My Spaces</Text>
            <Text style={styles.hint}>Manage all the spaces you have listed for travel.</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="airplane-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No spaces found</Text>
            <Text style={styles.emptyHint}>You haven&apos;t published any spaces yet.</Text>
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
  cardPressed: {
    backgroundColor: colors.bg,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  requestsBadge: {
    backgroundColor: colors.primaryMuted,
  },
  requestsBadgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  routeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  cityText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  routeIcon: {
    marginHorizontal: 12,
  },
  detailsRow: {
    flexDirection: "row",
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 24,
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
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: colors.accentMuted,
    borderRadius: 6,
  },
  costText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: "600",
    color: colors.accent,
  },
  actionsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 16,
    justifyContent: "space-between",
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  actionBtnDanger: {
    marginLeft: "auto",
  },
  actionText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  actionTextDanger: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "600",
    color: colors.danger,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
