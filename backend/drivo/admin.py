from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django import forms
from decimal import Decimal
from django.utils.html import format_html
from .models import (
    User, DriverProfile, ClientProfile, Ride, Payment, Review, 
    EmailOTP, NotificationPreference, PushNotificationToken, RideRequest,
    Cancellation, Earning
)

# Custom form for ClientProfile to handle DecimalField properly
class ClientProfileAdminForm(forms.ModelForm):
    class Meta:
        model = ClientProfile
        fields = '__all__'
    
    def clean_latitude(self):
        latitude = self.cleaned_data.get('latitude')
        if latitude is not None:
            try:
                # Convert to string first, then to Decimal to ensure proper handling
                if isinstance(latitude, str):
                    latitude = Decimal(latitude)
                else:
                    latitude = Decimal(str(latitude))
                # Round to 8 decimal places to match our model precision
                latitude = round(latitude, 8)
                print(f"Cleaned latitude: {latitude} (type: {type(latitude)})")
            except Exception as e:
                print(f"Error cleaning latitude: {e}")
                raise forms.ValidationError(f"Invalid latitude value: {e}")
        return latitude
    
    def clean_longitude(self):
        longitude = self.cleaned_data.get('longitude')
        if longitude is not None:
            try:
                # Convert to string first, then to Decimal to ensure proper handling
                if isinstance(longitude, str):
                    longitude = Decimal(longitude)
                else:
                    longitude = Decimal(str(longitude))
                # Round to 8 decimal places to match our model precision
                longitude = round(longitude, 8)
                print(f"Cleaned longitude: {longitude} (type: {type(longitude)})")
            except Exception as e:
                print(f"Error cleaning longitude: {e}")
                raise forms.ValidationError(f"Invalid longitude value: {e}")
        return longitude

# Custom form for DriverProfile to handle DecimalField properly
class DriverProfileAdminForm(forms.ModelForm):
    class Meta:
        model = DriverProfile
        fields = '__all__'
    
    def clean_current_latitude(self):
        latitude = self.cleaned_data.get('current_latitude')
        if latitude is not None:
            try:
                if isinstance(latitude, str):
                    latitude = Decimal(latitude)
                else:
                    latitude = Decimal(str(latitude))
                latitude = round(latitude, 8)
                print(f"Cleaned current_latitude: {latitude} (type: {type(latitude)})")
            except Exception as e:
                print(f"Error cleaning current_latitude: {e}")
                raise forms.ValidationError(f"Invalid latitude value: {e}")
        return latitude
    
    def clean_current_longitude(self):
        longitude = self.cleaned_data.get('current_longitude')
        if longitude is not None:
            try:
                if isinstance(longitude, str):
                    longitude = Decimal(longitude)
                else:
                    longitude = Decimal(str(longitude))
                longitude = round(longitude, 8)
                print(f"Cleaned current_longitude: {longitude} (type: {type(longitude)})")
            except Exception as e:
                print(f"Error cleaning current_longitude: {e}")
                raise forms.ValidationError(f"Invalid longitude value: {e}")
        return longitude

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('email', 'is_driver', 'is_client', 'is_active', 'date_joined')
    list_filter = ('is_driver', 'is_client', 'is_active', 'date_joined')
    search_fields = ('email',)
    ordering = ('email',)
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Permissions', {'fields': ('is_driver', 'is_client', 'is_active', 'is_staff', 'is_superuser')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'is_driver', 'is_client', 'is_active')
        }),
    )

