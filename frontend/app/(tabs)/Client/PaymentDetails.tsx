// PaymentDetails.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MyButton from '@/components/MyButton';
import api from '@/constants/apiConfig';
import Colors from '@/constants/Color';

const getParamAsString = (param: string | string[] | undefined): string => {
  if (Array.isArray(param)) {
    return param[0] || '';
  }
  return param || '';
};

const PaymentDetails = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  
  // Extract parameters
  const rideId = getParamAsString(params.rideId);
  const driverId = getParamAsString(params.driverId);
  const paymentMethod = getParamAsString(params.paymentMethod) || 'cash';
  const sourceLat = getParamAsString(params.sourceLat) || '0';
  const sourceLng = getParamAsString(params.sourceLng) || '0';
  const destLat = getParamAsString(params.destLat) || '0';
  const destLng = getParamAsString(params.destLng) || '0';
  const fuelType = getParamAsString(params.fuelType) || 'petrol';
  const vehicleType = getParamAsString(params.vehicleType) || 'standard';
  const time = getParamAsString(params.time) || new Date().toISOString();
  const distance = getParamAsString(params.distance) || '0';
  const duration = getParamAsString(params.duration) || '0';
  const pickupLocation = getParamAsString(params.pickupLocation) || 'Pickup Location';
  const dropoffLocation = getParamAsString(params.dropoffLocation) || 'Dropoff Location';
  
  const [processing, setProcessing] = useState(false);
  const [calculatedPayment, setCalculatedPayment] = useState<string>('0');
  
  const isTempRide = rideId?.toString().startsWith('temp_');
  
  // Calculate driver payment based on duration (300 rupees per hour)
  useEffect(() => {
    const durationInMinutes = parseFloat(duration);
    const hours = durationInMinutes / 60;
    const payment = hours * 300;
    // Round to one decimal place
    setCalculatedPayment(payment.toFixed(1));
  }, [duration]);
  
  const handleSendPayment = async () => {
    setProcessing(true);
    
    try {
      let finalRideId = rideId;
      
      if (isTempRide) {
        // Create a new ride with all required fields
        const rideData = {
          pickup_location: pickupLocation,
          dropoff_location: dropoffLocation,
          pickup_latitude: parseFloat(sourceLat),
          pickup_longitude: parseFloat(sourceLng),
          dropoff_latitude: parseFloat(destLat),
          dropoff_longitude: parseFloat(destLng),
          fuel_type: fuelType,
          vehicle_type: vehicleType,
          trip_type: 'one-way',
          fare: parseFloat(calculatedPayment),
        };
        
        console.log('Creating ride with data:', rideData);
        const rideResponse = await api.post('/rides/', rideData);
        finalRideId = rideResponse.data.id.toString();
        console.log('Ride created successfully with ID:', finalRideId);
      }
      
      // Create payment record
      const paymentData = {
        ride: parseInt(finalRideId),
        amount: parseFloat(calculatedPayment),
        method: paymentMethod,
        status: 'pending',
      };
      
      console.log('Creating payment with data:', paymentData);
      await api.post('/payments/', paymentData);
      console.log('Payment created successfully');
      
      // Show success message
      Alert.alert(
        'Payment Sent',
        'Your payment has been sent successfully',
        [
          { 
            text: 'OK', 
            onPress: () => {
              // Navigate to ride tracking screen
              router.push({
                pathname: '/RideTracking' as any,
                params: { 
                  rideId: finalRideId,
                  sourceLat,
                  sourceLng,
                  destLat,
                  destLng,
                  pickupLocation,
                  dropoffLocation
                }
              });
            }
          }
        ]
      );
    } catch (error: any) {
      console.error('Error saving payment:', error);
      
      let errorMessage = 'Failed to send payment';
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
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Payment Details</Text>
      </View>
      
      <View style={styles.detailsContainer}>
        <View style={styles.infoCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Distance:</Text>
            <Text style={styles.detailValue}>{distance} km</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration:</Text>
            <Text style={styles.detailValue}>{duration} minutes</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Driver Payment:</Text>
            <Text style={styles.paymentValue}>Rs. {calculatedPayment}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method:</Text>
            <Text style={styles.detailValue}>{paymentMethod}</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.buttonContainer}>
        {processing ? (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.processingText}>Processing...</Text>
          </View>
        ) : (
          <MyButton 
            title="Send" 
            onPress={handleSendPayment} 
          />
        )}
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
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  detailsContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 25,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 18,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  paymentValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 8,
  },
  processingText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 10,
  },
});

export default PaymentDetails;