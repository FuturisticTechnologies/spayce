import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../theme/colors";
import { supabaseSpaceService } from "../../services/supabase/supabaseSpaceService";
import { supabaseRequestService } from "../../services/supabase/supabaseRequestService";
import { supabaseChatService } from "../../services/supabase/supabaseChatService";
import { SpaceItem } from "../../services/contracts/spaceService";
import { RequestItem } from "../../services/contracts/requestService";
import { useAuth } from "../../contexts/AuthContext";
import { AvatarWithInitials } from "../../components/dashboard/AvatarWithInitials";

export function SpaceDetailsScreen({ route, navigation }: any) {
  const { spaceId } = route.params;
  const { user } = useAuth();
  
  const [space, setSpace] = useState<SpaceItem | null>(null);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [hasSentRequest, setHasSentRequest] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSpaceDetails();
  }, [spaceId]);

  const fetchSpaceDetails = async () => {
    try {
      setLoading(true);
      const data = await supabaseSpaceService.getSpaceById(spaceId);
      setSpace(data);
      
      // If user is owner, also fetch received requests
      if (user?.id === data.createdBy) {
        const reqs = await supabaseRequestService.getRequestsForSpace(spaceId);
        setRequests(reqs);
      } else if (user) {
        const hasReq = await supabaseRequestService.hasActiveRequest(spaceId, user.id);
        setHasSentRequest(hasReq);
      }
    } catch (error: any) {
      Alert.alert("Error", "Could not load space details.");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRequest = async (requestId: string, status: "accepted" | "rejected") => {
    try {
      await supabaseRequestService.updateRequestStatus(requestId, status);
      // Refresh requests
      const reqs = await supabaseRequestService.getRequestsForSpace(spaceId);
      setRequests(reqs);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  const isOwner = user?.id === space?.createdBy;

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!space) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.errorText}>Space not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* Route Header */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Route Info</Text>
          <View style={styles.routeContainer}>
            <View style={styles.routePoint}>
              <Text style={styles.countryText}>{space.fromCountry}</Text>
              <Text style={styles.cityText}>{space.fromCity}</Text>
            </View>
            <Ionicons name="airplane" size={24} color={colors.primary} style={styles.planeIcon} />
            <View style={styles.routePoint}>
              <Text style={styles.countryText}>{space.toCountry}</Text>
              <Text style={styles.cityText}>{space.toCity}</Text>
            </View>
          </View>
        </View>

        {/* Details Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Travel Details</Text>
          
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Departure</Text>
              <Text style={styles.detailValue}>{space.travelDate}</Text>
            </View>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Arrival</Text>
              <Text style={styles.detailValue}>{space.landingDate}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="briefcase-outline" size={20} color={colors.textSecondary} />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Available Space</Text>
              <Text style={styles.detailValue}>{space.availableKg} KG</Text>
            </View>
          </View>
        </View>

        {/* Cost Card (if available) */}
        {space.costPerKg && space.currency && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Shipping Cost</Text>
            <View style={styles.detailRow}>
              <Ionicons name="pricetag-outline" size={20} color={colors.accent} />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Price per KG</Text>
                <Text style={styles.costValue}>
                  {space.currency} {space.costPerKg.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Specifications */}
        {(space.specifications || space.description) && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Specifications & Constraints</Text>
            <Text style={styles.specsText}>{space.specifications || space.description}</Text>
          </View>
        )}

        {/* Received Requests (Owner Only) */}
        {isOwner && (
          <View style={styles.requestsSection}>
            <Text style={styles.sectionTitle}>Received Requests ({requests.length})</Text>
            {requests.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.specsText}>No requests received yet.</Text>
              </View>
            ) : (
              requests.map(req => (
                <View key={req.id} style={styles.card}>
                  <View style={styles.reqHeader}>
                    <AvatarWithInitials uri={req.senderAvatar} name={req.senderName} email={null} size={32} />
                    <View style={styles.reqHeaderInfo}>
                      <Text style={styles.reqSenderName}>{req.senderName}</Text>
                      <Text style={styles.reqDate}>{new Date(req.createdAt).toLocaleDateString()}</Text>
                    </View>
                    <View style={[styles.reqBadge, req.status === 'open' ? styles.reqBadgeOpen : styles.reqBadgeOther]}>
                      <Text style={[styles.reqBadgeText, req.status === 'open' ? styles.reqBadgeTextOpen : styles.reqBadgeTextOther]}>{req.status}</Text>
                    </View>
                  </View>

                  <Text style={styles.reqItems}><Text style={styles.bold}>Items:</Text> {req.itemDetails}</Text>
                  
                  <View style={styles.reqDetailsRow}>
                    <Text style={styles.reqDetail}>Weight: {req.requestedKg} KG</Text>
                    <Text style={styles.reqDetail}>Offer: ${req.approxCost}</Text>
                  </View>

                  {req.comments ? (
                    <Text style={styles.reqComments}>&quot;{req.comments}&quot;</Text>
                  ) : null}

                  {req.status === 'open' && (
                    <View style={styles.reqActions}>
                      <Pressable 
                        style={[styles.btn, styles.btnReject]} 
                        onPress={() => handleUpdateRequest(req.id, "rejected")}
                      >
                        <Text style={styles.btnRejectText}>Reject</Text>
                      </Pressable>
                      <Pressable 
                        style={[styles.btn, styles.btnAccept]} 
                        onPress={() => handleUpdateRequest(req.id, "accepted")}
                      >
                        <Text style={styles.btnAcceptText}>Accept</Text>
                      </Pressable>
                    </View>
                  )}
                  {req.status === 'accepted' && (
                    <View style={styles.reqActions}>
                      <Pressable
                        style={[styles.btn, styles.btnChat]}
                        onPress={async () => {
                          try {
                            // Check if conversation exists
                            let conversation = await supabaseChatService.getConversationForRequest(req.id);
                            if (!conversation) {
                              // Create conversation if it doesn't exist
                              conversation = await supabaseChatService.createConversationForRequest(req.id);
                            }
                            navigation.navigate("Messages", {
                              screen: "ChatConversation",
                              params: { conversationId: conversation.id }
                            });
                          } catch (error: any) {
                            Alert.alert("Error", "Could not open chat");
                          }
                        }}
                      >
                        <Ionicons name="chatbubble-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.btnChatText}>Chat with Sender</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View style={styles.bottomBar}>
        <Pressable style={[styles.btn, styles.btnSecondary]} onPress={() => navigation.goBack()}>
          <Text style={styles.btnSecondaryText}>Back</Text>
        </Pressable>
        
        {!isOwner && (
          <Pressable 
            style={[styles.btn, styles.btnPrimary, hasSentRequest && styles.btnDisabled]} 
            onPress={() => !hasSentRequest && navigation.navigate("SendEnquiry", { spaceId: space.id })}
            disabled={hasSentRequest}
          >
            <Text style={styles.btnPrimaryText}>{hasSentRequest ? "Sent" : "Send Enquiry"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100, // space for bottom bar
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  routeContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  routePoint: {
    flex: 1,
  },
  planeIcon: {
    marginHorizontal: 16,
  },
  countryText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  cityText: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  detailTextContainer: {
    marginLeft: 16,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  costValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.accent,
  },
  specsText: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  errorText: {
    fontSize: 18,
    color: colors.textSecondary,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: 32, // for safe area
  },
  btn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  btnSecondaryText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  btnPrimary: {
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  btnPrimaryText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  btnDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.8,
  },
  requestsSection: {
    marginTop: 16,
  },
  reqHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  reqHeaderInfo: {
    marginLeft: 12,
    flex: 1,
  },
  reqSenderName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  reqDate: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  reqBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  reqBadgeOpen: { backgroundColor: colors.accentMuted },
  reqBadgeOther: { backgroundColor: colors.border },
  reqBadgeText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  reqBadgeTextOpen: { color: colors.accent },
  reqBadgeTextOther: { color: colors.textSecondary },
  reqItems: {
    fontSize: 15,
    color: colors.text,
    marginBottom: 8,
  },
  bold: { fontWeight: "700" },
  reqDetailsRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  reqDetail: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginRight: 16,
  },
  reqComments: {
    fontSize: 14,
    fontStyle: "italic",
    color: colors.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  reqActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  btnReject: {
    backgroundColor: "#fee2e2",
    marginRight: 8,
  },
  btnRejectText: {
    color: colors.danger,
    fontWeight: "700",
  },
  btnAccept: {
    backgroundColor: "#dcfce7",
  },
  btnAcceptText: {
    color: colors.success,
    fontWeight: "700",
  },
  btnChat: {
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  btnChatText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
});