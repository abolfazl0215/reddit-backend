# 🚀 The Reddit Mastermind - Backend API

> RESTful API for AI-powered Reddit marketing automation built with
> Node.js, Express, and MongoDB

![Node.js] ![Express] ![MongoDB] ![OpenAI]

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [AI Integration](#ai-integration)
- [Business Logic](#business-logic)
- [Error Handling](#error-handling)
- [Deployment](#deployment)
- [Contributing](#contributing)

---

## 🎯 Overview

**The Reddit Mastermind Backend** is a robust Node.js API that powers
an AI-driven Reddit marketing automation platform. It manages
personas, generates content calendars using AI, tracks engagement
metrics, and handles multi-account posting strategies with intelligent
scheduling.

### Core Capabilities

- **AI-Powered Content Generation**: Claude Sonnet 4.5 integration for
  intelligent post creation
- **Persona Management**: CRUD operations for multiple Reddit personas
- **Smart Calendar System**: Weekly content scheduling with
  AI-generated posts and comments
- **Daily Generation Limits**: Built-in rate limiting (4 calendars per
  day)
- **Engagement Tracking**: Upvotes, comments, and karma management
- **Auto-Reset System**: Automatic daily limit reset after 24 hours

---

## ✨ Features

### 🎭 Persona Management

- Create personas with customizable tones and personalities
- Toggle active/inactive status
- Delete personas with cascade handling
- Automatic karma calculation (10 points per post)
- Subreddit-specific targeting

### 📅 Calendar Generation

- AI-powered 5 or 7-day content calendars
- 1-2 posts per day scheduling
- Intelligent persona distribution
- Work days only mode (Monday-Friday)
- Past date filtering
- Anti-repetition system using existing content

### ⚙️ Campaign Settings

- Update client name and description
- Manage target subreddit lists
- Configure GPT query templates
- Dynamic settings validation

### 📊 Data Management

- Auto-create default client on first access
- Daily limit tracking and reset
- Post code management with unique IDs
- Comment tracking per post

---

## 🛠 Tech Stack

### Core Framework

- **Node.js 18+** - JavaScript runtime
- **Express 4.x** - Web application framework
- **MongoDB 6+** - NoSQL database
- **Mongoose** - MongoDB ODM

### AI Integration

- **OpenAI SDK** - AI model integration
- **Claude Sonnet 4.5** - Content generation model
- **Liara AI Proxy** - API gateway for AI services

### Utilities

- **dotenv** - Environment variable management
- **cors** - Cross-Origin Resource Sharing
- **express-validator** - Request validation (optional)

---

## 📁 Project Structure

```
reddit-mastermind-backend/
├── models/
│   └── Client.js              # MongoDB schema definition
├── routes/
│   ├── createPersona.js       # POST /createPersona
│   ├── deletePersona.js       # DELETE /personas/:id
│   ├── toggleStatusPersona.js # POST /toggleStatusPersona/:id
│   ├── generateCalendar.js    # POST /calendar/generate
│   ├── getClientData.js       # GET /getClientData
│   └── settings.js            # POST /settings
├── utils/
│   └── aiPrompt.js            # AI prompt generation logic
├── server.js                  # Main application entry point
├── .env                       # Environment variables
├── package.json               # Dependencies
└── README.md                  # This file
```

---

## 🚀 Installation

### Prerequisites

- Node.js 18 or higher
- MongoDB 6+ (local or cloud instance)
- Liara AI account (or OpenAI API key)
- npm or yarn package manager

### Steps

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd reddit-mastermind-backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   # or
   yarn install
   ```

3. **Create environment file**

   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables** (see
   [Environment Variables](#environment-variables))

5. **Start MongoDB**

   ```bash
   # Local MongoDB
   mongod --dbpath /path/to/data

   # Or use MongoDB Atlas (cloud)
   ```

6. **Start the server**

   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

7. **Verify server is running**
   ```
   Server listening on http://localhost:5000
   ```

---

## 🔧 Environment Variables

Create a `.env` file in the root directory:

```bash
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/reddit-mastermind
# or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/reddit-mastermind

# AI Configuration (Liara AI Proxy)
LIARA_API_KEY=****

# Or use OpenAI directly:
# OPENAI_API_KEY=your_openai_api_key_here
# OPENAI_BASE_URL=https://api.openai.com/v1

# CORS Configuration (optional)
ALLOWED_ORIGINS=https://redditmastermind.liara.run/

# Rate Limiting
DAILY_CALENDAR_LIMIT=4
```

### Getting API Keys

**Liara AI:**

1. Sign up at [liara.ir](https://liara.ir)
2. Navigate to AI services
3. Generate an API key
4. Copy the key to `.env`

**OpenAI Alternative:**

1. Sign up at [platform.openai.com](https://platform.openai.com)
2. Create an API key
3. Update `openai` configuration in `routes/generateCalendar.js`

---

## 📚 API Documentation

### Base URL

```
http://localhost:5000/api
```

---

### 📊 Client & Data Management

#### **GET** `/getClientData`

Retrieves client data or creates default client if none exists. Also
handles daily limit reset.

**Response:**

```json
{
  "success": true,
  "client": {
    "_id": "...",
    "name": "Default Client",
    "info": "Client description",
    "targetSubreddits": ["technology", "startups"],
    "gptQueries": ["Generate engaging posts..."],
    "totalUpvotes": 150,
    "engagedUsers": 45,
    "dailyCalendarLimit": {
      "lastTime": "2024-01-15T10:00:00.000Z",
      "count": 2
    },
    "personas": [...],
    "posts": [...],
    "calendars": [...]
  },
  "limitReset": false,
  "isNewClient": false
}
```

**Status Codes:**

- `200` - Success
- `500` - Server error

---

#### **POST** `/settings`

Updates client configuration settings.

**Request Body:**

```json
{
  "clientName": "My Company",
  "clientInfo": "We build amazing products",
  "targetSubreddits": ["technology", "startups", "entrepreneur"],
  "chatGptQueries": [
    "Generate engaging Reddit posts about technology",
    "Create insightful comments for discussions"
  ]
}
```

**Response:**

```json
{
  "success": true,
  "message": "Settings updated successfully",
  "client": { ... }
}
```

**Validation Rules:**

- `clientName`: Required, non-empty string
- `targetSubreddits`: Array with at least 1 valid subreddit
- `chatGptQueries`: Array with at least 1 valid query

**Status Codes:**

- `200` - Success
- `400` - Validation error
- `404` - Client not found
- `500` - Server error

---

### 🎭 Persona Management

#### **POST** `/createPersona`

Creates a new persona for the client.

**Request Body:**

```json
{
  "name": "TechGuru2024",
  "subreddit": "technology",
  "tone": "Professional & Helpful"
}
```

**Available Tones:**

- Curious & Asking Questions
- Professional & Helpful
- Motivational & Inspiring
- Academic & Research-Oriented
- Casual & Friendly

**Response:**

```json
{
  "success": true,
  "message": "Persona created successfully",
  "client": { ... },
  "persona": {
    "name": "TechGuru2024",
    "subreddit": "technology",
    "tone": "Professional & Helpful",
    "posts": [],
    "karma": 0,
    "active": true,
    "createdAt": "2024-01-15T10:00:00.000Z"
  }
}
```

**Validation Rules:**

- `name`: 1-50 characters, unique (case-insensitive)
- `subreddit`: 1-100 characters
- `tone`: 1-200 characters

**Status Codes:**

- `201` - Created
- `400` - Validation error
- `404` - Client not found
- `409` - Persona name already exists
- `500` - Server error

---

#### **DELETE** `/personas/:id`

Deletes a persona by ID.

**URL Parameters:**

- `id` - MongoDB ObjectId of the persona

**Response:**

```json
{
  "success": true,
  "message": "Persona deleted successfully",
  "deletedPersona": {
    "id": "507f1f77bcf86cd799439011",
    "name": "TechGuru2024",
    "postsCount": 15
  }
}
```

**Status Codes:**

- `200` - Success
- `400` - Invalid ID format
- `404` - Client or persona not found
- `500` - Server error

---

#### **POST** `/toggleStatusPersona/:id`

Toggles persona active/inactive status.

**URL Parameters:**

- `id` - MongoDB ObjectId of the persona

**Response:**

```json
{
  "success": true,
  "message": "Persona activated successfully",
  "persona": {
    "id": "507f1f77bcf86cd799439011",
    "name": "TechGuru2024",
    "active": true,
    "previousStatus": false
  }
}
```

**Status Codes:**

- `200` - Success
- `400` - Invalid ID format
- `404` - Client or persona not found
- `500` - Server error

---

### 📅 Calendar Generation

#### **POST** `/calendar/generate`

Generates an AI-powered content calendar with posts and comments.

**Request Body:**

```json
{
  "numberOfDays": 7,
  "postsPerDay": 2
}
```

**Parameters:**

- `numberOfDays`: `5` (weekdays) or `7` (full week)
- `postsPerDay`: `1` or `2`

**Response:**

```json
{
  "success": true,
  "message": "Calendar generated successfully",
  "calendar": {
    "startDate": "2024-01-15T00:00:00.000Z",
    "endDate": "2024-01-21T23:59:59.999Z",
    "days": [
      {
        "date": "2024-01-15T00:00:00.000Z",
        "posts": [
          {
            "code": 101,
            "publishDate": "2024-01-15T09:00:00.000Z",
            "title": "How AI is transforming startups",
            "body": "Detailed post content...",
            "persona": "TechGuru2024",
            "subreddit": "technology",
            "status": "scheduled",
            "comments": [
              {
                "date": "2024-01-15T10:30:00.000Z",
                "body": "Great insights!",
                "persona": "StartupFan"
              }
            ],
            "upvotes": 0
          }
        ]
      }
      // ... 6 more days
    ]
  },
  "stats": {
    "weekRange": {
      "start": "Mon Jan 15 2024",
      "end": "Sun Jan 21 2024"
    },
    "postsGenerated": 14,
    "personasUpdated": 3,
    "dailyLimit": {
      "current": 3,
      "max": 4
    }
  }
}
```

**Business Logic:**

1. **Daily Limit Check**: Maximum 4 calendars per day
2. **Date Calculation**:
   - First calendar: Starts from this Monday
   - Subsequent calendars: Start from day after last calendar ended
3. **Persona Distribution**: Posts evenly distributed among active
   personas
4. **Post Code Generation**: Unique sequential codes starting from
   max + 1
5. **Karma Update**: Each persona gets +10 karma per post
6. **Past Date Filtering**: Only generates for current and future
   dates
7. **Work Days Mode**: If `numberOfDays=5`, only Monday-Friday

**AI Generation Process:**

1. Constructs detailed prompt with client context
2. Calls Claude Sonnet 4.5 via Liara AI proxy
3. Parses JSON response (removes markdown blocks)
4. Validates structure (7 days, proper post distribution)
5. Extracts posts and updates database
6. Updates persona karma and post lists

**Status Codes:**

- `200` - Success
- `400` - Validation error or no active personas
- `404` - Client not found
- `429` - Daily limit exceeded
- `500` - Server or AI generation error
- `503` - AI service unavailable

**Rate Limiting:**

- 4 calendars per 24 hours
- Automatic reset after 24 hours
- Returns `resetTime` when limit reached

---

## 🗄 Database Schema

### Client Model

```javascript
{
  // Basic Information
  name: String (required),
  info: String,

  // Configuration
  targetSubreddits: [String],
  gptQueries: [String],

  // Analytics
  totalUpvotes: Number (default: 0),
  engagedUsers: Number (default: 0),

  // Rate Limiting
  dailyCalendarLimit: {
    lastTime: Date (default: now),
    count: Number
  },

  // Posts Collection
  posts: [{
    code: Number (unique, indexed, required),
    publishDate: Date,
    title: String,
    body: String,
    persona: String,
    subreddit: String,
    status: String,
    comments: [{
      date: Date,
      body: String,
      persona: String
    }],
    upvotes: Number (default: 0)
  }],

  // Personas Collection
  personas: [{
    name: String (required),
    active: Boolean (default: true),
    subreddit: String,
    tone: String,
    posts: [Number], // Array of post codes
    karma: Number (default: 0),
    createdAt: Date (default: now)
  }],

  // Calendars Collection
  calendars: [{
    startDate: Date,
    endDate: Date,
    createdAt: Date (default: now),
    days: [{
      date: Date,
      posts: [Number] // Array of post codes
    }]
  }]
}
```

### Indexes

- `posts.code`: Unique index for fast post lookups
- Embedded documents for optimized queries

### Design Patterns

- **Embedded Documents**: Posts, personas, and calendars embedded in
  Client for atomic operations
- **Reference by Code**: Posts referenced by numeric code instead of
  ObjectId for simplicity
- **Denormalization**: Persona names stored in posts for query
  optimization

---

## 🤖 AI Integration

### Configuration

**Provider:** Liara AI (OpenAI Proxy)  
**Model:** Claude Sonnet 4.5  
**Base URL:** `https://ai.liara.ir/api/68f6327e139e10ea2fd32d0a/v1`

### OpenAI Client Setup

```javascript
const openai = new OpenAI({
  baseURL: "https://ai.liara.ir/api/68f6327e139e10ea2fd32d0a/v1",
  apiKey: process.env.LIARA_API_KEY,
});
```

### API Call Parameters

```javascript
{
  model: "anthropic/claude-sonnet-4.5",
  messages: [{ role: "user", content: prompt }],
  temperature: 0.8,
  max_tokens: 16000
}
```

### Prompt Engineering

The `utils/aiPrompt.js` function generates structured prompts
including:

- **Client Context**: Name, description, industry
- **Target Subreddits**: Where to post
- **GPT Queries**: Content guidelines
- **Persona Details**: Names, tones, subreddits
- **Calendar Parameters**: Days, posts per day, date range
- **Existing Content**: To avoid repetition
- **Post Code Sequence**: Starting code for new posts
- **Current Date**: For past/future date handling

**Expected AI Response Format:**

```json
{
  "startDate": "2024-01-15T00:00:00.000Z",
  "endDate": "2024-01-21T23:59:59.999Z",
  "days": [
    {
      "date": "2024-01-15T00:00:00.000Z",
      "posts": [
        {
          "code": 101,
          "publishDate": "2024-01-15T09:00:00.000Z",
          "title": "...",
          "body": "...",
          "persona": "PersonaName",
          "subreddit": "technology",
          "status": "scheduled",
          "comments": [...],
          "upvotes": 0
        }
      ]
    }
  ]
}
```

### Error Handling

- **ECONNREFUSED**: AI service unavailable (503)
- **429**: Rate limit exceeded
- **JSON Parse Error**: Invalid AI response format
- **Empty Response**: AI returned no content
- **Invalid Structure**: Missing required fields

---

## 💼 Business Logic

### Daily Calendar Limit System

**Rules:**

- Maximum 4 calendars per 24 hours
- Counter resets automatically after 24 hours
- Limit tracked per client in `dailyCalendarLimit` field

**Implementation:**

```javascript
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const timeDiff = now - lastTime;
const isDayPassed = timeDiff >= ONE_DAY_MS;

if (isDayPassed) {
  newCount = 1; // Reset
} else if (currentCount >= 4) {
  return 429; // Limit exceeded
} else {
  newCount = currentCount + 1;
}
```

### Persona Distribution Algorithm

**Goal:** Evenly distribute posts among active personas

```javascript
const totalPostsNeeded = numberOfDays * postsPerDay;
const postsPerPersona = Math.floor(
  totalPostsNeeded / activePersonas.length,
);
const extraPosts = totalPostsNeeded % activePersonas.length;

// First N personas get postsPerPersona + 1
// Remaining personas get postsPerPersona
```

**Example:**

- 14 posts needed (7 days × 2 posts)
- 3 active personas
- Distribution: 5, 5, 4 posts

### Karma System

**Rules:**

- +10 karma per post created
- Automatically calculated during calendar generation
- Stored in persona object

```javascript
const karmaGained = newPersonaPosts.length * 10;
persona.karma += karmaGained;
```

### Date Calculation Logic

**First Calendar:**

- Starts from this Monday (start of current week)

**Subsequent Calendars:**

- Start from day after last calendar's `endDate`
- Always generates 7 full days
- Filters past dates automatically

**Work Days Mode:**

- If `numberOfDays = 5`, filters to Monday-Friday only
- Still generates 7 days but only populates weekdays

### Post Code Management

**Rules:**

- Sequential numeric IDs starting from 1
- Unique across all posts
- Indexed for fast lookups

**Generation:**

```javascript
const maxCode = Math.max(...posts.map((p) => p.code || 0));
const nextCode = maxCode + 1;
```

---

## 🔒 Error Handling

### Error Response Format

**Standard Error:**

```json
{
  "success": false,
  "error": "Human-readable error message",
  "message": "Detailed error (dev mode only)"
}
```

**Validation Error:**

```json
{
  "success": false,
  "error": "Validation error",
  "details": ["Field X is required", "Field Y must be..."]
}
```

**Rate Limit Error:**

```json
{
  "success": false,
  "error": "Daily limit reached",
  "message": "You have reached the daily limit...",
  "resetTime": "2024-01-16T10:00:00.000Z",
  "currentCount": 4,
  "limit": 4
}
```

### HTTP Status Codes

| Code | Meaning               | Usage                            |
| ---- | --------------------- | -------------------------------- |
| 200  | OK                    | Successful GET/POST/DELETE       |
| 201  | Created               | Resource created (persona)       |
| 400  | Bad Request           | Validation error, invalid format |
| 404  | Not Found             | Client/persona not found         |
| 409  | Conflict              | Duplicate persona name           |
| 429  | Too Many Requests     | Daily limit exceeded             |
| 500  | Internal Server Error | Server/database error            |
| 503  | Service Unavailable   | AI service down                  |

### MongoDB Error Handling

```javascript
// CastError - Invalid ObjectId
if (error.name === "CastError") {
  return res.status(400).json({
    success: false,
    error: "Invalid ID format",
  });
}

// ValidationError - Schema validation failed
if (error.name === "ValidationError") {
  return res.status(400).json({
    success: false,
    error: "Validation error",
    details: Object.values(error.errors).map((e) => e.message),
  });
}
```

### Logging Strategy

All endpoints use emoji-prefixed console logs:

- `📝` - Info/Starting operation
- `✅` - Success
- `❌` - Error
- `⚠️` - Warning
- `🔍` - Searching/Finding
- `🔄` - Processing/Updating
- `🤖` - AI operation
- `📊` - Statistics/Summary

---

## 🚀 Deployment

### Prerequisites

- Node.js 18+ on server
- MongoDB instance (Atlas recommended)
- Liara AI account or OpenAI API key
- PM2 for process management (optional)

### Deployment Steps

#### 1. Prepare Production Environment

```bash
# Install PM2 globally
npm install -g pm2

# Set NODE_ENV
export NODE_ENV=production
```

#### 2. Configure Environment Variables

Create `.env` file with production values:

```bash
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/reddit-mastermind
LIARA_API_KEY=your_production_api_key
ALLOWED_ORIGINS=https://your-frontend-domain.com
```

#### 3. Start with PM2

```bash
# Start application
pm2 start server.js --name reddit-api

# Save PM2 process list
pm2 save

# Setup auto-restart on server reboot
pm2 startup
```

#### 4. Monitor Application

```bash
# View logs
pm2 logs reddit-api

# Monitor resources
pm2 monit

# Restart application
pm2 restart reddit-api
```

### Docker Deployment (Optional)

**Dockerfile:**

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
```

**docker-compose.yml:**

```yaml
version: "3.8"

services:
  api:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongo:27017/reddit-mastermind
      - LIARA_API_KEY=${LIARA_API_KEY}
    depends_on:
      - mongo

  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

volumes:
  mongo-data:
```

**Deploy:**

```bash
docker-compose up -d
```

### Health Check Endpoint (Recommended)

Add to your server:

```javascript
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});
```

---

## 🧪 Testing

### Manual Testing with cURL

**Create Persona:**

```bash
curl -X POST http://localhost:5000/api/createPersona \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TestUser",
    "subreddit": "technology",
    "tone": "Professional & Helpful"
  }'
```

**Generate Calendar:**

```bash
curl -X POST http://localhost:5000/api/calendar/generate \
  -H "Content-Type: application/json" \
  -d '{
    "numberOfDays": 7,
    "postsPerDay": 1
  }'
```

**Get Client Data:**

```bash
curl http://localhost:5000/api/getClientData
```

### Automated Testing (Future Enhancement)

Consider adding:

- **Jest** for unit tests
- **Supertest** for API endpoint tests
- **MongoDB Memory Server** for test database

---

## 🤝 Contributing

### Development Workflow

1. **Fork the repository**
2. **Create feature branch**

   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make changes**

   - Follow existing code structure
   - Add JSDoc comments
   - Use emoji logging
   - Handle all errors

4. **Test thoroughly**

   - Test all endpoints
   - Verify MongoDB operations
   - Check AI integration

5. **Commit with meaningful messages**

   ```bash
   git commit -m "feat: add persona filtering endpoint"
   ```

6. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

### Code Style Guidelines

**Route Handler Structure:**

```javascript
router.post("/endpoint", async (req, res) => {
  try {
    // 1. VALIDATION
    // 2. FIND CLIENT
    // 3. BUSINESS LOGIC
    // 4. DATABASE UPDATE
    // 5. SUCCESS RESPONSE
  } catch (error) {
    // ERROR HANDLING
  }
});
```

**Logging Standards:**

```javascript
console.log("📝 Starting operation...");
console.log("✅ Operation successful");
console.error("❌ Error occurred:", error);
```

**Error Response Pattern:**

```javascript
return res.status(400).json({
  success: false,
  error: "User-friendly message",
  details: additionalInfo,
});
```

---

## 📝 TODO / Future Enhancements

- [ ] Add unit tests with Jest
- [ ] Implement API authentication (JWT)
- [ ] Add rate limiting per IP
- [ ] Create health check endpoint
- [ ] Add logging middleware (Morgan/Winston)
- [ ] Implement post scheduling service
- [ ] Add webhook support for post status updates
- [ ] Create admin dashboard endpoints
- [ ] Implement analytics aggregation pipeline
- [ ] Add backup/restore functionality
- [ ] Support multiple clients
- [ ] Add Redis caching layer
- [ ] Implement real Reddit API integration
- [ ] Add email notifications for limits

---

## 🐛 Known Issues

1. **Single Client Limitation**: Currently supports only one client
   per database
2. **No Authentication**: API is open without auth (add JWT in
   production)
3. **No Request Validation Middleware**: Manual validation in each
   route
4. **Hardcoded AI Limits**: Token limits and temperature hardcoded
5. **No Database Migrations**: Schema changes require manual updates
6. **Timezone Issues**: Daily limit reset based on server time (should
   use client timezone)

---

## 📄 License

This project is proprietary software. All rights reserved.

---

## 👥 Authors

**Your Team Name**

- Backend Development
- AI Integration
- Database Architecture

---

## 🙏 Acknowledgments

- OpenAI for Claude Sonnet 4.5
- Liara for AI proxy services
- MongoDB team for excellent ODM
- Express.js community
- Node.js foundation

---

## 📞 Support

For issues and questions:

- Email: abolfazl021mokhtari@gmail.com

---

---

**Built with ❤️ using Node.js, Express, and AI**
