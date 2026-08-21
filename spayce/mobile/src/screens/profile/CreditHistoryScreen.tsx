import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { walletService } from "../../services";
import type { WalletLedgerItem } from "../../types/wallet";
import { colors } from "../../theme/colors";

const HISTORY_LIMIT = 10;

export function CreditHistoryScreen() {
  const { user } = useAuth();
  const [history, setHistory] = useState<WalletLedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    if (!user) {
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const entries = await walletService.getWalletHistory(user.id, HISTORY_LIMIT);
      setHistory(entries);
    } catch (err: any) {
      setError(err?.message || "Failed to load credit history.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [user])
  );

  const formatDate = (createdAt: string) => {
    return new Date(createdAt).toLocaleString();
  };

  const formatDelta = (item: WalletLedgerItem) => {
    const parts: string[] = [];
    if (item.spaces_delta !== 0) {
      parts.push(`${item.spaces_delta > 0 ? "+" : ""}${item.spaces_delta} space${Math.abs(item.spaces_delta) === 1 ? "" : "s"}`);
    }
    if (item.requests_delta !== 0) {
      parts.push(`${item.requests_delta > 0 ? "+" : ""}${item.requests_delta} request${Math.abs(item.requests_delta) === 1 ? "" : "s"}`);
    }
    return parts.join(" • ") || "No credits changed";
  };

  const formatAction = (item: WalletLedgerItem) => {
    switch (item.action) {
      case "purchase":
        return "Credit purchase";
      case "consumption":
        return "Credits used";
      case "admin_grant":
        return "Admin grant";
      case "admin_revoke":
        return "Admin revoke";
      default:
        return item.action;
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Credit History</Text>
        <Text style={styles.subtitle}>Last {HISTORY_LIMIT} credit ledger events.</Text>
      </View>

      {loading ? (
        <Text style={styles.statusText}>Loading recent credit activity...</Text>
      ) : error ? (
        <Text style={[styles.statusText, styles.errorText]}>{error}</Text>
      ) : history.length === 0 ? (
        <Text style={styles.statusText}>No credit history available yet.</Text>
      ) : (
        history.map((entry) => (
          <View key={entry.id} style={styles.item}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemTitle}>{formatAction(entry)}</Text>
              <Text style={styles.itemDate}>{formatDate(entry.created_at)}</Text>
            </View>
            <Text style={styles.itemDelta}>{formatDelta(entry)}</Text>
            <Text style={styles.itemReason}>{entry.reason ? entry.reason.replace(/_/g, " ") : "No reason provided"}</Text>
            {entry.transaction_id ? (
              <Text style={styles.itemMeta}>Transaction: {entry.transaction_id}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 24,
    paddingBottom: 60,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  statusText: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 16,
  },
  errorText: {
    color: colors.danger,
  },
  item: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  itemDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  itemDelta: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "600",
    marginBottom: 6,
  },
  itemReason: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  itemMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