@admin.register(DriverProfile)
class DriverProfileAdmin(admin.ModelAdmin):
    form = DriverProfileAdminForm  # Use custom form
    list_display = ('user', 'full_name', 'city', 'status', 'phone_number', 'license_expiry')
    list_filter = ('status', 'city')
    search_fields = ('user__email', 'full_name', 'phone_number', 'driving_license')
    readonly_fields = ('last_location_update',)
    
    fieldsets = (
        ('Basic Information', {'fields': ('user', 'full_name', 'age', 'cnic', 'phone_number', 'city', 'dp')}),
        ('Driver Details', {'fields': ('driving_license', 'license_expiry', 'status')}),
        ('Location Information', {'fields': ('current_latitude', 'current_longitude', 'last_location_update')}),
    )
    
    actions = ['approve_drivers', 'reject_drivers']
    
    def save_model(self, request, obj, form, change):
        print(f"=== DRIVER PROFILE SAVE DEBUG ===")
        print(f"Form data: {form.cleaned_data}")
        print(f"current_latitude: {form.cleaned_data.get('current_latitude')} (type: {type(form.cleaned_data.get('current_latitude'))})")
        print(f"current_longitude: {form.cleaned_data.get('current_longitude')} (type: {type(form.cleaned_data.get('current_longitude'))})")
        
        super().save_model(request, obj, form, change)
        
        # Refresh from DB to check what was actually saved
        obj.refresh_from_db()
        print(f"Saved current_latitude: {obj.current_latitude} (type: {type(obj.current_latitude)})")
        print(f"Saved current_longitude: {obj.current_longitude} (type: {type(obj.current_longitude)})")
    
    def approve_drivers(self, request, queryset):
        queryset.update(status='approved')
        self.message_user(request, f"{queryset.count()} drivers have been approved.")
    approve_drivers.short_description = "Approve selected drivers"
    
    def reject_drivers(self, request, queryset):
        queryset.update(status='rejected')
        self.message_user(request, f"{queryset.count()} drivers have been rejected.")
    reject_drivers.short_description = "Reject selected drivers"

@admin.register(ClientProfile)
class ClientProfileAdmin(admin.ModelAdmin):
    form = ClientProfileAdminForm  # Use custom form
    list_display = ('user', 'full_name', 'cnic', 'age', 'phone_number', 'address', 'display_dp', 'display_location')
    search_fields = ('user__email', 'full_name', 'cnic', 'phone_number', 'address')
    readonly_fields = ('last_location_update',)
    
    fieldsets = (
        ('Basic Information', {'fields': ('user', 'full_name', 'age', 'cnic', 'phone_number', 'address', 'dp')}),
        ('Location Information', {'fields': ('latitude', 'longitude', 'last_location_update')}),
    )
    
    def display_dp(self, obj):
        if obj.dp:
            return format_html('<img src="{}" width="50" height="50" style="border-radius: 50%;" />', obj.dp.url)
        return "No Image"
    display_dp.short_description = 'Profile Picture'
    
    def display_location(self, obj):
        if obj.latitude and obj.longitude:
            return f"{obj.latitude}, {obj.longitude}"
        return "No Location"
    display_location.short_description = 'Location'
    
    def save_model(self, request, obj, form, change):
        print(f"=== CLIENT PROFILE SAVE DEBUG ===")
        print(f"Form data: {form.cleaned_data}")
        print(f"latitude: {form.cleaned_data.get('latitude')} (type: {type(form.cleaned_data.get('latitude'))})")
        print(f"longitude: {form.cleaned_data.get('longitude')} (type: {type(form.cleaned_data.get('longitude'))})")
        
        super().save_model(request, obj, form, change)
        
        # Refresh from DB to check what was actually saved
        obj.refresh_from_db()
        print(f"Saved latitude: {obj.latitude} (type: {type(obj.latitude)})")
        print(f"Saved longitude: {obj.longitude} (type: {type(obj.longitude)})")

