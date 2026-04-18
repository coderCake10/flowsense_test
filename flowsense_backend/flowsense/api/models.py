from django.db import models

class SystemSetting(models.Model):
    # Using the key as the primary key since they will be unique lookups (e.g., 'high_congestion_threshold')
    setting_key = models.CharField(max_length=100, primary_key=True)
    setting_value = models.TextField()
    description = models.CharField(max_length=255, null=True, blank=True)

    def __str__(self):
        return self.setting_key
        
    class Meta:
        app_label = "api"
        db_table = "system_settings"