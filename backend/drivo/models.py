from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.db import models
from django.utils import timezone
import datetime
from django.core.validators import RegexValidator, MinValueValidator, MaxValueValidator
from .managers import CustomUserManager

phone_validator = RegexValidator(regex=r'^\+?\d{10,15}$', message="Enter a valid phone number")

class User(AbstractUser):
    username = None 
    email = models.EmailField(unique=True)
    is_driver = models.BooleanField(default=False)
    is_client = models.BooleanField(default=False)
    
    # Use the custom manager
    objects = CustomUserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []
    
    def __str__(self):
        return self.email

class DriverProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='driver_profile')
    full_name = models.CharField(max_length=100, blank=True, null=True)
    cnic = models.CharField(max_length=15, blank=True, null=True)
    age = models.IntegerField(blank=True, null=True)
    driving_license = models.CharField(max_length=50, blank=True, null=True)
    license_expiry = models.DateField(blank=True, null=True)
    phone_number = models.CharField(validators=[phone_validator], max_length=15, blank=True, null=True)
    city = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, default='pending', choices=[
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('available', 'Available'),
        ('offline', 'Offline'),
        ('on_ride', 'On Ride')
    ])
    # Updated with default image
    dp = models.ImageField(upload_to='profile_pics/', null=True, blank=True, default='profile_pics/default_driver.png')
    # Updated location fields with proper precision
    current_latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    current_longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    last_location_update = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.full_name or f"Driver ({self.user.email})"

class ClientProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='client_profile')
    full_name = models.CharField(max_length=100, blank=True, null=True)
    cnic = models.CharField(max_length=15, blank=True, null=True)
    age = models.IntegerField(blank=True, null=True)
    phone_number = models.CharField(validators=[phone_validator], max_length=15, blank=True, null=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    # Updated with default image
    dp = models.ImageField(upload_to='profile_pics/', null=True, blank=True, default='profile_pics/default_client.png')
    # Updated location fields with proper precision
    latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    last_location_update = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.full_name or f"Client ({self.user.email})"

class Ride(models.Model):
    client = models.ForeignKey(ClientProfile, on_delete=models.CASCADE, related_name='rides')
    driver = models.ForeignKey(DriverProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='rides')
    pickup_location = models.CharField(max_length=255)
    dropoff_location = models.CharField(max_length=255)
    
    # Location fields with proper precision
    pickup_latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    pickup_longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    dropoff_latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    dropoff_longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    
    scheduled_datetime = models.DateTimeField(null=True, blank=True)
    vehicle_type = models.CharField(max_length=50)
    fuel_type = models.CharField(
        max_length=20, 
        choices=[
            ('petrol', 'Petrol'),
            ('diesel', 'Diesel'),
            ('cng', 'CNG'),
            ('electric', 'Electric'),
            ('hybrid', 'Hybrid')
        ], 
        default='petrol'
    )
    trip_type = models.CharField(
        max_length=20, 
        choices=[
            ('one-way', 'One Way'),
            ('round-trip', 'Round Trip')
        ]
    )
    fare = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    status = models.CharField(
        max_length=20, 
        default='requested',
        choices=[
            ('requested', 'Requested'),
            ('accepted', 'Accepted'),
            ('started', 'Started'),
            ('completed', 'Completed'),
            ('cancelled', 'Cancelled')
        ]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Ride {self.id} - {self.pickup_location} to {self.dropoff_location}"
    
    class Meta:
        ordering = ['-created_at']

class Payment(models.Model):
    ride = models.ForeignKey(Ride, on_delete=models.CASCADE, related_name='payments')
    client = models.ForeignKey(ClientProfile, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    method = models.CharField(max_length=20, choices=[
        ('JazzCash', 'JazzCash'),
        ('EasyPaisa', 'EasyPaisa'),
        ('Bank Transfer', 'Bank Transfer'),
        ('Cash', 'Cash')
    ])
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded')
    ], default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Payment {self.id} - {self.amount} PKR"
    
    class Meta:
        ordering = ['-created_at']

class Review(models.Model):
    ride = models.ForeignKey(Ride, on_delete=models.CASCADE, null=True, blank=True, related_name='reviews')
    client = models.ForeignKey(ClientProfile, on_delete=models.CASCADE, related_name='reviews')
    driver = models.ForeignKey(DriverProfile, on_delete=models.CASCADE, related_name='reviews')
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Review by {self.client.user.email} for {self.driver.user.email}"
    
    class Meta:
        ordering = ['-created_at']
        # Ensure a client can only review a driver once per ride
        unique_together = ('ride', 'client', 'driver')
class EmailOTP(models.Model):
    email = models.EmailField()
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)
    
    def is_expired(self):
        # OTP expires after 5 minutes
        from django.utils import timezone
        return timezone.now() > self.created_at + timezone.timedelta(minutes=5)
    
    def __str__(self):
        return f"OTP for {self.email} - {'Used' if self.is_used else 'Active'}"
# Additional models for new functionality
class NotificationPreference(models.Model):
    """
    Model to store user notification preferences
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='notification_preferences')
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)
    ride_updates = models.BooleanField(default=True)
    promotions = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Notification preferences for {self.user.email}"

class PushNotificationToken(models.Model):
    """
    Model to store user device tokens for push notifications
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='push_tokens')
    token = models.CharField(max_length=255, unique=True)  # Token should be unique
    device_type = models.CharField(max_length=50, default='unknown')
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    
    def __str__(self):
        return f"Push token for {self.user.email} ({self.device_type})"

