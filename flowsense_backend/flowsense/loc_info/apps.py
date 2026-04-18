from django.apps import AppConfig

class LocInfoConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'loc_info'

    def ready(self):
        # This is the "Ignition Switch" for your signals
        import loc_info.signals