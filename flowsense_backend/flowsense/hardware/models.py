from django.db import models
from django.utils.translation import gettext_lazy as _

class SnifferNode(models.Model):
    class Status(models.TextChoices):
        ONLINE = "ON", _("Online")
        OFFLINE = "OF", _("Offline")
        WARN = "WN", _("Warning")

    # OneToOne ensures only one ESP32 sniffer is assigned per room/node
    location_node = models.OneToOneField(
        'loc_info.LocNode', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name="sniffer"
    )
    name = models.CharField(max_length=50) # e.g., "Node GF-A"
    mac_address = models.CharField(max_length=17, unique=True)
    status = models.CharField(max_length=2, choices=Status.choices, default=Status.OFFLINE)
    uptime_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    last_ping = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.name
        
    class Meta:
        app_label = "hardware"
        db_table = "sniffer_nodes"