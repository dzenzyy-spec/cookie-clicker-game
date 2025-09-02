// Game State
let cookies = 0;
let totalClicks = 0;
let cookiesPerSecond = 0;
let cookiesPerClick = 50; // 50 cookies per click
let userId = localStorage.getItem('userId') || 'user_' + Math.random().toString(36).substr(2, 9); // Generate a random user ID or use existing
localStorage.setItem('userId', userId); // Save user ID for persistence
let walletBalance = 0;
let autoClickers = 0;
let megaClicks = 0;
let lastUpdate = Date.now();
let gameStarted = false;

// DOM Elements
const cookie = document.getElementById('cookie');
const scoreElement = document.getElementById('score');
const cpsElement = document.getElementById('cps');
const cpcElement = document.getElementById('cpc');
const earningsElement = document.getElementById('earnings');
const autoClickersElement = document.getElementById('autoClickers');
const megaClicksElement = document.getElementById('megaClicks');
const withdrawBtn = document.getElementById('withdrawBtn');
const withdrawAmount = document.getElementById('withdrawAmount');
const paypalEmail = document.getElementById('paypalEmail');
const clickFeedback = document.getElementById('clickFeedback');

// Tab Elements
const tabGame = document.getElementById('tabGame');
const tabUpgrades = document.getElementById('tabUpgrades');
const tabWithdraw = document.getElementById('tabWithdraw');
const sections = document.querySelectorAll('section');

// Game Constants
const AUTO_CLICKER_COST = 2000; // Increased cost to balance with higher click value
const MEGA_CLICK_COST = 1000;   // Increased cost to balance with higher click value
const COOKIES_TO_DOLLAR = 1000; // 1000 cookies = $1.00
const MIN_WITHDRAWAL = 0; // No minimum withdrawal

// Initialize the game
async function init() {
    // Register user with wallet service
    try {
        await walletService.register(userId, 'player@example.com');
        walletService.generateToken(userId);
        await updateWalletBalance();
    } catch (error) {
        console.error('Failed to initialize wallet:', error);
    }
    
    loadGame();
    setupEventListeners();
    startGameLoop();
    updateUI();
    checkWithdrawEligibility();
}

// Update wallet balance from server
async function updateWalletBalance() {
    try {
        const balanceData = await walletService.getBalance(userId);
        walletBalance = balanceData.balance || 0;
        updateUI();
    } catch (error) {
        console.error('Failed to update wallet balance:', error);
    }
}

// Set up event listeners
function setupEventListeners() {
    // Cookie click/tap
    cookie.addEventListener('click', handleCookieClick);
    cookie.addEventListener('touchstart', handleCookieClick, { passive: true });
    
    // Upgrades
    document.getElementById('upgrade1').addEventListener('click', () => buyUpgrade('autoClicker'));
    document.getElementById('upgrade2').addEventListener('click', () => buyUpgrade('megaClick'));
    
    // Withdraw
    withdrawBtn.addEventListener('click', showWithdrawModal);
    document.getElementById('confirmWithdraw').addEventListener('click', processWithdrawal);
    
    // Tab Navigation
    tabGame.addEventListener('click', () => showSection('game'));
    tabUpgrades.addEventListener('click', () => showSection('upgrades'));
    tabWithdraw.addEventListener('click', () => showSection('withdraw'));
    
    // Prevent context menu on long press
    document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        return false;
    });
    
    // Handle visibility change (tab switch)
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            updateOfflineProgress();
        }
    });
}

// Handle cookie click/tap
function handleCookieClick(e) {
    if (!gameStarted) {
        gameStarted = true;
        document.body.classList.add('game-started');
    }
    
    // Prevent default to avoid any unwanted behaviors
    e.preventDefault();
    
    // Add cookies
    addCookies(cookiesPerClick);
    totalClicks++;
    
    // Show click feedback
    showClickFeedback(e);
    
    // Update UI
    updateUI();
}

// Show click feedback animation
function showClickFeedback(event) {
    const x = event.clientX || event.touches[0].clientX;
    const y = event.clientY || event.touches[0].clientY;
    
    const feedback = document.createElement('div');
    feedback.className = 'click-feedback';
    feedback.textContent = `+${cookiesPerClick}`;
    feedback.style.left = `${x - 20}px`;
    feedback.style.top = `${y - 20}px`;
    
    document.body.appendChild(feedback);
    
    // Remove after animation
    setTimeout(() => {
        feedback.remove();
    }, 1000);
}

