from django.db import models
from django.utils.translation import gettext_lazy as _
import math

# Create your models here.

class Map(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name

    class Meta:
        app_label = "loc_info"
        db_table = "maps"
        
class Building(models.Model):
    
    site_map = models.ForeignKey(Map, on_delete=models.CASCADE, related_name='buildings', null=True)
    name = models.CharField(max_length=100, null=False)
    model_file = models.FileField(upload_to='3d_models/', null=True, blank=True)

    def __str__(self):
        return self.name
    
    class Meta:
        app_label = 'loc_info'
        db_table = 'buildings'

class Floor(models.Model):

    building = models.ForeignKey(Building, on_delete=models.CASCADE)
    floor_number = models.IntegerField(null=False)
    elevation_start = models.DecimalField(max_digits=15, decimal_places=5)
    elevation_end = models.DecimalField(max_digits=15, decimal_places=5)
    model_file = models.FileField(upload_to='3d_models/floors/', null=True, blank=True)

    def __str__(self):
        return f"Floor: {self.floor_number}"
    
    class Meta:
        app_label = 'loc_info'
        db_table = 'floors'
        ordering = ['elevation_start']

class LocNode(models.Model):
    class NodeType(models.TextChoices):
        room = "RM", _("Room")
        hallway = "HW", _("Hallway")
        stairs = "ST", _("Stairs")
        elevators = "EL", _("Elevator")
        kiosk = "KK", _("Kiosk")
        auxiliary = "AN", _("Auxiliary Node")

    floor = models.ForeignKey('Floor', on_delete=models.CASCADE)
    location_desc = models.TextField(null=True, blank=True)
    
    display_name = models.CharField(max_length=100, null=True, blank=True)
    ui_icon = models.CharField(max_length=50, null=True, blank=True)
    
    node_type = models.CharField(max_length=2, choices=NodeType, default=NodeType.room)
    x_pos = models.DecimalField(max_digits=15, decimal_places=5)
    y_pos = models.DecimalField(max_digits=15, decimal_places=5)
    z_pos = models.DecimalField(max_digits=15, decimal_places=5)

    stair_group = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return f"{self.display_name or self.location_desc} ({self.node_type})"
    
    class Meta:
        app_label = "loc_info"
        db_table = "location_nodes"

class NodeEdge(models.Model):

    node_a = models.ForeignKey(LocNode, on_delete=models.CASCADE, related_name="edges_from")
    node_b = models.ForeignKey(LocNode, on_delete=models.CASCADE, related_name="edges_to")
    distance = models.DecimalField(max_digits=10, decimal_places=2)
    is_accessible = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        a = self.node_a
        b = self.node_b
        self.distance = math.sqrt(
            (float(a.x_pos) - float(b.x_pos))**2 +
            (float(a.y_pos) - float(b.y_pos))**2 +
            (float(a.z_pos) - float(b.z_pos))**2
        )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.node_a} & {self.node_b}"
    
    class Meta:
        app_label = "loc_info"
        db_table = "node_edges"

class NavBarrier(models.Model):
    floor = models.ForeignKey(
        'Floor', 
        on_delete=models.CASCADE, 
        related_name='barriers'
    )
    
    # Start Point Coordinates
    start_x = models.DecimalField(max_digits=10, decimal_places=5)
    start_y = models.DecimalField(max_digits=10, decimal_places=5)
    start_z = models.DecimalField(max_digits=10, decimal_places=5)
    
    # End Point Coordinates
    end_x = models.DecimalField(max_digits=10, decimal_places=5)
    end_y = models.DecimalField(max_digits=10, decimal_places=5)
    end_z = models.DecimalField(max_digits=10, decimal_places=5)
    
    # Optional metadata for the Admin dashboard
    label = models.CharField(max_length=100, blank=True, help_text="e.g., 'West Wing Wall'")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        app_label = "loc_info"
        db_table = "nav_barriers"
        verbose_name = "Navigation Barrier"
        verbose_name_plural = "Navigation Barriers"

    def __str__(self):
        return f"Barrier {self.id} on {self.floor}"