import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Get configuration
admin_email = os.getenv('ADMIN_REVOLUT_ACCOUNT')
notification_email = os.getenv('ADMIN_NOTIFICATION_EMAIL')
secret_key = os.getenv('SECRET_KEY')
min_withdrawal = os.getenv('MIN_WITHDRAWAL')

print("🔍 Configuration Check:")
print(f"Admin Revolut Email: {admin_email}")
print(f"Notification Email: {notification_email}")
print(f"Secret Key: {'✅ Set' if secret_key and len(secret_key) > 20 else '❌ Too short or not set'}")
print(f"Minimum Withdrawal: ${min_withdrawal} {os.getenv('CURRENCY', 'USD')}")

# Check if server can start
print("\n🚀 Testing server startup...")
try:
    from app import app
    print("✅ Server imports are working"
    print("   You can start the server with: python app.py")
except Exception as e:
    print(f"❌ Error importing server: {e}")

print("\nNext steps:")
print("1. Start the server: python app.py")
print("2. Check the console for any errors")
print("3. Try making a test withdrawal")
print("4. Check your email for notifications")
