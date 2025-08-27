from rest_framework import serializers
from .models import (
    User, DriverProfile, ClientProfile, Ride, Payment, Review, 
    NotificationPreference, PushNotificationToken, RideRequest, 
    Cancellation, Earning
)
from decimal import Decimal, InvalidOperation  # Added InvalidOperation import
import os
import re

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'is_client', 'is_driver', 'is_active', 'date_joined']
        read_only_fields = ['id', 'is_active', 'date_joined']

class PhoneNumberField(serializers.CharField):
    """Custom phone number field that formats and validates phone numbers"""
    
    def to_internal_value(self, data):
        if not data:
            return ""
        
        # Remove all non-digit characters except +
        phone_number = re.sub(r'[^\d+]', '', str(data))
        
        # Handle Pakistani numbers specifically
        if phone_number.startswith('+92'):
            digits_only = phone_number[3:]
        elif phone_number.startswith('92'):
            digits_only = phone_number[2:]
        elif phone_number.startswith('0'):
            digits_only = phone_number[1:]
        else:
            digits_only = phone_number
        
        # Validate length (Pakistani mobile numbers are typically 10 digits after country code)
        if len(digits_only) < 10 or len(digits_only) > 11:
            raise serializers.ValidationError("Invalid Pakistani phone number format")
        
        # Return in standard format
        return f"+92{digits_only}"
    
    def to_representation(self, value):
        if not value:
            return ""
        return str(value)

class ClientProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    phone_number = PhoneNumberField(required=False, allow_blank=True)
    
    # Custom field to return full URL for profile image
    dp_url = serializers.SerializerMethodField()
    
    # Add fields for backward compatibility and field mapping
    name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    class Meta:
        model = ClientProfile
        fields = [
            'id', 'user', 'full_name', 'cnic', 'age', 'phone_number',
            'address', 'dp', 'latitude', 'longitude', 'last_location_update', 
            'dp_url', 'name', 'phone'
        ]
        read_only_fields = ['id', 'user', 'last_location_update']
    
    def get_dp_url(self, obj):
        request = self.context.get('request')
        dp = obj.dp
        
        if dp and hasattr(dp, 'name') and dp.name:
            dp_url = dp.url
            if dp_url:
                if dp_url.startswith('http'):
                    return dp_url
                if request:
                    return request.build_absolute_uri(dp_url)
                return dp_url
        return None
    
    def validate_age(self, value):
        if value is not None:
            if isinstance(value, str):
                try:
                    value = int(value)
                except (ValueError, TypeError):
                    raise serializers.ValidationError("Age must be a valid number")
            
            if value < 18 or value > 100:
                raise serializers.ValidationError("Age must be between 18 and 100")
        return value
    
    def validate_cnic(self, value):
        if value:
            # Remove hyphens for validation
            cnic_digits = re.sub(r'[^\d]', '', str(value))
            if len(cnic_digits) != 13:
                raise serializers.ValidationError("CNIC must be exactly 13 digits")
        return value
    
    def validate(self, data):
        # Handle field mapping from frontend
        if 'name' in data and data['name']:
            data['full_name'] = data['name']
        
        if 'phone' in data and data['phone']:
            data['phone_number'] = data['phone']
        
        # Handle coordinate validation
        if 'latitude' in data and data['latitude'] is not None:
            try:
                lat = Decimal(str(data['latitude']))
                if lat < -90 or lat > 90:
                    raise serializers.ValidationError("Invalid latitude value")
                data['latitude'] = lat
            except (InvalidOperation, TypeError, ValueError):
                raise serializers.ValidationError("Invalid latitude format")
        
        if 'longitude' in data and data['longitude'] is not None:
            try:
                lng = Decimal(str(data['longitude']))
                if lng < -180 or lng > 180:
                    raise serializers.ValidationError("Invalid longitude value")
                data['longitude'] = lng
            except (InvalidOperation, TypeError, ValueError):
                raise serializers.ValidationError("Invalid longitude format")
        
        return data

class DriverProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    phone_number = PhoneNumberField(required=False, allow_blank=True)
    
    # Custom field to return full URL for profile image
    dp_url = serializers.SerializerMethodField()
    
    class Meta:
        model = DriverProfile
        fields = [
            'id', 'user', 'full_name', 'cnic', 'age', 'driving_license',
            'license_expiry', 'phone_number', 'city', 'status', 'dp',
            'current_latitude', 'current_longitude', 'last_location_update', 'dp_url'
        ]
        read_only_fields = ['id', 'user', 'last_location_update']
    
    def get_dp_url(self, obj):
        request = self.context.get('request')
        dp = obj.dp
        
        if dp and hasattr(dp, 'name') and dp.name:
            dp_url = dp.url
            if dp_url:
                if dp_url.startswith('http'):
                    return dp_url
                if request:
                    return request.build_absolute_uri(dp_url)
                return dp_url
        return None
    
    def validate_age(self, value):
        if value is not None:
            if isinstance(value, str):
                try:
                    value = int(value)
                except (ValueError, TypeError):
                    raise serializers.ValidationError("Age must be a valid number")
            
            if value < 18 or value > 100:
                raise serializers.ValidationError("Age must be between 18 and 100")
        return value
    
    def validate_license_expiry(self, value):
        if value is not None:
            from datetime import date
            if value < date.today():
                raise serializers.ValidationError("License expiry date must be in the future")
        return value

class RideSerializer(serializers.ModelSerializer):
    client = ClientProfileSerializer(read_only=True)
    driver = DriverProfileSerializer(read_only=True)
    
    pickup_latitude = serializers.DecimalField(
        max_digits=12, 
        decimal_places=8,
        coerce_to_string=False,
        required=False,
        allow_null=True
    )
    pickup_longitude = serializers.DecimalField(
        max_digits=12, 
        decimal_places=8,
        coerce_to_string=False,
        required=False,
        allow_null=True
    )
    dropoff_latitude = serializers.DecimalField(
        max_digits=12, 
        decimal_places=8,
        coerce_to_string=False,
        required=False,
        allow_null=True
    )
    dropoff_longitude = serializers.DecimalField(
        max_digits=12, 
        decimal_places=8,
        coerce_to_string=False,
        required=False,
        allow_null=True
    )
    
    fuel_type = serializers.CharField(max_length=20, required=False, allow_null=True)
    trip_type = serializers.CharField(max_length=20, required=False)
    
    def validate_fuel_type(self, value):
        if value is None:
            return None
        value = value.lower()
        valid_choices = ['petrol', 'diesel', 'cng', 'electric', 'hybrid']
        if value not in valid_choices:
            raise serializers.ValidationError(f"Valid options are: {', '.join(valid_choices)}")
        return value
    
    def validate_trip_type(self, value):
        value = value.lower().replace('_', '-')
        if value == '1-way':
            value = 'one-way'
        elif value == '2-way':
            value = 'round-trip'
        
        valid_choices = ['one-way', 'round-trip']
        if value not in valid_choices:
            raise serializers.ValidationError(f"Valid options are: {', '.join(valid_choices)}")
        return value
    
    def validate(self, data):
        # Ensure coordinates are properly converted to Decimal if they exist
        coord_fields = ['pickup_latitude', 'pickup_longitude', 'dropoff_latitude', 'dropoff_longitude']
        for field in coord_fields:
            if field in data and data[field] is not None:
                data[field] = round(Decimal(str(data[field])), 8)
        
        # Validate that pickup and dropoff locations are different
        if 'pickup_location' in data and 'dropoff_location' in data:
            if data['pickup_location'].lower() == data['dropoff_location'].lower():
                raise serializers.ValidationError("Pickup and dropoff locations must be different")
        
        # Validate scheduled datetime is in the future
        if 'scheduled_datetime' in data and data['scheduled_datetime'] is not None:
            from datetime import datetime
            from django.utils import timezone
            if data['scheduled_datetime'] < timezone.now():
                raise serializers.ValidationError("Scheduled datetime must be in the future")
        
        return data
    
    class Meta:
        model = Ride
        fields = [
            'id', 'client', 'driver', 'pickup_location', 'dropoff_location',
            'pickup_latitude', 'pickup_longitude', 'dropoff_latitude', 'dropoff_longitude',
            'scheduled_datetime', 'vehicle_type', 'fuel_type', 'trip_type',
            'status', 'created_at', 'updated_at', 'fare'
        ]
        read_only_fields = ['id', 'client', 'driver', 'status', 'created_at', 'updated_at']

class PaymentSerializer(serializers.ModelSerializer):
    client = ClientProfileSerializer(read_only=True)
    
    class Meta:
        model = Payment
        fields = ['id', 'ride', 'client', 'amount', 'method', 'status', 'created_at', 'updated_at']
        read_only_fields = ['id', 'client', 'created_at', 'updated_at']
    
    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero")
        return value

class ReviewSerializer(serializers.ModelSerializer):
    client = ClientProfileSerializer(read_only=True)
    driver = DriverProfileSerializer(read_only=True)
    
    class Meta:
        model = Review
        fields = ['id', 'ride', 'client', 'driver', 'rating', 'comment', 'created_at']
        read_only_fields = ['id', 'client', 'driver', 'created_at']
    
    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5")
        return value