@admin.register(Ride)
class RideAdmin(admin.ModelAdmin):
    list_display = ('id', 'client', 'driver', 'status', 'pickup_location', 'dropoff_location', 'vehicle_type', 'created_at')
    list_filter = ('status', 'vehicle_type', 'fuel_type', 'trip_type', 'created_at')
    search_fields = ('pickup_location', 'dropoff_location', 'client__user__email', 'driver__user__email')
    readonly_fields = ('created_at', 'updated_at')
    
    fieldsets = (
        ('Ride Details', {'fields': ('client', 'driver', 'status', 'created_at', 'updated_at')}),
        ('Locations', {'fields': ('pickup_location', 'dropoff_location', 
                                  'pickup_latitude', 'pickup_longitude',
                                  'dropoff_latitude', 'dropoff_longitude')}),
        ('Ride Options', {'fields': ('scheduled_datetime', 'vehicle_type', 'fuel_type', 'trip_type', 'fare')}),
    )
    
    actions = ['complete_rides', 'cancel_rides']
    
    def complete_rides(self, request, queryset):
        queryset.update(status='completed')
        self.message_user(request, f"{queryset.count()} rides have been marked as completed.")
    complete_rides.short_description = "Mark selected rides as completed"
    
    def cancel_rides(self, request, queryset):
        queryset.update(status='cancelled')
        self.message_user(request, f"{queryset.count()} rides have been cancelled.")
    cancel_rides.short_description = "Cancel selected rides"

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'ride', 'client', 'amount', 'method', 'status', 'created_at')
    list_filter = ('method', 'status', 'created_at')
    search_fields = ('ride__id', 'client__user__email')
    readonly_fields = ('created_at', 'updated_at')
    
    actions = ['mark_as_paid', 'mark_as_failed']
    
    def mark_as_paid(self, request, queryset):
        queryset.update(status='paid')
        self.message_user(request, f"{queryset.count()} payments have been marked as paid.")
    mark_as_paid.short_description = "Mark selected payments as paid"
    
    def mark_as_failed(self, request, queryset):
        queryset.update(status='failed')
        self.message_user(request, f"{queryset.count()} payments have been marked as failed.")
    mark_as_failed.short_description = "Mark selected payments as failed"

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'ride', 'client', 'driver', 'rating', 'created_at')
    list_filter = ('rating', 'created_at')
    search_fields = ('client__user__email', 'driver__user__email', 'comment')
    readonly_fields = ('created_at',)
    
    actions = ['export_reviews']
    
    def export_reviews(self, request, queryset):
        import csv
        from django.http import HttpResponse
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="reviews.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['ID', 'Client', 'Driver', 'Rating', 'Comment', 'Created At'])
        
        for review in queryset:
            writer.writerow([
                review.id,
                review.client.user.email,
                review.driver.user.email,
                review.rating,
                review.comment,
                review.created_at.strftime('%Y-%m-%d %H:%M:%S')
            ])
        
        return response
    export_reviews.short_description = "Export selected reviews to CSV"

@admin.register(EmailOTP)
class EmailOTPAdmin(admin.ModelAdmin):
    list_display = ('email', 'otp', 'is_used', 'created_at')
    list_filter = ('is_used', 'created_at')
    search_fields = ('email',)
    readonly_fields = ('created_at',)
    
    actions = ['mark_as_used', 'delete_expired']
    
    def mark_as_used(self, request, queryset):
        queryset.update(is_used=True)
        self.message_user(request, f"{queryset.count()} OTPs have been marked as used.")
    mark_as_used.short_description = "Mark selected OTPs as used"
    
    def delete_expired(self, request, queryset):
        from django.utils import timezone
        from datetime import timedelta
        expired_threshold = timezone.now() - timedelta(minutes=5)
        expired_otps = queryset.filter(created_at__lt=expired_threshold)
        count = expired_otps.count()
        expired_otps.delete()
        self.message_user(request, f"{count} expired OTPs have been deleted.")
    delete_expired.short_description = "Delete expired OTPs"

@admin.register(NotificationPreference)
class NotificationPreferenceAdmin(admin.ModelAdmin):
    list_display = ('user', 'email_notifications', 'push_notifications', 'sms_notifications', 'ride_updates', 'promotions')
    list_filter = ('email_notifications', 'push_notifications', 'sms_notifications', 'ride_updates', 'promotions')
    search_fields = ('user__email',)
    readonly_fields = ('created_at', 'updated_at')

