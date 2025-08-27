import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MyButton from '@/components/MyButton';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import BottomTabs from '../Client/Icons/BottomIcons';
import MenuNavigation from '../Client/MenuOptions/Manunavigation';

type Coords = {
  latitude: number;
  longitude: number;
};

const WaitForJob = () => {
  const [location, setLocation] = useState<Coords | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams();
  const driverId = params.driverId as string;
  
  useEffect(() => {
    (async () => {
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
      setLoading(false);
    })();
  }, [router, driverId]);
  
  const viewRideRequests = () => {
    // Navigate to the screen where driver can see client requests with profiles
    router.push({
      pathname: '/(tabs)/Client/RideRequests', // Update this path to your actual ride requests screen
      params: {
        driverId: driverId,
      },
    });
  };
  
  const goOffline = () => {
    Alert.alert(
      'Go Offline',
      'Are you sure you want to go offline? You will not receive new ride requests.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Go Offline',
          onPress: () => {
            router.replace('/(tabs)/GrantLocation');
          },
        },
      ],
      { cancelable: false }
    );
  };
  
  if (loading || !location) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="blue" />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Driver Dashboard</Text>
        <TouchableOpacity onPress={() => setMenuOpen(!menuOpen)}>
          <Ionicons name="menu" size={30} color="#010156ff" />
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
      
      {/* Action Button */}
      <View style={styles.buttonContainer}>
        <MyButton 
          title="View Request" 
          onPress={viewRideRequests}
        />
      </View>
      
      {/* Sidebar + Tabs */}
      <MenuNavigation visible={menuOpen} toggleSidebar={() => setMenuOpen(false)} />
      <BottomTabs />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    alignItems: 'center',
    backgroundColor: 'white',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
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
  buttonContainer: {
    position: 'absolute',
    bottom: 90,
    left: 20,
    right: 20,
  },
});

export default WaitForJob;