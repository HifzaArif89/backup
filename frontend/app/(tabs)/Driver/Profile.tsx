import React, { useState, useEffect } from 'react';
import {
  Alert,
  StyleSheet,
  View,
  Image,
  ScrollView,
  Text,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import api from '@/constants/apiConfig'; // axios instance
import InputButton from '@/components/Inputbutton';
import MyButton from '@/components/MyButton';
import BackgroundOne from '../../../components/BackgroundDesign';
import Colors from '@/constants/Color';

type LocationType = {
  latitude: number;
  longitude: number;
} | null;

const DriverProfile: React.FC = () => {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<LocationType>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  
  // Profile fields
  const [name, setName] = useState('');
  const [cnic, setCnic] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [city, setCity] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);

  // Token load on mount
  useEffect(() => {
    const loadToken = async () => {
      try {
        const storedToken = await SecureStore.getItemAsync('userToken');
        if (!storedToken) {
          Alert.alert('Authentication Error', 'You are not logged in. Please login again.');
          router.replace('/OTP');
          return;
        }
        setToken(storedToken);
        
        // Fetch existing profile data
        await fetchProfileData(storedToken);
      } catch (err) {
        Alert.alert('Error', 'Failed to fetch authentication token.');
      } finally {
        setLoading(false);
      }
    };
    loadToken();
  }, [router]);

  // Get current location
  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.log('Permission to access location was denied');
          setLocationLoading(false);
          return;
        }
        const {
          coords: { latitude, longitude },
        } = await Location.getCurrentPositionAsync({});
        setLocation({ latitude, longitude });
      } catch (error) {
        console.error('Error getting location:', error);
      } finally {
        setLocationLoading(false);
      }
    };
    getCurrentLocation();
  }, []);

  // Fetch existing profile data
  const fetchProfileData = async (authToken: string) => {
    try {
      const response = await api.get('/driver-profile/', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      
      const profileData = response.data;
      setName(profileData.full_name || '');
      setCnic(profileData.cnic || '');
      setAge(profileData.age ? profileData.age.toString() : '');
      setPhone(profileData.phone_number || '');
      setLicenseNumber(profileData.driving_license || '');
      setLicenseExpiry(profileData.license_expiry || '');
      setCity(profileData.city || '');
      
      if (profileData.dp_url) {
        setProfileImage(profileData.dp_url);
      }
    } catch (error) {
      console.error('Error fetching profile data:', error);
    }
  };

  // CNIC Formatter with dashes (12345-1234567-1)
  const formatCNIC = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 5) return digits;
    if (digits.length <= 12) return digits.slice(0, 5) + '-' + digits.slice(5);
    return digits.slice(0, 5) + '-' + digits.slice(5, 12) + '-' + digits.slice(12, 13);
  };

  const onChangeCNIC = (text: string) => {
    setCnic(formatCNIC(text));
  };

  // Phone number formatter (+92 prefix, remove leading zero)
  const formatPhoneNumber = (text: string) => {
    let digits = text.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = digits.slice(1);
    if (!digits.startsWith('92')) digits = '92' + digits;
    // Limit to 13 digits (including +92)
    if (digits.length > 13) digits = digits.slice(0, 13);
    return '+' + digits;
  };

  const onChangePhone = (text: string) => {
    setPhone(formatPhoneNumber(text));
  };

  // License expiry date formatter (YYYY-MM-DD)
  const formatLicenseExpiry = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return digits.slice(0, 4) + '-' + digits.slice(4);
    return digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6, 8);
  };

  const onChangeLicenseExpiry = (text: string) => {
    setLicenseExpiry(formatLicenseExpiry(text));
  };

  // Validate license number format (example format: ABC-123456-7)
  const validateLicenseNumber = (license: string) => {
    // Remove any existing dashes and spaces
    const cleanLicense = license.replace(/[-\s]/g, '').toUpperCase();
    
    // Check if it matches the pattern (3 letters, 6 digits, 1 digit/letter)
    const pattern = /^[A-Z]{3}\d{6}\d{1}$/;
    
    if (!pattern.test(cleanLicense)) {
      return false;
    }
    
    // Format with dashes
    return cleanLicense.slice(0, 3) + '-' + cleanLicense.slice(3, 9) + '-' + cleanLicense.slice(9);
  };

  const onChangeLicenseNumber = (text: string) => {
    // Remove any existing dashes and spaces
    const cleanText = text.replace(/[-\s]/g, '');
    
    // Limit to 10 characters (3 letters + 6 digits + 1 digit/letter)
    if (cleanText.length > 10) return;
    
    // Format as user types
    if (cleanText.length <= 3) {
      setLicenseNumber(cleanText.toUpperCase());
    } else if (cleanText.length <= 9) {
      setLicenseNumber(cleanText.slice(0, 3) + '-' + cleanText.slice(3));
    } else {
      setLicenseNumber(cleanText.slice(0, 3) + '-' + cleanText.slice(3, 9) + '-' + cleanText.slice(9));
    }
  };

  // Handle selecting profile image
  const handleIconPress = async () => {
    const mediaPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    if (!mediaPermission.granted || !cameraPermission.granted) {
      Alert.alert('Permission Denied', 'Allow camera and gallery access.');
      return;
    }
    Alert.alert('Select Image', 'Choose an option', [
      {
        text: 'Camera',
        onPress: async () => {
          const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
          });
          if (!result.canceled && result.assets && result.assets.length > 0) {
            setProfileImage(result.assets[0].uri);
          }
        },
      },
      {
        text: 'Gallery',
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
          });
          if (!result.canceled && result.assets && result.assets.length > 0) {
            setProfileImage(result.assets[0].uri);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSaveProfile = async () => {
    if (!token) {
      Alert.alert('Error', 'Authentication token is missing. Please log in again.');
      router.replace('/OTP');
      return;
    }

    // Basic validation
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter your full name');
      return;
    }

    // Validate license number format
    const formattedLicense = validateLicenseNumber(licenseNumber);
    if (!formattedLicense) {
      Alert.alert('Validation Error', 'License number format is invalid. Use format: ABC-123456-7');
      return;
    }

    // Validate license expiry date
    if (!licenseExpiry.trim()) {
      Alert.alert('Validation Error', 'Please enter your license expiry date');
      return;
    }

    // Check if license expiry date is in the future
    const expiryDate = new Date(licenseExpiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set time to midnight for accurate comparison
    
    if (expiryDate <= today) {
      Alert.alert('Validation Error', 'License expiry date must be in the future');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('full_name', name);
      formData.append('cnic', cnic);
      formData.append('age', age);
      formData.append('phone_number', phone);
      formData.append('driving_license', formattedLicense);
      formData.append('license_expiry', licenseExpiry);
      formData.append('city', city);
      
      // Include current location if available
      if (location) {
        formData.append('current_latitude', location.latitude.toString());
        formData.append('current_longitude', location.longitude.toString());
      }
      
      if (profileImage) {
        // Check if it's a new image or existing URL
        if (!profileImage.startsWith('http')) {
          const filename = profileImage.split('/').pop() ?? 'profile.jpg';
          const ext = filename.includes('.') ? filename.split('.').pop()! : 'jpg';
          const type = `image/${ext}`;
          formData.append('dp', {
            uri: profileImage,
            name: filename,
            type,
          } as any);
        }
      }
      
      // Updated API endpoint from /user-profile/ to /driver-profile/
      const response = await api.put('/driver-profile/', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      
      console.log('Profile save response:', response.data);
      Alert.alert('Success', 'Profile saved successfully');
      
      // Navigate to GrantLocation in tabs folder
      router.push('/(tabs)/GrantLocation');
    } catch (err: any) {
      console.error('Error saving profile:', err);
      const message = err.response?.data?.message || err.response?.data?.error || 'Failed to save profile';
      Alert.alert('Error', message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <BackgroundOne
          imageSource={
            <TouchableOpacity onPress={handleIconPress} style={styles.profileImageContainer}>
              {profileImage ? (
                <Image 
                  source={{ uri: profileImage }} 
                  style={styles.profileImage} 
                  resizeMode="cover"
                />
              ) : (
                <>
                  <Ionicons name="person-circle-outline" size={120} color="white" />
                  <View style={styles.cameraIconContainer}>
                    <Ionicons name="camera" size={24} color="white" />
                  </View>
                </>
              )}
            </TouchableOpacity>
          }
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <InputButton placeholder="Full Name" value={name} onChangeText={setName} />
            <InputButton
              placeholder="CNIC"
              value={cnic}
              onChangeText={onChangeCNIC}
              keyboardType="numeric"
              maxLength={15} // Format 12345-1234567-1
            />
            <InputButton placeholder="Age" value={age} onChangeText={setAge} keyboardType="numeric" />
            <InputButton
              placeholder="Phone Number"
              value={phone}
              onChangeText={onChangePhone}
              keyboardType="phone-pad"
            />
            <InputButton placeholder="City" value={city} onChangeText={setCity} />
            <InputButton
              placeholder="License Number (ABC-123456-7)"
              value={licenseNumber}
              onChangeText={onChangeLicenseNumber}
            />
            <InputButton
              placeholder="License Expiry (YYYY-MM-DD)"
              value={licenseExpiry}
              onChangeText={onChangeLicenseExpiry}
              keyboardType="numeric"
              maxLength={10} // Format YYYY-MM-DD
            />
            
            <View style={{ marginTop: 40 }}>
              {saving ? (
                <View style={styles.savingContainer}>
                  <ActivityIndicator size="small" color="white" />
                  <Text style={styles.savingText}>Saving...</Text>
                </View>
              ) : (
                <MyButton title="Save Profile" onPress={handleSaveProfile} />
              )}
            </View>
          </ScrollView>
        </BackgroundOne>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
};

export default DriverProfile;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: Colors.primary,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    alignItems: 'center',
    paddingTop: 0,
    paddingBottom: 200,
    gap: 2,
  },
  profileImageContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 75,
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 5,
    right: 3,
    backgroundColor: Colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    elevation: 3, // for Android shadow
    shadowColor: '#000', // for iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  savingContainer: {
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  savingText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 10,
  },
});