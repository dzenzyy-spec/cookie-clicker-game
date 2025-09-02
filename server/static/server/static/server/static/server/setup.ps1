# Setup script for Cookie Clicker Server

# Create .env file with your details
@"
# Admin Configuration
ADMIN_REVOLUT_ACCOUNT=your-revolut-pro@example.com  # Replace with your Revolut Pro email
ADMIN_NOTIFICATION_EMAIL=your-email@example.com     # Your email for notifications

# Server Configuration
SECRET_KEY=$([System.Guid]::NewGuid().ToString() + [System.Guid]::NewGuid().ToString())
HOST=0.0.0.0
PORT=5000

# Game Settings
MIN_WITHDRAWAL=1.00  # Minimum withdrawal amount in USD
CURRENCY=USD

# Logging
LOG_LEVEL=INFO
LOG_FILE=app.log
"@ | Out-File -FilePath .\.env -Encoding utf8

Write-Host "✅ .env file has been created" -ForegroundColor Green
Write-Host "Please edit the .env file and add your Revolut Pro email and notification email" -ForegroundColor Yellow

# Install Python dependencies
Write-Host "`nInstalling Python dependencies..." -ForegroundColor Cyan
pip install -r requirements.txt

Write-Host "`nSetup complete! Run the server with: python app.py" -ForegroundColor Green