@admin.register(PushNotificationToken)
class PushNotificationTokenAdmin(admin.ModelAdmin):
    list_display = ('user', 'device_type', 'is_active', 'created_at')
    list_filter = ('device_type', 'is_active', 'created_at')
    search_fields = ('user__email', 'token')
    readonly_fields = ('created_at',)
    
    actions = ['activate_tokens', 'deactivate_tokens']
    
    def activate_tokens(self, request, queryset):
        queryset.update(is_active=True)
        self.message_user(request, f"{queryset.count()} tokens have been activated.")
    activate_tokens.short_description = "Activate selected tokens"
    
    def deactivate_tokens(self, request, queryset):
        queryset.update(is_active=False)
        self.message_user(request, f"{queryset.count()} tokens have been deactivated.")
    deactivate_tokens.short_description = "Deactivate selected tokens"

@admin.register(RideRequest)
class RideRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'client', 'pickup_location', 'dropoff_location', 'status', 'vehicle_type', 'created_at')
    list_filter = ('status', 'vehicle_type', 'fuel_type', 'trip_type', 'created_at')
    search_fields = ('pickup_location', 'dropoff_location', 'client__user__email')
    readonly_fields = ('created_at', 'updated_at')
    
    fieldsets = (
        ('Request Details', {'fields': ('client', 'status', 'created_at', 'updated_at')}),
        ('Locations', {'fields': ('pickup_location', 'dropoff_location', 
                                  'pickup_latitude', 'pickup_longitude',
                                  'dropoff_latitude', 'dropoff_longitude')}),
        ('Ride Options', {'fields': ('scheduled_datetime', 'vehicle_type', 'fuel_type', 'trip_type', 'estimated_fare')}),
    )
    
    actions = ['accept_requests', 'reject_requests']
    
    def accept_requests(self, request, queryset):
        queryset.update(status='accepted')
        self.message_user(request, f"{queryset.count()} ride requests have been accepted.")
    accept_requests.short_description = "Accept selected ride requests"
    
    def reject_requests(self, request, queryset):
        queryset.update(status='rejected')
        self.message_user(request, f"{queryset.count()} ride requests have been rejected.")
    reject_requests.short_description = "Reject selected ride requests"

@admin.register(Cancellation)
class CancellationAdmin(admin.ModelAdmin):
    list_display = ('id', 'ride', 'cancelled_by', 'cancellation_fee', 'refund_amount', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('ride__id', 'cancelled_by__email')
    readonly_fields = ('created_at',)
    
    fieldsets = (
        ('Cancellation Details', {'fields': ('ride', 'cancelled_by', 'created_at')}),
        ('Financial Information', {'fields': ('cancellation_fee', 'refund_amount')}),
        ('Reason', {'fields': ('cancellation_reason',)}),
    )

@admin.register(Earning)
class EarningAdmin(admin.ModelAdmin):
    list_display = ('id', 'driver', 'ride', 'amount', 'net_amount', 'payment_status', 'created_at')
    list_filter = ('payment_status', 'created_at')
    search_fields = ('driver__user__email', 'ride__id')
    readonly_fields = ('created_at', 'paid_at')
    
    fieldsets = (
        ('Earning Details', {'fields': ('driver', 'ride', 'created_at', 'paid_at')}),
        ('Financial Information', {'fields': ('amount', 'commission', 'net_amount', 'payment_status')}),
    )
    
    actions = ['mark_as_paid']
    
    def mark_as_paid(self, request, queryset):
        from django.utils import timezone
        queryset.update(payment_status='paid', paid_at=timezone.now())
        self.message_user(request, f"{queryset.count()} earnings have been marked as paid.")
    mark_as_paid.short_description = "Mark selected earnings as paid"