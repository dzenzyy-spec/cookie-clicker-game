from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from functools import wraps
import os
import jwt
import datetime
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key-here')

# Mock database for demonstration
users_db = {}
transactions_db = {}

# Admin configuration - Load from environment variables
ADMIN_REVOLUT_ACCOUNT = os.getenv('ADMIN_REVOLUT_ACCOUNT', 'dzenzyy@gmail.com')  # Your Revolut Pro email
NOTIFICATION_EMAIL = os.getenv('ADMIN_NOTIFICATION_EMAIL', 'dzenzyy@gmail.com')  # For withdrawal notifications

# Middleware for token authentication
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        try:
            data = jwt.decode(token.split()[1], app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = data['user_id']
        except:
            return jsonify({'message': 'Token is invalid'}), 401
        return f(current_user, *args, **kwargs)
    return decorated

# Routes
@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/<path:path>')
def static_files(path):
    return app.send_static_file(path)

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    user_id = data.get('user_id')
    email = data.get('email')
    
    if not user_id or not email:
        return jsonify({'message': 'Missing required fields'}), 400
        
    users_db[user_id] = {
        'email': email,
        'balance': 0.0,
        'revolut_account': None
    }
    
    return jsonify({'message': 'User registered successfully'}), 201

@app.route('/api/balance/<user_id>', methods=['GET'])
@token_required
def get_balance(current_user, user_id):
    if user_id != current_user:
        return jsonify({'message': 'Unauthorized'}), 403
        
    if user_id not in users_db:
        return jsonify({'message': 'User not found'}), 404
    
    # Calculate total earnings and available balance (50% of total)
    total_earned = users_db[user_id].get('total_earned', 0)
    available_balance = users_db[user_id]['balance'] * 0.5  # User can withdraw 50%
        
    return jsonify({
        'balance': users_db[user_id]['balance'],
        'available_balance': available_balance,
        'total_earned': total_earned,
        'admin_share': total_earned * 0.5,  # Your 50% share
        'currency': 'USD'
    })

@app.route('/api/withdraw', methods=['POST'])
@token_required
def withdraw(current_user):
    data = request.get_json()
    user_id = current_user
    amount = float(data.get('amount', 0))
    
    if user_id not in users_db:
        return jsonify({'message': 'User not found'}), 404
        
    if amount <= 0:
        return jsonify({'message': 'Invalid amount'}), 400
        
    if users_db[user_id]['balance'] < amount:
        return jsonify({'message': 'Insufficient balance'}), 400
    
    # 100% goes to admin, user gets paid manually
    user_payout = 0
    admin_share = amount
    
    try:
        transaction_id = f"txn_{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        
        # Update user balance (deduct full amount)
        users_db[user_id]['balance'] -= amount
        
        # Record transactions
        transactions_db[transaction_id] = {
            'user_id': user_id,
            'amount': amount,
            'user_payout': user_payout,
            'admin_share': admin_share,
            'status': 'pending',  # Manual approval required
            'timestamp': datetime.datetime.utcnow().isoformat(),
            'type': 'withdrawal',
            'revolut_account': data.get('revolut_account'),
            'admin_paid': False
        }
        
        # Notify admin of withdrawal request
        print(f"\n=== NEW WITHDRAWAL REQUEST ===")
        print(f"User ID: {user_id}")
        print(f"Requested Amount: ${amount:.2f}")
        print(f"User's Revolut: {data.get('revolut_account')}")
        print(f"Transaction ID: {transaction_id}")
        print("\nTo process this withdrawal:")
        print(f"1. Review the withdrawal request")
        print(f"2. Manually send the payment to the user")
        print(f"3. Keep 100% (${amount:.2f}) as your revenue")
        print("4. Mark as paid in the admin panel when complete\n")
        
        return jsonify({
            'message': 'Withdrawal request received and pending approval',
            'transaction_id': transaction_id,
            'amount': amount,
            'user_payout': user_payout,
            'admin_share': admin_share,
            'status': 'pending'
        })
        
    except Exception as e:
        return jsonify({'message': f'Withdrawal failed: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