class RideRequestSerializer(serializers.ModelSerializer):
    client = ClientProfileSerializer(read_only=True)
    
    class Meta:
        model = RideRequest
        fields = [
            'id', 'client', 'pickup_location', 'dropoff_location',
            'pickup_latitude', 'pickup_longitude', 'dropoff_latitude', 'dropoff_longitude',
            'scheduled_datetime', 'vehicle_type', 'fuel_type', 'trip_type',
            'estimated_fare', 'status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'client', 'status', 'created_at', 'updated_at']
    
    def validate(self, data):
        # Ensure coordinates are properly converted to Decimal if they exist
        coord_fields = ['pickup_latitude', 'pickup_longitude', 'dropoff_latitude', 'dropoff_longitude']
        for field in coord_fields:
            if field in data and data[field] is not None:
                data[field] = round(Decimal(str(data[field])), 8)
        
        # Validate that pickup and dropoff locations are different
        if 'pickup_location' in data and 'dropoff_location' in data:
            if data['pickup_location'].lower() == data['dropoff_location'].lower():
                raise serializers.ValidationError("Pickup and dropoff locations must be different")
        
        # Validate scheduled datetime is in the future
        if 'scheduled_datetime' in data and data['scheduled_datetime'] is not None:
            from datetime import datetime
            from django.utils import timezone
            if data['scheduled_datetime'] < timezone.now():
                raise serializers.ValidationError("Scheduled datetime must be in the future")
        
        return data

class CancellationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cancellation
        fields = ['id', 'ride', 'cancelled_by', 'cancellation_reason', 'cancellation_fee', 'refund_amount', 'created_at']
        read_only_fields = ['id', 'cancelled_by', 'created_at']
    
    def validate_cancellation_fee(self, value):
        if value < 0:
            raise serializers.ValidationError("Cancellation fee cannot be negative")
        return value
    
    def validate_refund_amount(self, value):
        if value < 0:
            raise serializers.ValidationError("Refund amount cannot be negative")
        return value

class EarningSerializer(serializers.ModelSerializer):
    driver = DriverProfileSerializer(read_only=True)
    ride = RideSerializer(read_only=True)
    
    class Meta:
        model = Earning
        fields = [
            'id', 'driver', 'ride', 'amount', 'commission', 'net_amount',
            'payment_status', 'created_at', 'paid_at'
        ]
        read_only_fields = ['id', 'driver', 'ride', 'created_at', 'paid_at']
    
    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero")
        return value
    
    def validate_commission(self, value):
        if value < 0:
            raise serializers.ValidationError("Commission cannot be negative")
        return value
    
    def validate_net_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Net amount must be greater than zero")
        return value
    
    def validate(self, data):
        # Validate that net amount equals amount minus commission
        if 'amount' in data and 'commission' in data and 'net_amount' in data:
            calculated_net = data['amount'] - data['commission']
            if abs(calculated_net - data['net_amount']) > Decimal('0.01'):
                raise serializers.ValidationError("Net amount must equal amount minus commission")
        return data

class RideStatusUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating ride status"""
    class Meta:
        model = Ride
        fields = ['status']

class DriverEarningsSummarySerializer(serializers.Serializer):
    """Serializer for driver earnings summary"""
    total_earnings = serializers.DecimalField(max_digits=10, decimal_places=2)
    earnings_by_date = serializers.ListField(
        child=serializers.DictField(child=serializers.CharField())
    )
    recent_payments = PaymentSerializer(many=True, read_only=True)

class NotificationPreferenceSerializer(serializers.ModelSerializer):
    """Serializer for notification preferences"""
    class Meta:
        model = NotificationPreference
        fields = '__all__'

class PushNotificationTokenSerializer(serializers.ModelSerializer):
    """Serializer for push notification tokens"""
    class Meta:
        model = PushNotificationToken
        fields = '__all__'

class AdminDashboardStatsSerializer(serializers.Serializer):
    """Serializer for admin dashboard statistics"""
    total_users = serializers.IntegerField()
    total_drivers = serializers.IntegerField()
    total_clients = serializers.IntegerField()
    total_rides = serializers.IntegerField()
    completed_rides = serializers.IntegerField()
    total_earnings = serializers.DecimalField(max_digits=10, decimal_places=2)
    pending_drivers = serializers.IntegerField()

class AdminDriverApprovalSerializer(serializers.ModelSerializer):
    """Serializer for admin driver approval"""
    class Meta:
        model = DriverProfile
        fields = ['id', 'user', 'full_name', 'status']

class SystemHealthSerializer(serializers.Serializer):
    """Serializer for system health check"""
    status = serializers.CharField()
    database = serializers.CharField()
    version = serializers.CharField()
    environment = serializers.CharField()