import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, Image, TouchableOpacity, Linking, ScrollView, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '@/constants/apiConfig';
import Colors from '@/constants/Color'; // Add this import
import { Driver } from '../types';
import { Ionicons } from '@expo/vector-icons';
import BottomTabs from '../Client/Icons/BottomIcons';
import MenuNavigation from '../Client/MenuOptions/Manunavigation';

const DriverDetails = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [driver, setDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [callInProgress, setCallInProgress] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Debug: Log the params we received
  console.log('DriverDetails params:', params);
  
  const driverId = params.driverId as string;
  console.log('Driver ID from params:', driverId);

  const handleCallDriver = () => {
    if (!driver?.phone_number) {
      Alert.alert('Error', 'Driver phone number not available');
      return;
    }
    
    setCallInProgress(true);
    
    // Make actual phone call
    Linking.openURL(`tel:${driver.phone_number}`)
      .catch(err => {
        console.error('Error making phone call:', err);
        Alert.alert('Error', 'Failed to make phone call');
        setCallInProgress(false);
      });
    
    // Simulate call ending after 30 seconds
    setTimeout(() => {
      setCallInProgress(false);
      // Show confirmation dialog after call
      Alert.alert(
        'Ride Confirmation',
        'Did you confirm the ride with the driver?',
        [
          {
            text: 'Reject',
            onPress: () => {
              console.log('Reject pressed, navigating back to DriverList');
              // Navigate back to DriverList
              router.replace('/(tabs)/Client/DriverList');
            },
            style: 'cancel',
          },
          {
            text: 'Confirm',
            onPress: () => {
              console.log('Confirm pressed, navigating to Payment');
              
              // Navigate directly to Payment screen without creating a ride
              try {
                // Generate a temporary ride ID for payment processing
                const tempRideId = `temp_${Date.now()}_${driverId}`;
                
                router.push({
                  pathname: '/(tabs)/Client/Payment',
                  params: {
                    rideId: tempRideId,
                    driverId: driverId,
                    estimatedPrice: params.estimatedPrice,
                    // Pass all ride details for the payment screen
                    sourceLat: params.sourceLat,
                    sourceLng: params.sourceLng,
                    destLat: params.destLat,
                    destLng: params.destLng,
                    fuelType: params.fuelType,
                    vehicleType: params.vehicleType,
                    time: params.time,
                    distance: params.distance,
                    duration: params.duration,
                  },
                });
                console.log('Navigation to Payment initiated');
              } catch (error) {
                console.error('Navigation error:', error);
                Alert.alert('Error', 'Failed to navigate to payment screen');
              }
            },
          },
        ],
        { cancelable: false }
      );
    }, 30000); // 30 seconds timeout
  };

  useEffect(() => {
    const fetchDriverDetails = async () => {
      if (!driverId) {
        setError('No driver ID provided');
        setLoading(false);
        return;
      }
      try {
        console.log(`Fetching driver details for ID: ${driverId}`);
        const response = await api.get(`/drivers/${driverId}/`);
        console.log('Driver details response:', response.data);
        setDriver(response.data);
      } catch (error: any) {
        console.error('Error fetching driver details:', error);
        setError(error.response?.data?.message || 'Failed to fetch driver details');
        Alert.alert('Error', error.response?.data?.message || 'Failed to fetch driver details');
      } finally {
        setLoading(false);
      }
    };
    fetchDriverDetails();
  }, [driverId]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#010156ff" />
        <Text style={styles.loadingText}>Loading driver details...</Text>
      </View>
    );
  }

  if (error || !driver) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error || 'Driver not found'}</Text>
        <Text style={styles.debugInfo}>Driver ID: {driverId || 'Not provided'}</Text>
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
          <Text style={styles.headerText}>Driver Details</Text>
          <TouchableOpacity onPress={() => setMenuOpen(!menuOpen)}>
            <Ionicons name="menu" size={30} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {/* Driver profile picture */}
          {driver.dp_url ? (
            <Image source={{ uri: driver.dp_url }} style={styles.driverImage} />
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderText}>👤</Text>
            </View>
          )}
          
          {/* Driver information */}
          <View style={styles.infoSection}>
            <View style={styles.infoContainer}>
              <Text style={styles.label}>Name:</Text>
              <Text style={styles.value}>{driver.full_name}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>Phone:</Text>
              <Text style={styles.value}>{driver.phone_number}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>City:</Text>
              <Text style={styles.value}>{driver.city}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>License:</Text>
              <Text style={styles.value}>{driver.driving_license}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>License Expiry:</Text>
              <Text style={styles.value}>{driver.license_expiry}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>Age:</Text>
              <Text style={styles.value}>{driver.age}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>CNIC:</Text>
              <Text style={styles.value}>{driver.cnic}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>Status:</Text>
              <Text style={styles.value}>{driver.status}</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <Text style={styles.label}>Email:</Text>
              <Text style={styles.value}>{driver.user.email}</Text>
            </View>
          </View>
        </ScrollView>
        
        {/* Call Driver Button */}
        <View style={styles.buttonContainer}>
          {callInProgress ? (
            <View style={styles.callingContainer}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.callingText}>Calling...</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.callButton} onPress={handleCallDriver}>
              <Text style={styles.callButtonText}>📞</Text>
            </TouchableOpacity>
          )}
        </View>
        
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
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    color: 'red',
    textAlign: 'center',
    marginTop: 20,
  },
  debugInfo: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100, // Space for the button at the bottom
  },
  driverImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    marginBottom: 30,
    borderWidth: 4,
    borderColor: '#010169ff',
  },
  placeholderImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 30,
    borderWidth: 4,
    borderColor: '#03036eff',
  },
  placeholderText: {
    fontSize: 40,
  },
  infoSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoContainer: {
    flexDirection: 'row',
    marginBottom: 15,
    paddingBottom: 10,
  },
  label: {
    fontWeight: 'bold',
    width: 120,
    color: '#333',
  },
  value: {
    flex: 1,
    color: '#555',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  callButton: {
    width: 70,
    height: 70,
    borderRadius: 35, // Makes it circular
    backgroundColor: '#010156ff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  callButtonText: {
    color: 'white',
    fontSize: 28,
  },
  callingContainer: {
    width: 120,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#010156ff',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  callingText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 5,
  },
});

export default DriverDetails;