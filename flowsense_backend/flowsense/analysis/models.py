from django.db import models
from loc_info.models import LocNode

# Create your models here.

class CrowdDensity(models.Model):
    node = models.ForeignKey(LocNode, on_delete=models.CASCADE)
    device_count = models.IntegerField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.node} - {self.device_count} devices @ {self.timestamp}"

    class Meta:
        app_label = "analysis"
        db_table = "crowd_density"

'''
CREATE TABLE crowd_density (
	id INT PRIMARY KEY AUTO_INCREMENT,
	node_id INT,
	device_count INT,
	timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (node_id) REFERENCES location_nodes(id)
);
'''