class RideRequest(models.Model):
    """
    Model to track ride requests made by clients
    """
    client = models.ForeignKey(ClientProfile, on_delete=models.CASCADE, related_name='ride_requests')
    pickup_location = models.CharField(max_length=255)
    dropoff_location = models.CharField(max_length=255)
    pickup_latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    pickup_longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    dropoff_latitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    dropoff_longitude = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)
    scheduled_datetime = models.DateTimeField(null=True, blank=True)
    vehicle_type = models.CharField(max_length=50)
    fuel_type = models.CharField(
        max_length=20, 
        choices=[
            ('petrol', 'Petrol'),
            ('diesel', 'Diesel'),
            ('cng', 'CNG'),
            ('electric', 'Electric'),
            ('hybrid', 'Hybrid')
        ], 
        default='petrol'
    )
    trip_type = models.CharField(
        max_length=20, 
        choices=[
            ('one-way', 'One Way'),
            ('round-trip', 'Round Trip')
        ]
    )
    estimated_fare = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    status = models.CharField(
        max_length=20, 
        default='pending',
        choices=[
            ('pending', 'Pending'),
            ('accepted', 'Accepted'),
            ('rejected', 'Rejected'),
            ('cancelled', 'Cancelled')
        ]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Ride Request {self.id} by {self.client.user.email}"
    
    class Meta:
        ordering = ['-created_at']

class Cancellation(models.Model):
    """
    Model to track ride cancellations and associated fees
    """
    ride = models.ForeignKey(Ride, on_delete=models.CASCADE, related_name='cancellations')
    cancelled_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='cancellations')
    cancellation_reason = models.TextField(blank=True, null=True)
    cancellation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Cancellation for Ride {self.ride.id} by {self.cancelled_by.email}"
    
    class Meta:
        ordering = ['-created_at']

class Earning(models.Model):
    """
    Model to track driver earnings
    """
    driver = models.ForeignKey(DriverProfile, on_delete=models.CASCADE, related_name='earnings')
    ride = models.ForeignKey(Ride, on_delete=models.CASCADE, related_name='earnings')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    commission = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    net_amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(
        max_length=20, 
        choices=[
            ('pending', 'Pending'),
            ('paid', 'Paid'),
            ('failed', 'Failed')
        ], 
        default='pending'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    
    def __str__(self):
        return f"Earning of {self.amount} for {self.driver.user.email}"
    
    class Meta:
        ordering = ['-created_at']