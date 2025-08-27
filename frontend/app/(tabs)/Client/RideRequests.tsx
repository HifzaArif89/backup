import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert,
  Image,
  ScrollView,
  Linking,
  ActivityIndicator
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import api from '@/constants/apiConfig';

const RideDetails = () => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams();

  // Extract all parameters
  const {
    driverId,
    rideId,
    clientId,
    clientName,
    clientPhone,
    clientProfilePicture,
    pickupLocation,
    dropoffLocation,
    sourceLat,
    sourceLng,
    destLat,
    destLng,
    estimatedPrice,
    distance,
    requestTime,
  } = params;

  const sourceCoords = {
    latitude: parseFloat(sourceLat as string),
    longitude: parseFloat(sourceLng as string),
  };

  const destCoords = {
    latitude: parseFloat(destLat as string),
    longitude: parseFloat(destLng as string),
  };

  const handleAcceptRide = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('userToken');
      
      if (!token) {
        Alert.alert('Authentication Error', 'You are not logged in. Please login again.');
        return;
      }

      const response = await api.post(
        '/rides/accept',
        {
          rideId: rideId,
          driverId: driverId,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        Alert.alert(
          'Ride Accepted',
          'You have successfully accepted this ride request.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Navigate to active ride screen or back to dashboard
                router.replace({
                  pathname: '/(tabs)/Driver/ActiveRide',
                  params: {
                    rideId: rideId,
                    driverId: driverId,
                  },
                });
              },
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('Error accepting ride:', error.response?.data || error.message);
      Alert.alert('Error', 'Failed to accept ride. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectRide = async () => {
    Alert.alert(
      'Reject Ride',
      'Are you sure you want to reject this ride request?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const token = await SecureStore.getItemAsync('userToken');
              
              if (!token) {
                Alert.alert('Authentication Error', 'You are not logged in. Please login again.');
                return;
              }

              await api.post(
                '/rides/reject',
                {
                  rideId: rideId,
                  driverId: driverId,
                },
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              Alert.alert('Ride Rejected', 'You have rejected this ride request.', [
                {
                  text: 'OK',
                  onPress: () => router.back(),
                },
              ]);
            } catch (error: any) {
              console.error('Error rejecting ride:', error.response?.data || error.message);
              Alert.alert('Error', 'Failed to reject ride. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCallClient = () => {
    const phoneUrl = `tel:${clientPhone}`;
    Linking.canOpenURL(phoneUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(phoneUrl);
        } else {
          Alert.alert('Error', 'Phone calls are not supported on this device');
        }
      })
      .catch((err) => console.error('Error opening phone app:', err));
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#010156ff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ride Details</Text>
        <TouchableOpacity onPress={handleCallClient}>
          <Ionicons name="call" size={24} color="#010156ff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Client Info Card */}
        <View style={styles.clientCard}>
          <View style={styles.clientHeader}>
            <Image 
              source={{ 
                uri: clientProfilePicture as string || 'https://via.placeholder.com/60x60.png?text=User' 
              }}
              style={styles.clientImage}
            />
            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>{clientName}</Text>
              <TouchableOpacity 
                style={styles.phoneButton} 
                onPress={handleCallClient}
              >
                <Ionicons name="call" size={16} color="#010156ff" />
                <Text style={styles.clientPhone}>{clientPhone}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.priceInfo}>
              <Text style={styles.price}>${estimatedPrice}</Text>
              <Text style={styles.distance}>{distance} km</Text>
            </View>
          </View>
        </View>

        {/* Trip Info Card */}
        <View style={styles.tripCard}>
          <Text style={styles.cardTitle}>Trip Information</Text>
          
          <View style={styles.locationContainer}>
            <View style={styles.locationRow}>
              <Ionicons name="radio-button-on" size={20} color="#4CAF50" />
              <View style={styles.locationInfo}>
                <Text style={styles.locationLabel}>Pickup Location</Text>
                <Text style={styles.locationText}>{pickupLocation}</Text>
              </View>
            </View>
            
            <View style={styles.routeLine} />
            
            <View style={styles.locationRow}>
              <Ionicons name="location" size={20} color="#f44336" />
              <View style={styles.locationInfo}>
                <Text style={styles.locationLabel}>Drop-off Location</Text>
                <Text style={styles.locationText}>{dropoffLocation}</Text>
              </View>
            </View>
          </View>

          <View style={styles.tripDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Request Time:</Text>
              <Text style={styles.detailValue}>
                {new Date(requestTime as string).toLocaleString()}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Distance:</Text>
              <Text style={styles.detailValue}>{distance} km</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimated Fare:</Text>
              <Text style={styles.detailValue}>${estimatedPrice}</Text>
            </View>
          </View>
        </View>

        {/* Map Card */}
        <View style={styles.mapCard}>
          <Text style={styles.cardTitle}>Route Map</Text>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: (sourceCoords.latitude + destCoords.latitude) / 2,
              longitude: (sourceCoords.longitude + destCoords.longitude) / 2,
              latitudeDelta: Math.abs(sourceCoords.latitude - destCoords.latitude) * 1.5 || 0.05,
              longitudeDelta: Math.abs(sourceCoords.longitude - destCoords.longitude) * 1.5 || 0.05,
            }}
          >
            <Marker 
              coordinate={sourceCoords} 
              title="Pickup Location"
              pinColor="#4CAF50"
            />
            <Marker 
              coordinate={destCoords} 
              title="Drop-off Location"
              pinColor="#f44336"
            />
            <Polyline
              coordinates={[sourceCoords, destCoords]}
              strokeColor="#010156ff"
              strokeWidth={3}
              lineDashPattern={[1]}
            />
          </MapView>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={[styles.rejectButton, loading && styles.disabledButton]} 
          onPress={handleRejectRide}
          disabled={loading}
        >
          <Text style={styles.rejectButtonText}>Reject</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.acceptButton, loading && styles.disabledButton]} 
          onPress={handleAcceptRide}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.acceptButtonText}>Accept Ride</Text>
          )}
        </TouchableOpacity>
      </View>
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
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: 'white',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 15,
  },
  clientCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  clientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  phoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientPhone: {
    fontSize: 14,
    color: '#010156ff',
    marginLeft: 5,
  },
  priceInfo: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  distance: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  tripCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  locationContainer: {
    marginBottom: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 5,
  },
  locationInfo: {
    marginLeft: 15,
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  routeLine: {
    width: 2,
    height: 30,
    backgroundColor: '#ddd',
    marginLeft: 10,
    marginVertical: 5,
  },
  tripDetails: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 15,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  mapCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  map: {
    height: 200,
    borderRadius: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: -2 },
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#f44336',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  rejectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 2,
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 10,
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
});

export default RideDetails;