import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart, MapPin, Calendar, Trash2, HeartOff } from 'lucide-react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import useEventStore from '@/store/eventStore';

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  
  const { removeFromFavorites } = useEventStore();

  // Récupérer les favoris
  const { data: favorites = [], isLoading, error } = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const userId = 'user_demo'; // En attendant l'authentification
      const response = await fetch(`/api/favorites?userId=${userId}`);
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des favoris');
      }
      return response.json();
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Mutation pour retirer des favoris
  const removeFavoriteMutation = useMutation({
    mutationFn: async (eventId) => {
      const userId = 'user_demo';
      const response = await fetch(`/api/favorites?userId=${userId}&eventId=${eventId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Erreur lors de la suppression');
      }
    },
    onMutate: (eventId) => {
      // Mise à jour optimiste
      removeFromFavorites(eventId);
      
      // Mettre à jour le cache React Query
      queryClient.setQueryData(['favorites'], (oldData) => 
        oldData ? oldData.filter(fav => fav.id !== eventId) : []
      );
    },
    onError: (error, eventId) => {
      // Recharger les données en cas d'erreur
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      Alert.alert('Erreur', 'Impossible de retirer l\'événement des favoris');
    },
    onSuccess: () => {
      // Invalider le cache pour s'assurer de la cohérence
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const handleRemoveFavorite = useCallback((event) => {
    Alert.alert(
      'Retirer des favoris',
      `Voulez-vous retirer "${event.title}" de vos favoris ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Retirer', 
          style: 'destructive',
          onPress: () => removeFavoriteMutation.mutate(event.id)
        },
      ]
    );
  }, [removeFavoriteMutation]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['favorites'] });
    setRefreshing(false);
  }, [queryClient]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderFavoriteItem = ({ item }) => (
    <TouchableOpacity
      style={{
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 12,
        shadowColor: '#000',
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
          width: '100%',
          height: 180,
          borderTopLeftRadius: 12,
          borderTopRightRadius: 12,
        }}
        contentFit="cover"
        transition={200}
      />
      
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 }}>
              {item.title}
            </Text>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Calendar size={16} color="#6B7280" />
              <Text style={{ marginLeft: 6, color: '#6B7280', fontSize: 14 }}>
                {formatDate(item.date_time)}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <MapPin size={16} color="#6B7280" />
              <Text style={{ marginLeft: 6, color: '#6B7280', fontSize: 14, flex: 1 }}>
                {item.location}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{
                backgroundColor: '#EFF6FF',
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 12,
              }}>
                <Text style={{ color: '#3B82F6', fontSize: 12, fontWeight: '500' }}>
                  {item.category}
                </Text>
              </View>
              
              <Text style={{ 
                color: item.is_free ? '#059669' : '#3B82F6', 
                fontWeight: '600', 
                fontSize: 16 
              }}>
                {item.is_free ? 'Gratuit' : `${item.price}€`}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={{
              padding: 8,
              borderRadius: 20,
              backgroundColor: '#FEE2E2',
            }}
            onPress={() => handleRemoveFavorite(item)}
          >
            <Trash2 size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={{ 
      flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center', 
      paddingHorizontal: 32,
      paddingVertical: 60,
    }}>
      <View style={{
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
      }}>
        <HeartOff size={40} color="#9CA3AF" />
      </View>
      
      <Text style={{ 
        fontSize: 24, 
        fontWeight: '600', 
        color: '#111827', 
        textAlign: 'center',
        marginBottom: 12,
      }}>
        Aucun favori
      </Text>
      
      <Text style={{ 
        fontSize: 16, 
        color: '#6B7280', 
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 32,
      }}>
        Découvrez des événements intéressants et ajoutez-les à vos favoris pour les retrouver facilement.
      </Text>
      
      <TouchableOpacity
        style={{
          backgroundColor: '#3B82F6',
          paddingHorizontal: 24,
          paddingVertical: 12,
          borderRadius: 24,
          flexDirection: 'row',
          alignItems: 'center',
        }}
        onPress={() => router.push('/(tabs)')}
      >
        <Heart size={20} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '600', marginLeft: 8 }}>
          Découvrir des événements
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={{ 
        backgroundColor: '#fff', 
        paddingTop: insets.top + 16,
        paddingBottom: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
      }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827', marginBottom: 4 }}>
          Mes Favoris
        </Text>
        <Text style={{ fontSize: 14, color: '#6B7280' }}>
          {favorites.length} événement{favorites.length > 1 ? 's' : ''} sauvegardé{favorites.length > 1 ? 's' : ''}
        </Text>
      </View>

      {/* Liste des favoris */}
      <FlatList
        data={favorites}
        renderItem={renderFavoriteItem}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={!isLoading ? <EmptyState /> : null}
        contentContainerStyle={{ 
          paddingTop: 16,
          paddingBottom: 20,
          flexGrow: 1,
        }}
      />

      {isLoading && favorites.length === 0 && (
        <View style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center' 
        }}>
          <Text style={{ fontSize: 16, color: '#6B7280' }}>
            Chargement de vos favoris...
          </Text>
        </View>
      )}

      {error && (
        <View style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center',
          paddingHorizontal: 32,
        }}>
          <Text style={{ 
            fontSize: 16, 
            color: '#EF4444', 
            textAlign: 'center',
            marginBottom: 16,
          }}>
            Erreur lors du chargement de vos favoris
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#3B82F6',
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 8,
            }}
            onPress={onRefresh}
          >
            <Text style={{ color: '#fff', fontWeight: '500' }}>
              Réessayer
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}