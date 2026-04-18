from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import LocNode, NodeEdge
import logging

logger = logging.getLogger(__name__)

@receiver(post_save, sender=LocNode)
def auto_link_grouped_stairs(sender, instance, created, **kwargs):
    # Log that the signal started
    print(f"DEBUG: Signal triggered for node {instance.id} (Type: {instance.node_type}, Group: {instance.stair_group})")

    if instance.node_type == 'ST' and instance.stair_group:
        matching_stairs = LocNode.objects.filter(
            node_type='ST',
            stair_group=instance.stair_group
        ).exclude(id=instance.id)

        print(f"DEBUG: Found {matching_stairs.count()} potential partners")

        for stair in matching_stairs:
            # More specific check: Does A -> B or B -> A exist?
            edge_exists = NodeEdge.objects.filter(
                node_a=instance, node_b=stair
            ).exists() or NodeEdge.objects.filter(
                node_a=stair, node_b=instance
            ).exists()

            if not edge_exists:
                print(f"DEBUG: Creating link between {instance.id} and {stair.id}")
                NodeEdge.objects.create(node_a=instance, node_b=stair, distance=10.0, is_accessible=True)
                NodeEdge.objects.create(node_a=stair, node_b=instance, distance=10.0, is_accessible=True)
            else:
                print(f"DEBUG: Edge already exists between {instance.id} and {stair.id}")