// Add cookies to the total
function addCookies(amount) {
    cookies += amount;
    saveGame();
}

// Buy an upgrade
function buyUpgrade(type) {
    let cost, success = false;
    
    switch(type) {
        case 'autoClicker':
            cost = AUTO_CLICKER_COST * Math.pow(1.15, autoClickers);
            if (cookies >= cost) {
                cookies -= cost;
                autoClickers++;
                cookiesPerSecond++;
                success = true;
            }
            break;
            
        case 'megaClick':
            cost = MEGA_CLICK_COST * Math.pow(1.2, megaClicks);
            if (cookies >= cost) {
                cookies -= cost;
                megaClicks++;
                cookiesPerClick++;
                success = true;
            }
            break;
    }
    
    if (success) {
        updateUI();
        saveGame();
        
        // Visual feedback
        const button = type === 'autoClicker' ? 'upgrade1' : 'upgrade2';
        const buttonElement = document.getElementById(button);
        buttonElement.classList.add('pulse');
        setTimeout(() => buttonElement.classList.remove('pulse'), 200);
    } else {
        // Not enough cookies feedback
        showNotification("Not enough cookies!");
    }
}

// Update the UI
function updateUI() {
    // Update score and stats
    scoreElement.textContent = Math.floor(cookies);
    cpsElement.textContent = cookiesPerSecond;
    cpcElement.textContent = cookiesPerClick;
    earningsElement.textContent = (cookies / COOKIES_TO_DOLLAR).toFixed(2);
    autoClickersElement.textContent = autoClickers;
    megaClicksElement.textContent = megaClicks;
    
    // Update upgrade costs
    document.querySelector('#upgrade1 .badge').textContent = 
        Math.floor(AUTO_CLICKER_COST * Math.pow(1.15, autoClickers));
    document.querySelector('#upgrade2 .badge').textContent = 
        Math.floor(MEGA_CLICK_COST * Math.pow(1.2, megaClicks));
    
    // Check if we can afford upgrades
    checkAffordability();
    checkWithdrawEligibility();
}

// Check which upgrades the player can afford
function checkAffordability() {
    const autoClickerCost = Math.floor(AUTO_CLICKER_COST * Math.pow(1.15, autoClickers));
    const megaClickCost = Math.floor(MEGA_CLICK_COST * Math.pow(1.2, megaClicks));
    
    document.getElementById('upgrade1').disabled = cookies < autoClickerCost;
    document.getElementById('upgrade2').disabled = cookies < megaClickCost;
}

// Check if player can withdraw
function checkWithdrawEligibility() {
    const earnings = cookies / COOKIES_TO_DOLLAR;
    // Always enable withdraw button if there are any cookies
    withdrawBtn.disabled = cookies <= 0;
    withdrawAmount.textContent = earnings.toFixed(2);
}

// Show withdraw modal
function showWithdrawModal() {
    if (cookies / COOKIES_TO_DOLLAR >= MIN_WITHDRAWAL) {
        const modal = new bootstrap.Modal(document.getElementById('withdrawModal'));
        modal.show();
    }
}

// Process withdrawal
async function processWithdrawal() {
    const revolutAccount = document.getElementById('revolutAccount').value.trim();
    if (!revolutAccount) {
        showNotification("Please enter your Revolut account details");
        return;
    }
    
    const amount = cookies / COOKIES_TO_DOLLAR;
    
    if (amount <= 0) {
        showNotification("You don't have any cookies to withdraw!");
        return;
    }
    
    try {
        showNotification("Processing withdrawal request...");
        
        // Convert cookies to real money and process withdrawal
        const result = await walletService.requestWithdrawal(userId, amount, revolutAccount);
        
        if (result.message === 'Withdrawal request received') {
            // Reset cookies after successful withdrawal
            cookies = 0;
            saveGame();
            await updateWalletBalance();
            
            showNotification(`Success! $${amount.toFixed(2)} will be transferred to your Revolut account.`);
            
            // Close the modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('withdrawModal'));
            if (modal) modal.hide();
            
            // Reset form
            document.getElementById('revolutAccount').value = '';
        } else {
            showNotification("Withdrawal failed. Please try again later.");
        }
    } catch (error) {
        console.error('Withdrawal error:', error);
        showNotification("An error occurred during withdrawal. Please try again.");
    }
}

// Show a notification
function showNotification(message) {
    // You could implement a toast notification here
    alert(message);
}

