import React, { useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, MapPin, Calendar, Heart, Clock } from "lucide-react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as Location from "expo-location";
import useEventStore from "@/store/eventStore";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const {
    categories,
    selectedCategory,
    searchQuery,
    userLocation,
    setSelectedCategory,
    setSearchQuery,
    setUserLocation,
    getFilteredEvents,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
  } = useEventStore();

  // Demander la permission de géolocalisation
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const location = await Location.getCurrentPositionAsync({});
          setUserLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
        }
      } catch (error) {
        console.log("Erreur géolocalisation:", error);
      }
    })();
  }, []);

  // Récupérer les événements
  const {
    data: events = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["events", userLocation],
    queryFn: async () => {
      let url = "/api/events?limit=50";
      if (userLocation) {
        url += `&lat=${userLocation.latitude}&lng=${userLocation.longitude}&radius=50`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des événements");
      }
      const data = await response.json();

      // Mettre à jour le store avec les événements
      useEventStore.getState().setEvents(data);

      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Mutation pour gérer les favoris
  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ eventId, isFav }) => {
      const userId = "user_demo"; // En attendant l'authentification

      if (isFav) {
        // Retirer des favoris
        const response = await fetch(
          `/api/favorites?userId=${userId}&eventId=${eventId}`,
          {
            method: "DELETE",
          },
        );
        if (!response.ok) throw new Error("Erreur lors de la suppression");
      } else {
        // Ajouter aux favoris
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
      // Mise à jour optimiste
      if (isFav) {
        removeFromFavorites(eventId);
      } else {
        addToFavorites(eventId);
      }
    },
    onError: (error, { eventId, isFav }) => {
      // Annuler la mise à jour optimiste en cas d'erreur
      if (isFav) {
        addToFavorites(eventId);
      } else {
        removeFromFavorites(eventId);
      }
      Alert.alert("Erreur", "Impossible de modifier les favoris");
    },
  });

  const handleToggleFavorite = useCallback(
    (eventId) => {
      const isFav = isFavorite(eventId);
      toggleFavoriteMutation.mutate({ eventId, isFav });
    },
    [isFavorite, toggleFavoriteMutation],
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["events"] });
    setRefreshing(false);
  }, [queryClient]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDistance = (distance) => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    }
    return `${distance.toFixed(1)}km`;
  };

  const filteredEvents = getFilteredEvents();

  const renderCategoryItem = ({ item }) => (
    <TouchableOpacity
      style={{
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 12,
        backgroundColor: selectedCategory === item.id ? "#3B82F6" : "#F3F4F6",
        borderRadius: 20,
        flexDirection: "row",
        alignItems: "center",
      }}
      onPress={() => setSelectedCategory(item.id)}
    >
      <Text style={{ fontSize: 16, marginRight: 4 }}>{item.icon}</Text>
      <Text
        style={{
          color: selectedCategory === item.id ? "#fff" : "#374151",
          fontWeight: "500",
        }}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderEventItem = ({ item }) => (
    <TouchableOpacity
      style={{
        backgroundColor: "#fff",
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
      onPress={() => router.push(`/(tabs)/event/${item.id}`)}
    >
      <Image
        source={{ uri: item.image_url }}
        style={{
          width: "100%",
          height: 200,
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
        }}
        contentFit="cover"
        transition={200}
      />

      <View style={{ padding: 16 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: "#111827",
                marginBottom: 4,
              }}
            >
              {item.title}
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Calendar size={16} color="#6B7280" />
              <Text style={{ marginLeft: 6, color: "#6B7280", fontSize: 14 }}>
                {formatDate(item.date_time)}
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <MapPin size={16} color="#6B7280" />
              <Text
                style={{
                  marginLeft: 6,
                  color: "#6B7280",
                  fontSize: 14,
                  flex: 1,
                }}
              >
                {item.location}
                {item.distance && ` • ${formatDistance(item.distance)}`}
              </Text>
            </View>

            {!item.is_free && (
              <Text
                style={{ color: "#059669", fontWeight: "600", fontSize: 16 }}
              >
                {item.price}€
              </Text>
            )}
            {item.is_free && (
              <Text
                style={{ color: "#059669", fontWeight: "600", fontSize: 16 }}
              >
                Gratuit
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={{
              padding: 8,
              borderRadius: 20,
              backgroundColor: isFavorite(item.id) ? "#FEE2E2" : "#F3F4F6",
            }}
            onPress={() => handleToggleFavorite(item.id)}
          >
            <Heart
              size={20}
              color={isFavorite(item.id) ? "#EF4444" : "#6B7280"}
              fill={isFavorite(item.id) ? "#EF4444" : "transparent"}
            />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          backgroundColor: "#fff",
          paddingTop: insets.top + 16,
          paddingBottom: 16,
          paddingHorizontal: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <Text
          style={{
            fontSize: 28,
            fontWeight: "700",
            color: "#111827",
            marginBottom: 16,
          }}
        >
          Événements
        </Text>

        {/* Barre de recherche */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#F3F4F6",
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Search size={20} color="#6B7280" />
          <TextInput
            style={{
              flex: 1,
              marginLeft: 8,
              fontSize: 16,
              color: "#111827",
            }}
            placeholder="Rechercher un événement..."
            placeholderTextColor="#6B7280"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Catégories */}
      <View style={{ paddingVertical: 16 }}>
        <FlatList
          data={categories}
          renderItem={renderCategoryItem}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      </View>

      {/* Liste des événements */}
      <FlatList
        data={filteredEvents}
        renderItem={renderEventItem}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <Clock size={48} color="#9CA3AF" />
            <Text
              style={{
                marginTop: 16,
                fontSize: 18,
                color: "#6B7280",
                textAlign: "center",
              }}
            >
              {isLoading ? "Chargement..." : "Aucun événement trouvé"}
            </Text>
            {error && (
              <Text
                style={{
                  marginTop: 8,
                  fontSize: 14,
                  color: "#EF4444",
                  textAlign: "center",
                }}
              >
                Erreur lors du chargement
              </Text>
            )}
          </View>
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}
