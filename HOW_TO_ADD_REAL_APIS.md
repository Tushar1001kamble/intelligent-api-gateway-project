# How to Add Real APIs - Complete Guide

## 🤔 Understanding the Confusion

You're asking great questions! Let me explain exactly how this works and why you might be having trouble.

## The Real Problem: API Documentation vs Reality

### What API Documentation Shows You:
```
"Use our API with your key: abc123"
```

### What You Actually Need:
1. **Base URL** - Where is the API server?
2. **Endpoint Structure** - How are URLs formatted?
3. **Authentication Method** - How to send the key?
4. **Request Format** - What the API expects

## Step-by-Step: Adding OpenWeather API

### Step 1: Get Your OpenWeather API Key
1. Go to https://openweathermap.org/api
2. Sign up for free account
3. Get your API key (looks like: `a1b2c3d4e5f6g7h8i9j0`)

### Step 2: Find the Base URL
**OpenWeather Documentation says:**
```
Current weather: api.openweathermap.org/data/2.5/weather?q={city name}&appid={API key}
```

**Break this down:**
- **Base URL**: `https://api.openweathermap.org/data/2.5`
- **Endpoint**: `/weather`
- **Parameters**: `?q=London&appid=your-key`

### Step 3: Add to API Manager
```
API Name: OpenWeather API
Base URL: https://api.openweathermap.org/data/2.5
API Key: a1b2c3d4e5f6g7h8i9j0
Auth Type: API Key
Description: Weather data API
```

### Step 4: How the System Uses This
```javascript
// The system will test the API like this:
GET https://api.openweathermap.org/data/2.5/weather?q=London&appid=a1b2c3d4e5f6g7h8i9j0

// Or for health checks:
GET https://api.openweathermap.org/data/2.5
```

## Common API Patterns & Solutions

### Pattern 1: Simple REST API
**Example: JSONPlaceholder**
```
Documentation: jsonplaceholder.typicode.com/posts/1
Base URL: https://jsonplaceholder.typicode.com
Auth Type: None
```

### Pattern 2: API Key in URL Parameter
**Example: OpenWeather**
```
Documentation: api.openweathermap.org/data/2.5/weather?appid=KEY
Base URL: https://api.openweathermap.org/data/2.5
Auth Type: API Key (will be added as parameter)
```

### Pattern 3: API Key in Header
**Example: GitHub API**
```
Documentation: curl -H "Authorization: token YOUR_TOKEN" https://api.github.com/user
Base URL: https://api.github.com
Auth Type: Bearer Token
API Key: your-github-token
```

### Pattern 4: RapidAPI Services
**Example: News API via RapidAPI**
```
Documentation: X-RapidAPI-Key: your-key, Host: newsapi.org
Base URL: https://newsapi.org/v2
Auth Type: API Key
API Key: your-rapidapi-key
```

## What If There's No Clear Base URL?

### Scenario 1: Single Endpoint APIs
**Problem:** API only has one endpoint like `https://api.service.com/get-data`

**Solution:**
```
Base URL: https://api.service.com
Description: Single endpoint API - /get-data
```

### Scenario 2: Multiple Domains
**Problem:** API uses different domains for different services

**Solution:** Add each domain separately:
```
API 1:
Name: Service API - Auth
Base URL: https://auth.service.com

API 2:
Name: Service API - Data  
Base URL: https://data.service.com
```

### Scenario 3: GraphQL APIs
**Problem:** GraphQL endpoint like `https://api.github.com/graphql`

**Solution:**
```
Base URL: https://api.github.com
Description: GraphQL API - endpoint /graphql
```

### Scenario 4: Webhook/Callback URLs
**Problem:** API only provides webhooks, no REST endpoints

**Solution:** This system isn't suitable for webhook-only APIs. You need APIs you can actively call.

## Real Examples with Actual APIs

### Example 1: OpenWeather (Your Case)
```bash
# 1. Test the API manually first
curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_KEY"

# 2. If that works, add to system:
API Name: OpenWeather API
Base URL: https://api.openweathermap.org/data/2.5
API Key: YOUR_ACTUAL_KEY
Auth Type: API Key
```

