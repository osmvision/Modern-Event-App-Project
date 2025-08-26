import React, { useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Heart,
  MapPin,
  Calendar,
  Clock,
  User,
  Users,
  ExternalLink,
  Share2,
} from "lucide-react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import useEventStore from "@/store/eventStore";

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  const { isFavorite, addToFavorites, removeFromFavorites } = useEventStore();

  // Récupérer les détails de l'événement
  const {
    data: event,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const response = await fetch(`/api/events/${id}`);
      if (!response.ok) {
        throw new Error("Événement introuvable");
      }
      return response.json();
    },
    enabled: !!id,
  });

  // Mutation pour gérer les favoris
  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ eventId, isFav }) => {
      const userId = "user_demo"; // En attendant l'authentification

      if (isFav) {
        const response = await fetch(
          `/api/favorites?userId=${userId}&eventId=${eventId}`,
          {
            method: "DELETE",
          },
        );
        if (!response.ok) throw new Error("Erreur lors de la suppression");
      } else {
        const response = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, eventId }),
        });
        if (!response.ok && response.status !== 409) {
          throw new Error("Erreur lors de l'ajout");
        }
      }
    },
    onMutate: ({ eventId, isFav }) => {
      if (isFav) {
        removeFromFavorites(eventId);
      } else {
        addToFavorites(eventId);
      }
    },
    onError: (error, { eventId, isFav }) => {
      if (isFav) {
        addToFavorites(eventId);
      } else {
        removeFromFavorites(eventId);
      }
      Alert.alert("Erreur", "Impossible de modifier les favoris");
    },
  });

  const handleToggleFavorite = useCallback(() => {
    if (!event) return;
    const isFav = isFavorite(event.id);
    toggleFavoriteMutation.mutate({ eventId: event.id, isFav });
  }, [event, isFavorite, toggleFavoriteMutation]);

  const handleShare = useCallback(async () => {
    if (!event) return;

    try {
      const message = `Découvre cet événement : ${event.title}\n${event.location}\n${formatDate(event.date_time)}`;
      Alert.alert("Partager", message, [{ text: "OK", style: "default" }]);
    } catch (error) {
      console.log("Erreur partage:", error);
    }
  }, [event]);

  const handleOpenMap = useCallback(() => {
    if (!event || !event.latitude || !event.longitude) return;

    const url = `https://maps.google.com/?q=${event.latitude},${event.longitude}`;
    Linking.openURL(url);
  }, [event]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDuration = () => {
    if (!event.end_date_time) return null;

    const start = new Date(event.date_time);
    const end = new Date(event.end_date_time);
    const diffMs = end - start;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours > 0) {
      return `${diffHours}h${diffMinutes > 0 ? ` ${diffMinutes}min` : ""}`;
    }
    return `${diffMinutes}min`;
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
        }}
      >
        <Text style={{ fontSize: 16, color: "#6B7280" }}>Chargement...</Text>
      </View>
    );
  }

  if (error || !event) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
        }}
      >
        <Text style={{ fontSize: 16, color: "#EF4444", textAlign: "center" }}>
          Erreur lors du chargement de l'événement
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 16,
            paddingHorizontal: 20,
            paddingVertical: 10,
            backgroundColor: "#3B82F6",
            borderRadius: 8,
          }}
          onPress={() => router.back()}
        >
          <Text style={{ color: "#fff", fontWeight: "500" }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <StatusBar style="light" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image et header */}
        <View style={{ position: "relative" }}>
          <Image
            source={{ uri: event.image_url }}
            style={{ width: "100%", height: 300 }}
            contentFit="cover"
            transition={200}
          />

          {/* Overlay avec boutons */}
          <View
            style={{
              position: "absolute",
              top: insets.top + 16,
              left: 0,
              right: 0,
              flexDirection: "row",
              justifyContent: "space-between",
              paddingHorizontal: 16,
            }}
          >
            <TouchableOpacity
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: "rgba(0,0,0,0.5)",
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>

            <View style={{ flexDirection: "row" }}>
              <TouchableOpacity
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "rgba(0,0,0,0.5)",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 12,
                }}
                onPress={handleShare}
              >
                <Share2 size={20} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: isFavorite(event.id)
                    ? "rgba(239,68,68,0.9)"
                    : "rgba(0,0,0,0.5)",
                  justifyContent: "center",
                  alignItems: "center",
                }}
                onPress={handleToggleFavorite}
              >
                <Heart
                  size={20}
                  color="#fff"
                  fill={isFavorite(event.id) ? "#fff" : "transparent"}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Badge catégorie */}
          <View
            style={{
              position: "absolute",
              bottom: 16,
              left: 16,
              backgroundColor: "#3B82F6",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "500", fontSize: 14 }}>
              {event.category}
            </Text>
          </View>
        </View>

        {/* Contenu */}
        <View
          style={{
            backgroundColor: "#fff",
            margin: 16,
            borderRadius: 12,
            padding: 20,
          }}
        >
          <Text
            style={{
              fontSize: 24,
              fontWeight: "700",
              color: "#111827",
              marginBottom: 16,
            }}
          >
            {event.title}
          </Text>

          {/* Date et heure */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "#EFF6FF",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 16,
              }}
            >
              <Calendar size={24} color="#3B82F6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 16, fontWeight: "600", color: "#111827" }}
              >
                {formatDate(event.date_time)}
              </Text>
              <Text style={{ fontSize: 14, color: "#6B7280", marginTop: 2 }}>
                {formatTime(event.date_time)}
                {event.end_date_time && ` - ${formatTime(event.end_date_time)}`}
                {getDuration() && ` (${getDuration()})`}
              </Text>
            </View>
          </View>

          {/* Lieu */}
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 16,
            }}
            onPress={handleOpenMap}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "#F0FDF4",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 16,
              }}
            >
              <MapPin size={24} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 16, fontWeight: "600", color: "#111827" }}
              >
                {event.location}
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 2,
                }}
              >
                <Text style={{ fontSize: 14, color: "#6B7280" }}>
                  Voir sur la carte
                </Text>
                <ExternalLink
                  size={14}
                  color="#6B7280"
                  style={{ marginLeft: 4 }}
                />
              </View>
            </View>
          </TouchableOpacity>

          {/* Organisateur */}
          {event.organizer && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: "#FEF3C7",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 16,
                }}
              >
                <User size={24} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, color: "#6B7280" }}>
                  Organisé par
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#111827",
                    marginTop: 2,
                  }}
                >
                  {event.organizer}
                </Text>
              </View>
            </View>
          )}

          {/* Participants */}
          {event.max_attendees && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: "#F3E8FF",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 16,
                }}
              >
                <Users size={24} color="#7C3AED" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 16, fontWeight: "600", color: "#111827" }}
                >
                  {event.current_attendees || 0} / {event.max_attendees}{" "}
                  participants
                </Text>
                <Text style={{ fontSize: 14, color: "#6B7280", marginTop: 2 }}>
                  Places disponibles
                </Text>
              </View>
            </View>
          )}

          {/* Prix */}
          <View
            style={{
              backgroundColor: event.is_free ? "#F0FDF4" : "#EFF6FF",
              padding: 16,
              borderRadius: 12,
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                fontWeight: "700",
                color: event.is_free ? "#059669" : "#3B82F6",
                textAlign: "center",
              }}
            >
              {event.is_free ? "Gratuit" : `${event.price}€`}
            </Text>
          </View>

          {/* Description */}
          {event.description && (
            <View>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: "#111827",
                  marginBottom: 12,
                }}
              >
                Description
              </Text>
              <Text style={{ fontSize: 16, color: "#374151", lineHeight: 24 }}>
                {event.description}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
