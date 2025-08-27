// RideTracking.tsx
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert, Dimensions, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import MyButton from '@/components/MyButton';
import api from '@/constants/apiConfig';
import Colors from '@/constants/Color';

const { width, height } = Dimensions.get('window');

const getParamAsString = (param: string | string[] | undefined): string => {
  if (Array.isArray(param)) {
    return param[0] || '';
  }
  return param || '';
};

const RideTracking = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  
  const rideId = getParamAsString(params.rideId);
  const sourceLat = parseFloat(getParamAsString(params.sourceLat) || '0');
  const sourceLng = parseFloat(getParamAsString(params.sourceLng) || '0');
  const destLat = parseFloat(getParamAsString(params.destLat) || '0');
  const destLng = parseFloat(getParamAsString(params.destLng) || '0');
  const pickupLocation = getParamAsString(params.pickupLocation) || 'Pickup Location';
  const dropoffLocation = getParamAsString(params.dropoffLocation) || 'Dropoff Location';
  
  const [ride, setRide] = useState<any>(null);
  const [driver, setDriver] = useState<any>(null);
  const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [rideStatus, setRideStatus] = useState<string>('accepted');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  
  useEffect(() => {
    fetchRideDetails();
    
    // Simulate driver movement (in a real app, this would come from real-time location updates)
    const interval = setInterval(() => {
      if (rideStatus === 'started' && driverLocation) {
        // Move driver towards destination
        const newLat = driverLocation.latitude + (destLat - driverLocation.latitude) * 0.01;
        const newLng = driverLocation.longitude + (destLng - driverLocation.longitude) * 0.01;
        setDriverLocation({ latitude: newLat, longitude: newLng });
        
        // Check if driver has reached destination
        const distance = calculateDistance(
          { latitude: newLat, longitude: newLng },
          { latitude: destLat, longitude: destLng }
        );
        
        if (distance < 0.1) { // If within 100 meters
          clearInterval(interval);
          completeRide();
        }
      }
    }, 3000);
    
    return () => clearInterval(interval);
  }, [rideStatus, driverLocation]);
  
  const fetchRideDetails = async () => {
    try {
      const rideResponse = await api.get(`/rides/${rideId}/`);
      setRide(rideResponse.data);
      setRideStatus(rideResponse.data.status);
      
      // Fetch driver details
      if (rideResponse.data.driver) {
        const driverResponse = await api.get(`/drivers/${rideResponse.data.driver}/`);
        setDriver(driverResponse.data);
        
        // Set initial driver location to pickup location
        setDriverLocation({
          latitude: sourceLat,
          longitude: sourceLng
        });
      }
    } catch (error) {
      console.error('Error fetching ride details:', error);
      Alert.alert('Error', 'Failed to load ride details');
    } finally {
      setLoading(false);
    }
  };
  
  const calculateDistance = (
    point1: { latitude: number; longitude: number },
    point2: { latitude: number; longitude: number }
  ) => {
    // Simple distance calculation (in a real app, use a more accurate method)
    const R = 6371; // Radius of the Earth in km
    const dLat = (point2.latitude - point1.latitude) * Math.PI / 180;
    const dLon = (point2.longitude - point1.longitude) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // Distance in km
    return distance;
  };
  
  const startRide = async () => {
    setUpdating(true);
    try {
      await api.patch(`/rides/${rideId}/`, { status: 'started' });
      setRideStatus('started');
      Alert.alert('Ride Started', 'Your ride has started');
    } catch (error) {
      console.error('Error starting ride:', error);
      Alert.alert('Error', 'Failed to start ride');
    } finally {
      setUpdating(false);
    }
  };
  
  const completeRide = async () => {
    setUpdating(true);
    try {
      await api.patch(`/rides/${rideId}/`, { status: 'completed' });
      
      // Update payment status
      const paymentResponse = await api.get(`/payments/?ride=${rideId}`);
      if (paymentResponse.data.length > 0) {
        const payment = paymentResponse.data[0];
        await api.patch(`/payments/${payment.id}/`, { status: 'paid' });
      }
      
      setRideStatus('completed');
      Alert.alert(
        'Ride Completed',
        'Your ride has been completed successfully',
        [
          { 
            text: 'OK', 
            onPress: () => {
              // Navigate to review screen
              router.push({
                pathname: '/Reviews' as any,
                params: { rideId, driverId: driver?.id }
              });
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error completing ride:', error);
      Alert.alert('Error', 'Failed to complete ride');
    } finally {
      setUpdating(false);
    }
  };
  
  const fitMapToMarkers = () => {
    if (mapRef.current) {
      mapRef.current.fitToCoordinates(
        [
          { latitude: sourceLat, longitude: sourceLng },
          { latitude: destLat, longitude: destLng },
          ...(driverLocation ? [{ latitude: driverLocation.latitude, longitude: driverLocation.longitude }] : [])
        ],
        {
          edgePadding: { top: 100, right: 100, bottom: 100, left: 100 },
          animated: true
        }
      );
    }
  };
  
  useEffect(() => {
    if (!loading) {
      fitMapToMarkers();
    }
  }, [loading, driverLocation]);
  
  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading ride details...</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Ride Tracking</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{rideStatus}</Text>
        </View>
      </View>
      
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: (sourceLat + destLat) / 2,
          longitude: (sourceLng + destLng) / 2,
          latitudeDelta: Math.abs(sourceLat - destLat) * 1.5,
          longitudeDelta: Math.abs(sourceLng - destLng) * 1.5,
        }}
      >
        {/* Source Marker */}
        <Marker
          coordinate={{ latitude: sourceLat, longitude: sourceLng }}
          title={pickupLocation}
          pinColor={Colors.primary}
        />
        
        {/* Destination Marker */}
        <Marker
          coordinate={{ latitude: destLat, longitude: destLng }}
          title={dropoffLocation}
          pinColor="#4CAF50"
        />
        
        {/* Driver Marker */}
        {driverLocation && (
          <Marker
            coordinate={driverLocation}
            title="Driver"
            description={driver?.full_name || "Your driver"}
          >
            <View style={styles.driverMarker}>
              <Ionicons name="car" size={24} color="white" />
            </View>
          </Marker>
        )}
        
        {/* Route Line */}
        {driverLocation && (
          <Polyline
            coordinates={[
              { latitude: driverLocation.latitude, longitude: driverLocation.longitude },
              { latitude: destLat, longitude: destLng }
            ]}
            strokeColor={Colors.primary}
            strokeWidth={3}
          />
        )}
      </MapView>
      
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>From</Text>
            <Text style={styles.infoValue}>{pickupLocation}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>To</Text>
            <Text style={styles.infoValue}>{dropoffLocation}</Text>
          </View>
        </View>
        
        {driver && (
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{driver.full_name}</Text>
            <Text style={styles.driverVehicle}>{driver.vehicle_model || 'Vehicle'}</Text>
            <Text style={styles.driverLicense}>{driver.license_plate || 'License'}</Text>
          </View>
        )}
        
        <View style={styles.buttonContainer}>
          {rideStatus === 'accepted' && (
            <MyButton title="Start Ride" onPress={startRide} disabled={updating} />
          )}
          {rideStatus === 'started' && (
            <MyButton title="Complete Ride" onPress={completeRide} disabled={updating} />
          )}
          {rideStatus === 'completed' && (
            <Text style={styles.completedText}>Ride completed</Text>
          )}
        </View>
      </View>
      
      {updating && (
        <View style={styles.updatingOverlay}>
          <Text style={styles.updatingText}>Updating...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: 'white',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  statusBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  map: {
    width: width,
    height: height * 0.6,
  },
  infoCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  driverInfo: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 15,
  },
  driverName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  driverVehicle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  driverLicense: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  buttonContainer: {
    marginTop: 10,
  },
  completedText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
  },
  driverMarker: {
    backgroundColor: Colors.primary,
    borderRadius: 50,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  updatingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  updatingText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default RideTracking;