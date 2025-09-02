import os
from dotenv import load_dotenv

print("🔍 Checking environment variables...")
load_dotenv()

# List of required environment variables
env_vars = [
    'ADMIN_REVOLUT_ACCOUNT',
    'ADMIN_NOTIFICATION_EMAIL',
    'SECRET_KEY',
    'MIN_WITHDRAWAL',
    'CURRENCY',
    'HOST',
    'PORT'
]

print("\n📋 Current Environment Variables:")
for var in env_vars:
    value = os.getenv(var, '❌ Not set')
    print(f"{var}: {value}")

print("\n✅ Environment check complete!")
