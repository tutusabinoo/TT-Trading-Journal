import firebase_admin
from firebase_admin import credentials
import os

service_account_filename = "serviceAccountKey.json"
current_search_path = os.getcwd()
found_path = None

for _ in range(4):
    test_path = os.path.join(current_search_path, service_account_filename)
    if os.path.exists(test_path):
        found_path = test_path
        break
    current_search_path = os.path.dirname(current_search_path)

if found_path:
    print(f"SUCCESS: Found at {found_path}")
    try:
        if not firebase_admin._apps:
            cred = credentials.Certificate(found_path)
            firebase_admin.initialize_app(cred)
            print("SUCCESS: Initialized!")
        else:
            print("SUCCESS: Already initialized!")
    except Exception as e:
        print(f"FAILED: Initialization error: {e}")
else:
    print("FAILED: File not found in search path.")
