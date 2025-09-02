# Cookie Clicker Backend

This is the backend service for the Cookie Clicker game that handles real money withdrawals to Revolut.

## Setup Instructions

1. **Install Dependencies**
   ```bash
   cd server
   pip install -r requirements.txt
   ```

2. **Configure Environment Variables**
   - Copy `.env.example` to `.env`
   - Update the values in `.env` with your actual credentials

3. **Run the Server**
   ```bash
   python app.py
   ```
   The server will start on `http://localhost:5000`

## API Endpoints

- `POST /api/register` - Register a new user
- `GET /api/balance/<user_id>` - Get user balance
- `POST /api/withdraw` - Process withdrawal

## Security Notes

1. **Never commit sensitive data** to version control
2. Use HTTPS in production
3. Implement proper rate limiting
4. Set up proper CORS policies
5. Use environment variables for all sensitive data

## Production Deployment

For production deployment, consider using:
- Gunicorn or uWSGI as the WSGI server
- Nginx as a reverse proxy
- HTTPS with Let's Encrypt
- Environment-based configuration
