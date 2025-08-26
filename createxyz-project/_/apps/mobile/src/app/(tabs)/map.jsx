import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MapPin, Calendar, Euro } from 'lucide-react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import useEventStore from '@/store/eventStore';

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const [region, setRegion] = useState({
    latitude: 48.8566, // Paris par défaut
    longitude: 2.3522,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  
  const { userLocation, setUserLocation } = useEventStore();

  // Demander la permission de géolocalisation
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({});
          const userCoords = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
          setUserLocation(userCoords);
          setRegion({
            ...userCoords,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          });
        }
      } catch (error) {
        console.log('Erreur géolocalisation:', error);
        Alert.alert(
          'Géolocalisation',
          'Impossible d\'obtenir votre position. La carte affichera Paris par défaut.'
        );
      }
    })();
  }, []);

  // Récupérer les événements avec coordonnées
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events-map', userLocation],
    queryFn: async () => {
      let url = '/api/events?limit=100';
      if (userLocation) {
        url += `&lat=${userLocation.latitude}&lng=${userLocation.longitude}&radius=100`;
      }
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des événements');
      }
      const data = await response.json();
      
      // Filtrer seulement les événements avec coordonnées
      return data.filter(event => event.latitude && event.longitude);
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Musique': '#8B5CF6',
      'Sport': '#10B981',
      'Art': '#F59E0B',
      'Théâtre': '#EF4444',
      'Gastronomie': '#F97316',
      'Culture': '#3B82F6',
    };
    return colors[category] || '#6B7280';
  };

  const handleMarkerPress = useCallback((event) => {
    router.push(`/(tabs)/event/${event.id}`);
  }, []);

  const centerOnUser = useCallback(() => {
    if (userLocation) {
      setRegion({
        ...userLocation,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    } else {
      Alert.alert('Position', 'Position utilisateur non disponible');
    }
  }, [userLocation]);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={{ 
        backgroundColor: '#fff', 
        paddingTop: insets.top + 16,
        paddingBottom: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        zIndex: 1,
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827' }}>
            Carte
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#3B82F6',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              flexDirection: 'row',
              alignItems: 'center',
            }}
            onPress={centerOnUser}
          >
            <MapPin size={16} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '500', marginLeft: 4 }}>
              Ma position
            </Text>
          </TouchableOpacity>
        </View>
        
        <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 4 }}>
          {events.length} événement{events.length > 1 ? 's' : ''} trouvé{events.length > 1 ? 's' : ''}
        </Text>
      </View>

      {/* Carte */}
      <MapView
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        region={region}
        onRegionChangeComplete={setRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        loadingEnabled={isLoading}
      >
        {events.map((event) => (
          <Marker
            key={event.id}
            coordinate={{
              latitude: parseFloat(event.latitude),
              longitude: parseFloat(event.longitude),
            }}
            onPress={() => handleMarkerPress(event)}
          >
            <View style={[
              styles.markerContainer,
              { backgroundColor: getCategoryColor(event.category) }
            ]}>
              <View style={styles.markerInner}>
                <Text style={styles.markerText}>
                  {event.category === 'Musique' ? '🎵' :
                   event.category === 'Sport' ? '⚽' :
                   event.category === 'Art' ? '🎨' :
                   event.category === 'Théâtre' ? '🎭' :
                   event.category === 'Gastronomie' ? '🍽️' :
                   '📚'}
                </Text>
              </View>
              <View style={[styles.markerArrow, { borderTopColor: getCategoryColor(event.category) }]} />
            </View>
            
            {/* Callout personnalisé */}
            <View style={styles.callout}>
              <Text style={styles.calloutTitle} numberOfLines={2}>
                {event.title}
              </Text>
              <View style={styles.calloutInfo}>
                <View style={styles.calloutRow}>
                  <Calendar size={12} color="#6B7280" />
                  <Text style={styles.calloutText}>
                    {formatDate(event.date_time)}
                  </Text>
                </View>
                <View style={styles.calloutRow}>
                  <Euro size={12} color="#6B7280" />
                  <Text style={styles.calloutText}>
                    {event.is_free ? 'Gratuit' : `${event.price}€`}
                  </Text>
                </View>
              </View>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Légende */}
      <View style={{
        position: 'absolute',
        bottom: insets.bottom + 20,
        left: 16,
        right: 16,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 }}>
          Légende
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {[
            { category: 'Musique', icon: '🎵', color: '#8B5CF6' },
            { category: 'Sport', icon: '⚽', color: '#10B981' },
            { category: 'Art', icon: '🎨', color: '#F59E0B' },
            { category: 'Théâtre', icon: '🎭', color: '#EF4444' },
            { category: 'Gastronomie', icon: '🍽️', color: '#F97316' },
            { category: 'Culture', icon: '📚', color: '#3B82F6' },
          ].map((item) => (
            <View key={item.category} style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginRight: 16,
              marginBottom: 8,
            }}>
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: item.color,
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 6,
              }}>
                <Text style={{ fontSize: 10 }}>{item.icon}</Text>
              </View>
              <Text style={{ fontSize: 12, color: '#374151' }}>
                {item.category}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markerContainer: {
    alignItems: 'center',
  },
  markerInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  markerText: {
    fontSize: 14,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  callout: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    minWidth: 200,
    maxWidth: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    marginTop: 10,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  calloutInfo: {
    gap: 4,
  },
  calloutRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calloutText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
});