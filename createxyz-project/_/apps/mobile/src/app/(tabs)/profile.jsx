import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  User, 
  Heart, 
  MapPin, 
  Bell, 
  Settings, 
  Info, 
  LogOut,
  Calendar,
  Star,
  ChevronRight
} from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import useEventStore from '@/store/eventStore';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { userLocation } = useEventStore();

  // Récupérer les statistiques de l'utilisateur
  const { data: stats } = useQuery({
    queryKey: ['user-stats'],
    queryFn: async () => {
      const userId = 'user_demo';
      const [favoritesRes, eventsRes] = await Promise.all([
        fetch(`/api/favorites?userId=${userId}`),
        fetch('/api/events?limit=1000')
      ]);
      
      const favorites = favoritesRes.ok ? await favoritesRes.json() : [];
      const events = eventsRes.ok ? await eventsRes.json() : [];
      
      return {
        favoritesCount: favorites.length,
        totalEvents: events.length,
        categoriesLiked: [...new Set(favorites.map(f => f.category))].length,
      };
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      'Les notifications push ne sont pas encore configurées dans cette version de démonstration.',
      [{ text: 'OK' }]
    );
  };

  const handleSettings = () => {
    Alert.alert(
      'Paramètres',
      'Page de paramètres à venir dans une future version.',
      [{ text: 'OK' }]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'À propos',
      'EventsApp v1.0\n\nApplication mobile pour découvrir des événements culturels et sportifs à proximité.\n\nDéveloppé avec React Native et Expo.',
      [{ text: 'OK' }]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'L\'authentification n\'est pas encore implémentée dans cette version de démonstration.',
      [{ text: 'OK' }]
    );
  };

  const StatCard = ({ icon: Icon, title, value, color }) => (
    <View style={{
      backgroundColor: '#fff',
      borderRadius: 12,
      padding: 16,
      flex: 1,
      marginHorizontal: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    }}>
      <View style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: `${color}20`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
      }}>
        <Icon size={20} color={color} />
      </View>
      <Text style={{ fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 4 }}>
        {value}
      </Text>
      <Text style={{ fontSize: 14, color: '#6B7280' }}>
        {title}
      </Text>
    </View>
  );

  const MenuItem = ({ icon: Icon, title, subtitle, onPress, showChevron = true }) => (
    <TouchableOpacity
      style={{
        backgroundColor: '#fff',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
      }}
      onPress={onPress}
    >
      <View style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
      }}>
        <Icon size={20} color="#6B7280" />
      </View>
      
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '500', color: '#111827' }}>
          {title}
        </Text>
        {subtitle && (
          <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 2 }}>
            {subtitle}
          </Text>
        )}
      </View>
      
      {showChevron && (
        <ChevronRight size={20} color="#9CA3AF" />
      )}
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <StatusBar style="dark" />
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ 
          backgroundColor: '#fff', 
          paddingTop: insets.top + 16,
          paddingBottom: 24,
          paddingHorizontal: 16,
        }}>
          <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827', marginBottom: 8 }}>
            Mon Profil
          </Text>
          
          {/* Avatar et infos utilisateur */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#3B82F6',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 16,
            }}>
              <User size={40} color="#fff" />
            </View>
            
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '600', color: '#111827', marginBottom: 4 }}>
                Utilisateur Demo
              </Text>
              <Text style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>
                demo@example.com
              </Text>
              {userLocation && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MapPin size={14} color="#6B7280" />
                  <Text style={{ fontSize: 12, color: '#6B7280', marginLeft: 4 }}>
                    Position activée
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Statistiques */}
        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 12 }}>
            Mes statistiques
          </Text>
          
          <View style={{ flexDirection: 'row', marginBottom: 24 }}>
            <StatCard
              icon={Heart}
              title="Favoris"
              value={stats?.favoritesCount || 0}
              color="#EF4444"
            />
            <StatCard
              icon={Calendar}
              title="Événements"
              value={stats?.totalEvents || 0}
              color="#3B82F6"
            />
            <StatCard
              icon={Star}
              title="Catégories"
              value={stats?.categoriesLiked || 0}
              color="#F59E0B"
            />
          </View>
        </View>

        {/* Menu */}
        <View style={{ marginTop: 8 }}>
          <Text style={{ 
            fontSize: 18, 
            fontWeight: '600', 
            color: '#111827', 
            marginBottom: 12,
            paddingHorizontal: 16,
          }}>
            Paramètres
          </Text>
          
          <View style={{ backgroundColor: '#fff', marginBottom: 16 }}>
            <MenuItem
              icon={Bell}
              title="Notifications"
              subtitle="Gérer les alertes d'événements"
              onPress={handleNotifications}
            />
            <MenuItem
              icon={Settings}
              title="Préférences"
              subtitle="Personnaliser votre expérience"
              onPress={handleSettings}
            />
            <MenuItem
              icon={Info}
              title="À propos"
              subtitle="Version et informations"
              onPress={handleAbout}
            />
          </View>

          <View style={{ backgroundColor: '#fff' }}>
            <MenuItem
              icon={LogOut}
              title="Déconnexion"
              onPress={handleLogout}
              showChevron={false}
            />
          </View>
        </View>

        {/* Footer */}
        <View style={{ 
          paddingHorizontal: 16, 
          paddingVertical: 24,
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 12, color: '#9CA3AF', textAlign: 'center' }}>
            EventsApp v1.0{'\n'}
            Découvrez les événements près de chez vous
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}