### Example 2: News API
```bash
# 1. Test manually
curl -H "X-API-Key: YOUR_KEY" "https://newsapi.org/v2/top-headlines?country=us"

# 2. Add to system:
API Name: News API
Base URL: https://newsapi.org/v2
API Key: YOUR_NEWS_API_KEY
Auth Type: API Key
```

### Example 3: Stripe API
```bash
# 1. Test manually
curl -u sk_test_YOUR_KEY: https://api.stripe.com/v1/customers

# 2. Add to system:
API Name: Stripe API
Base URL: https://api.stripe.com/v1
API Key: sk_test_YOUR_KEY
Auth Type: Basic Auth
```

## Debugging: Why Your API Addition Might Fail

### Check 1: Test the API Manually First
```bash
# Before adding to the system, test with curl:
curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_KEY"

# Should return JSON weather data, not an error
```

### Check 2: Verify the Base URL
```bash
# Try just the base URL:
curl "https://api.openweathermap.org/data/2.5"

# Should return something (maybe an error about missing parameters, but not 404)
```

### Check 3: Check API Key Format
```
❌ Wrong: "Bearer abc123" (don't include "Bearer" in the key field)
✅ Right: "abc123" (just the key)

❌ Wrong: "X-API-Key: abc123" (don't include header name)
✅ Right: "abc123" (just the key)
```

### Check 4: Check Authentication Type
```
OpenWeather: API Key (adds ?appid=KEY to URL)
GitHub: Bearer Token (adds Authorization: Bearer KEY header)
Stripe: Basic Auth (uses key as username)
RapidAPI: API Key (adds X-RapidAPI-Key: KEY header)
```

## Step-by-Step Troubleshooting

### If OpenWeather API Addition Fails:

1. **Verify Your API Key Works:**
```bash
curl "https://api.openweathermap.org/data/2.5/weather?q=London&appid=YOUR_ACTUAL_KEY"
```

2. **Check Browser Console:**
- Open browser dev tools (F12)
- Go to Network tab
- Try adding the API
- Look for failed requests and error messages

3. **Check Backend Logs:**
- Look at the terminal where backend is running
- Should show any validation errors

4. **Verify Form Data:**
```
API Name: OpenWeather API (any name you want)
Base URL: https://api.openweathermap.org/data/2.5 (exactly this)
API Key: your-actual-key-from-openweather (no quotes, no extra text)
Auth Type: API Key (from dropdown)
Description: Weather API (optional)
Timeout: 10000 (default is fine)
Rate Limit: 60 (default is fine)
```

## Testing Your Added API

### After Successfully Adding:
1. **Check API Manager Panel** - Should show your API in the list
2. **Click "Test" Button** - Should show connection success/failure
3. **Go to Overview Panel** - Should show metrics if API is being monitored
4. **Check Service Health Panel** - Should show uptime status

### What the System Does Automatically:
```javascript
// Every 5 minutes, the system will:
1. Make a health check request to your Base URL
2. Log the response time and status
3. Update the dashboard with real data
4. Show you if the API is up/down
```

## Quick Test with Free APIs

### 1. JSONPlaceholder (No Key Required)
```
API Name: JSONPlaceholder Test
Base URL: https://jsonplaceholder.typicode.com
API Key: (leave empty)
Auth Type: None
```

### 2. HTTPBin (No Key Required)
```
API Name: HTTPBin Test
Base URL: https://httpbin.org
API Key: (leave empty)  
Auth Type: None
```

### 3. GitHub Public API (No Key Required)
```
API Name: GitHub Public API
Base URL: https://api.github.com
API Key: (leave empty)
Auth Type: None
```

Try these first to make sure the system works, then add your OpenWeather API!

## The Bottom Line

The system needs:
1. **A URL it can ping** (Base URL)
2. **Your credentials** (API Key)
3. **How to authenticate** (Auth Type)

It will then monitor that API's health, performance, and usage automatically. The dashboard shows you real-time data about how your APIs are performing!