import { Pressable, StyleSheet, Text, View, ScrollView, Alert } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { AvatarWithInitials } from "../../components/dashboard/AvatarWithInitials";
import { useWalletState } from "../../hooks/useWalletState";
import { usePurchase } from "../../hooks/usePurchase";
import { walletService } from "../../services";
import { colors } from "../../theme/colors";
import type { ProfileStackParamList } from "../../navigation/types";

export function ProfileScreen() {
  const { profile, user, signOut, mockAuthActive } = useAuth();

  const { walletState, walletLoading, refreshWallet } = useWalletState();
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList, "ProfileMain">>();

  const {
    products,
    purchaseHistory,
    loading: purchaseLoading,
    error: purchaseError,
    loadProducts,
    purchaseProduct,
    loadPurchaseHistory,
  } = usePurchase();

  // Define available products
  const availableProducts = [
    { id: 'space_1', name: '1 Space Pack', description: 'Add 1 space credit' },
    { id: 'space_5', name: '5 Space Pack', description: 'Add 5 space credits' },
    { id: 'request_5', name: '5 Requests Pack', description: 'Add 5 request credits' },
    { id: 'request_10', name: '10 Requests Pack', description: 'Add 10 request credits' },
  ];

  useFocusEffect(
    useCallback(() => {
      refreshWallet();
      loadProducts(availableProducts.map(p => p.id));
      loadPurchaseHistory();
    }, [refreshWallet, loadProducts, loadPurchaseHistory])
  );

  const handlePurchase = async (productId: string) => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to make a purchase.');
      return;
    }

    try {
      const result = await purchaseProduct(productId);

      // Determine credits to grant based on product
      let spacesToGrant = 0;
      let requestsToGrant = 0;

      switch (productId) {
        case 'space_1':
          spacesToGrant = 1;
          break;
        case 'space_5':
          spacesToGrant = 5;
          break;
        case 'request_5':
          requestsToGrant = 5;
          break;
        case 'request_10':
          requestsToGrant = 10;
          break;
        default:
          throw new Error('Unknown product ID');
      }

      // Grant credits to user wallet
      if (spacesToGrant > 0) {
        await walletService.grantSpaceCredits(user.id, spacesToGrant);
      }
      if (requestsToGrant > 0) {
        await walletService.grantRequestCredits(user.id, requestsToGrant);
      }

      // Refresh wallet state to show updated counts
      await refreshWallet();

      Alert.alert(
        'Purchase Successful',
        `Purchase completed! ${spacesToGrant > 0 ? `${spacesToGrant} space credits` : ''}${spacesToGrant > 0 && requestsToGrant > 0 ? ' and ' : ''}${requestsToGrant > 0 ? `${requestsToGrant} request credits` : ''} added to your account.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Purchase Failed', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const formatPurchaseDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <AvatarWithInitials
          uri={profile?.avatar_url}
          name={profile?.display_name}
          email={user?.email}
          size={72}
        />
        <Text style={styles.name}>{profile?.display_name?.trim() || user?.email || "Member"}</Text>
        {profile?.role ? <Text style={styles.meta}>Role · {profile.role}</Text> : null}
        {mockAuthActive ? <Text style={styles.badge}>Local test account</Text> : null}
        <View style={styles.walletRow}>
          <Text style={styles.walletLabel}>Spaces</Text>
          <Text style={styles.walletValue}>
            {walletLoading
              ? "Loading..."
              : walletState
              ? `${walletState.spaces_credit + walletState.spaces_free_remaining} available (${walletState.spaces_credit} paid${walletState.spaces_free_remaining ? ` + ${walletState.spaces_free_remaining} free` : ""})`
              : "0 available"}
          </Text>
        </View>
        <View style={styles.walletRow}>
          <Text style={styles.walletLabel}>Requests</Text>
          <Text style={styles.walletValue}>
            {walletLoading
              ? "Loading..."
              : walletState
              ? `${walletState.requests_credit + walletState.requests_free_remaining} available (${walletState.requests_credit} paid${walletState.requests_free_remaining ? ` + ${walletState.requests_free_remaining} free` : ""})`
              : "0 available"}
          </Text>
        </View>

        <Pressable style={styles.historyButton} onPress={() => navigation.navigate("ProfileHistory")}> 
          <Text style={styles.historyButtonText}>View credit history</Text>
        </Pressable>
      </View>

      {/* Purchase Section */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Purchase Credits</Text>
        {purchaseError && (
          <Text style={styles.errorText}>{purchaseError}</Text>
        )}
        {products.map((product) => (
          <View key={product.productId} style={styles.productRow}>
            <View style={styles.productInfo}>
              <Text style={styles.productTitle}>{product.title}</Text>
              <Text style={styles.productDescription}>{product.description}</Text>
              <Text style={styles.productPrice}>{product.price}</Text>
            </View>
            <Pressable
              style={[styles.purchaseButton, purchaseLoading && styles.purchaseButtonDisabled]}
              onPress={() => handlePurchase(product.productId)}
              disabled={purchaseLoading}
            >
              <Text style={styles.purchaseButtonText}>
                {purchaseLoading ? 'Processing...' : 'Buy'}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>

      {/* Purchase History */}
      {purchaseHistory.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Purchase History</Text>
          {purchaseHistory.map((purchase, index) => (
            <View key={`${purchase.purchaseToken}-${index}`} style={styles.historyRow}>
              <View style={styles.historyInfo}>
                <Text style={styles.historyTitle}>
                  {availableProducts.find(p => p.id === purchase.productId)?.name || purchase.productId}
                </Text>
                <Text style={styles.historyDate}>
                  {formatPurchaseDate(purchase.purchaseTime)}
                </Text>
                <Text style={styles.historyToken}>
                  Token: {purchase.purchaseToken.substring(0, 20)}...
                </Text>
              </View>
              <View style={styles.historyStatus}>
                <Text style={[
                  styles.historyStatusText,
                  purchase.purchaseState === 0 ? styles.statusCompleted : styles.statusPending
                ]}>
                  {purchase.purchaseState === 0 ? 'Completed' : 'Pending'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <Pressable style={styles.signOut} onPress={() => void signOut()} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { fontSize: 20, fontWeight: "700", color: colors.text, marginTop: 16 },
  meta: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
  badge: {
    marginTop: 12,
    fontSize: 12,
    color: "#92400e",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  walletRow: {
    width: "100%",
    marginTop: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 16,
  },
  walletLabel: {
    width: "100%",
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 4,
    textAlign: "left",
  },
  walletValue: {
    width: "100%",
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    textAlign: "left",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
    marginBottom: 16,
  },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  productInfo: {
    flex: 1,
  },
  productTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  purchaseButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  purchaseButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
  purchaseButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "600",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  historyToken: {
    fontSize: 12,
    color: colors.textMuted,
  },
  historyStatus: {
    alignItems: "flex-end",
  },
  historyStatusText: {
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusCompleted: {
    backgroundColor: "#dcfce7",
    color: "#166534",
  },
  statusPending: {
    backgroundColor: "#fef3c7",
    color: "#92400e",
  },
  historyButton: {
    marginTop: 18,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  historyButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  signOut: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  signOutText: { fontSize: 16, fontWeight: "600", color: colors.danger },
});
