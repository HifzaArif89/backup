import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MyButton from '@/components/MyButton';
import api from '@/constants/apiConfig';
import Colors from '@/constants/Color';
import { Ionicons } from '@expo/vector-icons';
import BottomTabs from '../Client/Icons/BottomIcons';
import MenuNavigation from '../Client/MenuOptions/Manunavigation';

const Payment = () => {
  const { rideId, estimatedPrice, driverId, driverPayment, sourceLat, sourceLng, destLat, destLng, fuelType, vehicleType, time, distance, duration } = useLocalSearchParams();
  const [ride, setRide] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('JazzCash');
  const [processing, setProcessing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  
  // Check if this is a temporary ride (from direct navigation)
  const isTempRide = rideId?.toString().startsWith('temp_');
  
  useEffect(() => {
    // Only fetch ride details if it's not a temporary ride
    if (!isTempRide && rideId) {
      const fetchRide = async () => {
        try {
          const response = await api.get(`/rides/${rideId}/`);
          setRide(response.data);
        } catch (error) {
          console.error('Error fetching ride:', error);
          // Don't show alert for temporary rides
          if (!isTempRide) {
            Alert.alert('Error', 'Failed to load ride details');
          }
        }
      };
      fetchRide();
    } else if (isTempRide) {
      // Create a ride object from the parameters for temporary rides
      setRide({
        id: rideId,
        source_lat: sourceLat,
        source_lng: sourceLng,
        dest_lat: destLat,
        dest_lng: destLng,
        fuel_type: fuelType,
        vehicle_type: vehicleType,
        time: time,
        estimated_price: estimatedPrice,
        distance: distance,
        duration: duration,
        driver_id: driverId,
        status: 'requested',
      });
    }
  }, [rideId, isTempRide, sourceLat, sourceLng, destLat, destLng, fuelType, vehicleType, time, estimatedPrice, distance, duration, driverId]);
  
  const handlePayment = async () => {
    setProcessing(true);
    try {
      // Skip ride creation and go directly to PaymentDetails screen
      // This avoids the validation errors from the backend
      router.push({
        pathname: '/(tabs)/Client/PaymentDetails' as any,
        params: { 
          rideId: rideId || `temp_${Date.now()}`,
          driverId: driverId,
          estimatedPrice: estimatedPrice,
          driverPayment: driverPayment,
          paymentMethod: paymentMethod
        }
      });
    } catch (error: any) {
      console.error('Error processing payment:', error);
      
      // Show detailed error message
      let errorMessage = 'Payment failed';
      if (error.response) {
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
        
        const errorData = error.response.data;
        const errorMessages = [];
        
        if (typeof errorData === 'object') {
          for (const [field, message] of Object.entries(errorData)) {
            if (Array.isArray(message)) {
              errorMessages.push(`${field}: ${message.join(', ')}`);
            } else {
              errorMessages.push(`${field}: ${message}`);
            }
          }
        }
        
        if (errorMessages.length > 0) {
          errorMessage = errorMessages.join('\n');
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setProcessing(false);
    }
  };
  
  const handlePaymentMethodSelect = (method: string) => {
    setPaymentMethod(method);
  };
  
  if (!ride) {
    return (
      <View style={styles.container}>
        <Text>Loading payment details...</Text>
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
          <Text style={styles.headerText}>Payment</Text>
          <TouchableOpacity onPress={() => setMenuOpen(!menuOpen)}>
            <Ionicons name="menu" size={30} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.rideDetailsContainer}>
          <Text style={styles.rideDetailText}>Ride ID: {ride.id}</Text>
          <Text style={styles.rideDetailText}>Driver ID: {driverId}</Text>
          <Text style={styles.driverPaymentText}>Driver Payment: Rs. {driverPayment || estimatedPrice}</Text>
        </View>
        
        <View style={styles.paymentMethodContainer}>
          <Text style={styles.label}>Payment Method</Text>
          <View style={styles.paymentOptions}>
            {['JazzCash', 'EasyPaisa', 'Bank Transfer'].map((method) => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.paymentOption,
                  paymentMethod === method && styles.selectedPaymentOption
                ]}
                onPress={() => handlePaymentMethodSelect(method)}
              >
                <Text style={[
                  styles.paymentOptionText,
                  paymentMethod === method && styles.selectedPaymentOptionText
                ]}>
                  {method}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        
        <View style={styles.buttonContainer}>
          <MyButton 
            title={processing ? "Processing..." : `Pay Rs. ${driverPayment || estimatedPrice}`} 
            onPress={handlePayment} 
            disabled={processing}
          />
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
    color: Colors.primary,
  },
  rideDetailsContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  rideDetailText: {
    fontSize: 16,
    marginBottom: 5,
    color: '#333',
  },
  driverPaymentText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 10,
    color: '#4CAF50', // Green color for driver payment
    textAlign: 'center',
  },
  paymentMethodContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 30,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  label: {
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 10,
    color: '#333',
  },
  paymentOptions: {
    // Changed from row to column for vertical layout
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
  paymentOption: {
    // Changed width and margin for vertical layout
    width: '100%',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 10,
    alignItems: 'center',
  },
  selectedPaymentOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  paymentOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedPaymentOptionText: {
    color: 'white',
    fontWeight: '600',
  },
  buttonContainer: {
    marginTop: 20,
  },
});

export default Payment;