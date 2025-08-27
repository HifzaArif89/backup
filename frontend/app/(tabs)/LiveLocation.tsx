import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Text, TouchableOpacity } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import MyButton from '@/components/MyButton';
import * as SecureStore from 'expo-secure-store';
import api from '@/constants/apiConfig';
import { Ionicons } from '@expo/vector-icons';
import MenuNavigation from './Client/MenuOptions/Manunavigation';
import BottomTabs from './Client/Icons/BottomIcons';

type Coords = {
  latitude: number;
  longitude: number;
};

const LiveLocation = () => {
  const [location, setLocation] = useState<Coords | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await SecureStore.getItemAsync('userToken');
        if (!storedToken) {
          Alert.alert('Authentication Error', 'You are not logged in. Please login again.');
          router.replace('/OTP');
          return;
        }
        setToken(storedToken);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Permission to access location was denied');
          return;
        }
        const {
          coords: { latitude, longitude },
        } = await Location.getCurrentPositionAsync({});
        setLocation({ latitude, longitude });
      } catch (error) {
        console.error('Error getting location:', error);
        Alert.alert('Error', 'Failed to get your current location');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const saveLocationToDB = async () => {
    if (!token || !location) {
      Alert.alert('Error', 'Location or token missing.');
      return;
    }
    
    setSaving(true);
    
    try {
      console.log('Saving location:', location);
      console.log('API endpoint:', '/save-location/');
      
      const response = await api.post(
        '/save-location/',
        {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      console.log('Response status:', response.status);
      console.log('Response data:', response.data);
      
      if (response.status === 200 || response.status === 201) {
        // Save location locally as well for offline access
        await SecureStore.setItemAsync('last_latitude', location.latitude.toString());
        await SecureStore.setItemAsync('last_longitude', location.longitude.toString());
        
        console.log('Location saved successfully');
        
        // Navigate immediately without waiting for alert
        navigateToRideDetails();
        
        // Show success message after navigation
        setTimeout(() => {
          Alert.alert('Success', 'Location saved successfully');
        }, 500);
      } else {
        console.error('Unexpected response status:', response.status);
        Alert.alert('Error', `Unexpected response from server: ${response.status}`);
      }
    } catch (error: any) {
      console.error('Error saving location:', error);
      
      if (error.response) {
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
        
        if (error.response.status === 404) {
          Alert.alert('Error', 'API endpoint not found. Please contact support.');
        } else if (error.response.status === 401) {
          Alert.alert('Authentication Error', 'Please login again');
          router.replace('/OTP');
        } else {
          Alert.alert('Error', `Failed to save location: ${error.response.status}`);
        }
      } else if (error.request) {
        console.error('No response received:', error.request);
        Alert.alert('Error', 'No response from server. Please check your connection.');
      } else {
        console.error('Error setting up request:', error.message);
        Alert.alert('Error', `Failed to save location: ${error.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const navigateToRideDetails = () => {
    if (navigating) return; // Prevent multiple navigation attempts
    
    setNavigating(true);
    console.log('Attempting to navigate to RideDetails...');
    
    try {
      // First, navigate to the parent tab
      router.push('./(tabs)/Client');
      console.log('Navigated to Client tab');
      
      // Then navigate to the RideDetails screen after a short delay
      setTimeout(() => {
        try {
          // Use a direct navigation to the RideDetails screen
          router.push({
            pathname: '/(tabs)/Client/Ride/RideDetails',
            params: {
              // Pass any necessary parameters
              sourceLat: location?.latitude.toString(),
              sourceLng: location?.longitude.toString(),
            }
          });
          console.log('Navigation to RideDetails successful');
        } catch (error) {
          console.error('Error navigating to RideDetails:', error);
          Alert.alert('Navigation Error', 'Could not navigate to the next screen');
        }
      }, 300);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Navigation Error', 'Could not navigate to the next screen');
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="blue" />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Unable to get your location</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => setLoading(true)}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Set Your Location</Text>
        <TouchableOpacity onPress={() => setMenuOpen(!menuOpen)}>
          <Ionicons name="menu" size={30} color="#001F54" />
        </TouchableOpacity>
      </View>

      {/* Map */}
      <MapView
        style={styles.map}
        showsUserLocation
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker coordinate={location} title="You are here" />
      </MapView>
      
      {/* Save Button */}
      <View style={styles.buttonContainer}>
        <MyButton 
          title={saving ? "Saving..." : "Save Location"} 
          onPress={saveLocationToDB}
          disabled={saving}
        />
      </View>

      {/* Menu Navigation */}
      <MenuNavigation visible={menuOpen} toggleSidebar={() => setMenuOpen(false)} />
      
      {/* Bottom Tabs */}
      <BottomTabs />
    </View>
  );
};

export default LiveLocation;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#D3D3D3',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    zIndex: 10,
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#001F54',
  },
  map: {
    flex: 1,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#001F54',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 100, // Adjusted to make space for BottomTabs
    left: 20,
    right: 20,
    zIndex: 5,
  },
});