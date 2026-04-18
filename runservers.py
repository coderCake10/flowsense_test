import subprocess

def start_dev_servers():
    print("Booting up FlowSense development servers...")
    
    # 1. Define your exact paths here using raw strings (r"")
    # This prevents Python from misreading \Users as a special character.
    path_back = r"C:\Users\65842\Documents\Programming\School Projects\flowsense\flowsense_backend\flowsense"
    
    # Update these two paths to point to your actual admin and kiosk folders
    path_admin = r"C:\Users\65842\Documents\Programming\School Projects\flowsense\flowsense_frontend\flowsense-fixed\admin-dashboard" 
    path_kiosk = r"C:\Users\65842\Documents\Programming\School Projects\flowsense\flowsense_frontend\flowsense-fixed\kiosk" 

    # 2. Use the -d flag to natively set the starting directory for each tab.
    # This completely eliminates the need for 'cd' and prevents quote-stripping errors.
    terminal_command = (
        f'wt '
        f'new-tab --title "Backend" -d "{path_back}" cmd /k "python manage.py runserver" ; '
        f'new-tab --title "Admin UI" -d "{path_admin}" cmd /k "npm start" ; '
        f'new-tab --title "Kiosk UI" -d "{path_kiosk}" cmd /k "npm start"'
    )

    try:
        subprocess.run(terminal_command, shell=True)
    except Exception as e:
        print(f"Failed to start servers. Error: {e}")

if __name__ == "__main__":
    start_dev_servers()