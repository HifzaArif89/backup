import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '@/constants/apiConfig';
import Colors from '@/constants/Color';
import { Ionicons } from '@expo/vector-icons';
import { Driver } from '../types';
import BottomTabs from '../Client/Icons/BottomIcons';
import MenuNavigation from '../Client/MenuOptions/Manunavigation';

const DriverList: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  const rideDetails = {
    sourceLat: params.sourceLat,
    sourceLng: params.sourceLng,
    destLat: params.destLat,
    destLng: params.destLng,
    fuelType: params.fuelType,
    vehicleType: params.vehicleType,
    time: params.time,
    estimatedPrice: params.estimatedPrice,
    distance: params.distance,
    duration: params.duration,
  };
  
  const fetchDrivers = async () => {
    try {
      const response = await api.get('/available-drivers/');
      console.log('Driver list response:', response.data);
      if (response.data && response.data.drivers) {
        setDrivers(response.data.drivers);
      } else {
        setDrivers([]);
      }
    } catch (error: any) {
      console.error('Error fetching drivers:', error);
      Alert.alert('Error', 'Failed to fetch drivers. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  useEffect(() => {
    fetchDrivers();
  }, []);
  
  const handleRefresh = () => {
    setRefreshing(true);
    fetchDrivers();
  };
  
  const handleDriverSelect = (driver: Driver) => {
    console.log('Selected driver:', driver);
    router.push({
      pathname: '/(tabs)/Driver/DriverDetails',
      params: {
        driverId: driver.id.toString(),
        ...rideDetails,
      },
    });
  };
  
  const renderDriverItem = ({ item }: { item: Driver }) => (
    <View style={styles.driverCard}>
      <View style={styles.driverHeader}>
        {item.dp_url ? (
          <Image source={{ uri: item.dp_url }} style={styles.driverImage} />
        ) : (
          <View style={[styles.placeholderImage, { borderColor: '#00008B', borderWidth: 2 }]}>
            <Text style={styles.placeholderText}>👤</Text>
          </View>
        )}
        <View style={styles.driverDetails}>
          <Text style={styles.driverName}>{item.full_name || 'Unnamed Driver'}</Text>
          <Text style={styles.driverContact}>{item.phone_number || 'No phone number'}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.availableButton}
        onPress={() => handleDriverSelect(item)}
      >
        <Text style={styles.availableButtonText}>Available</Text>
      </TouchableOpacity>
    </View>
  );
  
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading drivers...</Text>
      </View>
    );
  }
  
  return (
    <TouchableWithoutFeedback onPress={() => {
      Keyboard.dismiss();
      if (menuOpen) setMenuOpen(false);
    }}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Available Drivers</Text>
          <TouchableOpacity onPress={() => setMenuOpen(!menuOpen)}>
            <Ionicons name="menu" size={30} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        
        {/* Driver List */}
        {drivers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No drivers available at the moment</Text>
            <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={drivers}
            renderItem={renderDriverItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            showsVerticalScrollIndicator={false}
          />
        )}
        
        {/* Sidebar + Tabs */}
        <MenuNavigation visible={menuOpen} toggleSidebar={() => setMenuOpen(false)} />
        <BottomTabs />
      </View>
    </TouchableWithoutFeedback>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  refreshButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  listContainer: {
    paddingBottom: 20,
  },
  driverCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 16,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    borderWidth: 4,
    borderColor: '#03035fff',
  },
  placeholderImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  placeholderText: {
    fontSize: 24,
  },
  driverDetails: {
    justifyContent: 'center',
  },
  driverName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
    color: '#333',
  },
  driverContact: {
    fontSize: 14,
    color: '#666',
  },
  availableButton: {
    backgroundColor: '#05055aff',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  availableButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default DriverList;