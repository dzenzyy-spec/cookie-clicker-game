class WalletService {
    constructor() {
        this.baseUrl = 'http://localhost:5000/api';
        this.token = localStorage.getItem('authToken');
    }

    async register(userId, email) {
        try {
            const response = await fetch(`${this.baseUrl}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ user_id: userId, email })
            });
            return await response.json();
        } catch (error) {
            console.error('Registration failed:', error);
            throw error;
        }
    }

    async getBalance(userId) {
        try {
            const response = await fetch(`${this.baseUrl}/balance/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
            const data = await response.json();
            
            // Full amount is available for withdrawal (admin keeps 100%)
            if (data.balance !== undefined) {
                data.available_balance = data.balance;
            }
            
            return data;
        } catch (error) {
            console.error('Failed to fetch balance:', error);
            throw error;
        }
    }

    async requestWithdrawal(userId, amount, revolutAccount) {
        try {
            const response = await fetch(`${this.baseUrl}/withdraw`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify({
                    user_id: userId,
                    amount: amount,
                    revolut_account: revolutAccount
                })
            });
            
            const result = await response.json();
            
            if (result.status === 'pending') {
                result.message = `Withdrawal request received! The admin will process your request within 1-2 business days.`;
            }
            
            return result;
        } catch (error) {
            console.error('Withdrawal request failed:', error);
            throw error;
        }
    }

    // Helper method to generate JWT token (in a real app, this would be done server-side)
    generateToken(userId) {
        // In a real app, this would be handled by your authentication server
        const token = jwt.sign({ user_id: userId }, 'your-secret-key-here');
        this.token = token;
        localStorage.setItem('authToken', token);
        return token;
    }
}

// Initialize wallet service
const walletService = new WalletService();

// Export for use in other files
window.WalletService = walletService;
