from django.db import models
from loc_info.models import LocNode, Map

# Create your models here.

class Kiosk(models.Model):
    node = models.OneToOneField(LocNode, on_delete=models.CASCADE)
    assigned_map = models.ForeignKey(Map, on_delete=models.SET_NULL, null=True)
    kiosk_name = models.CharField(max_length=50)
    mac_address = models.CharField(max_length=17, unique=True)
    is_active = models.BooleanField(default=True)
    last_ping = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.kiosk_name
    
    class Meta:
        app_label = "kiosk"
        db_table = "kiosks"