// Validate email
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Show a specific section
function showSection(section) {
    // Hide all sections first
    sections.forEach(s => s.style.display = 'none');
    
    // Show the selected section
    document.querySelector(`.${section}`).style.display = 'block';
    
    // Update active tab
    document.querySelectorAll('nav button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`tab${section.charAt(0).toUpperCase() + section.slice(1)}`).classList.add('active');
}

// Game loop
function startGameLoop() {
    setInterval(() => {
        const now = Date.now();
        const deltaTime = (now - lastUpdate) / 1000; // Convert to seconds
        lastUpdate = now;
        
        // Add cookies based on auto-clickers
        if (cookiesPerSecond > 0) {
            addCookies(cookiesPerSecond * deltaTime);
            updateUI();
        }
    }, 1000); // Update every second
}

// Calculate offline progress
function updateOfflineProgress() {
    if (!gameStarted) return;
    
    const now = Date.now();
    const lastPlayed = localStorage.getItem('lastPlayed');
    
    if (lastPlayed) {
        const offlineTime = (now - parseInt(lastPlayed, 10)) / 1000; // in seconds
        if (offlineTime > 5) { // Only calculate if offline for more than 5 seconds
            const offlineCookies = cookiesPerSecond * Math.min(offlineTime, 86400); // Max 24 hours
            if (offlineCookies > 0) {
                addCookies(offlineCookies);
                showNotification(`You earned ${Math.floor(offlineCookies)} cookies while away!`);
                updateUI();
            }
        }
    }
}

// Save game state
function saveGame() {
    const gameState = {
        cookies,
        totalClicks,
        cookiesPerSecond,
        cookiesPerClick,
        autoClickers,
        megaClicks,
        lastPlayed: Date.now()
    };
    
    localStorage.setItem('cookieClickerSave', JSON.stringify(gameState));
}

// Load game state
function loadGame() {
    const savedGame = localStorage.getItem('cookieClickerSave');
    
    if (savedGame) {
        try {
            const gameState = JSON.parse(savedGame);
            
            cookies = gameState.cookies || 0;
            totalClicks = gameState.totalClicks || 0;
            cookiesPerSecond = gameState.cookiesPerSecond || 0;
            cookiesPerClick = gameState.cookiesPerClick || 1;
            autoClickers = gameState.autoClickers || 0;
            megaClicks = gameState.megaClicks || 0;
            
            // Check if we need to update for offline progress
            if (gameState.lastPlayed) {
                updateOfflineProgress();
            }
            
            gameStarted = true;
        } catch (e) {
            console.error('Error loading saved game:', e);
            resetGame();
        }
    } else {
        resetGame();
    }
}

// Reset game
function resetGame() {
    cookies = 0;
    totalClicks = 0;
    cookiesPerSecond = 0;
    cookiesPerClick = 50;
    autoClickers = 0;
    megaClicks = 0;
    gameStarted = false;
    saveGame();
}

// Initialize PayPal button
function initPayPalButton() {
    paypal.Buttons({
        createOrder: function(data, actions) {
            const amount = (cookies / COOKIES_TO_DOLLAR).toFixed(2);
            if (amount < MIN_WITHDRAWAL) {
                showNotification(`Minimum withdrawal is $${MIN_WITHDRAWAL}.00`);
                return;
            }
            
            return actions.order.create({
                purchase_units: [{
                    amount: {
                        value: amount,
                        currency_code: 'USD'
                    },
                    description: 'Cookie Clicker Withdrawal'
                }]
            });
        },
        onApprove: function(data, actions) {
            return actions.order.capture().then(function(details) {
                showNotification(`Success! $${details.purchase_units[0].amount.value} sent to ${details.payer.email_address}`);
                
                // Reset cookies after successful withdrawal
                cookies = 0;
                saveGame();
                updateUI();
            });
        },
        onError: function(err) {
            showNotification('Error processing payment: ' + err);
        }
    }).render('#paypal-button-container');
}

// Start the game when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the game
    init();
    
    // Show game section by default
    showSection('game');
    
    // Initialize PayPal when the SDK is loaded
    if (window.paypal) {
        initPayPalButton();
    } else {
        // Fallback if PayPal doesn't load
        document.getElementById('paypal-button-container').innerHTML = 
            '<p class="text-muted small">PayPal integration not available</p>';
    }
});

// Save game when page is about to unload
window.addEventListener('beforeunload', () => {
    saveGame();
});
