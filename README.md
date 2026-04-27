# QR Studio Backend API

A Node.js/Express backend API for the QR Studio QR code generator application.

## Features

- 🔐 User authentication with JWT
- 📱 QR code generation with customization options
- 🖼️ Logo support for QR codes
- 💾 QR code storage and management
- 🌐 Public/private QR code sharing
- 📊 Download tracking
- 🛡️ Security with rate limiting and input validation

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- **No database required!** (Uses file-based JSON storage)

### Installation & Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Start the backend:**
```bash
npm run dev  # Development with auto-reload
# or
npm start    # Production
```

3. **Serve the frontend:**
```bash
# In a separate terminal, from the project root:
python -m http.server 3000
```

4. **Open your browser:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

### First Time Setup

1. Register a new account using the frontend
2. Generate your first QR code
3. View your saved QR codes in the "My QR Codes" section

## Data Storage

This application uses **file-based JSON storage** for simplicity:
- `data/users.json` - User accounts
- `data/qrcodes.json` - QR code data
- `uploads/logos/` - Logo images

**No database setup required!** Perfect for development and small deployments.

### Installation & Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment:**
```bash
cp .env.example .env
# Edit .env with your MongoDB connection string
```

3. **Start the backend:**
```bash
npm run dev  # Development with auto-reload
# or
npm start    # Production
```

4. **Serve the frontend:**
```bash
# In a separate terminal, from the project root:
python -m http.server 3000
```

5. **Open your browser:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

### First Time Setup

1. Register a new account using the frontend
2. Generate your first QR code
3. View your saved QR codes in the "My QR Codes" section

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Security**: Helmet, CORS, Rate Limiting
- **Validation**: Express Validator

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Ezekiel-02/QR-SCAN-TECH.git
cd QR-SCAN-TECH
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/qr-studio
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
FRONTEND_URL=http://localhost:3000
```

4. Start MongoDB (if running locally)

5. Start the server:
```bash
# Development
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:3001`

## API Endpoints

### Authentication

#### POST /api/auth/register
Register a new user account.

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### POST /api/auth/login
Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### GET /api/auth/profile
Get current user profile (requires authentication).

#### PUT /api/auth/profile
Update user profile (requires authentication).

### QR Code Generation

#### POST /api/qr/generate
Generate a new QR code.

**Request Body:**
```json
{
  "content": "https://example.com",
  "contentType": "url",
  "size": 512,
  "errorCorrection": "M",
  "foregroundColor": "#000000",
  "backgroundColor": "#FFFFFF",
  "isPublic": false,
  "tags": ["website", "marketing"]
}
```

**File Upload:** `logo` (optional) - Image file for QR code center

#### GET /api/qr/my-codes
Get user's QR codes (requires authentication).

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `type`: Filter by content type
- `search`: Search in content

#### GET /api/qr/:id
Get specific QR code by ID.

#### PUT /api/qr/:id
Update QR code metadata (requires authentication, owner only).

#### DELETE /api/qr/:id
Delete QR code (requires authentication, owner only).

#### GET /api/qr/public/list
Get public QR codes (no authentication required).

### Health Check

#### GET /api/health
Check API health status.

## QR Code Content Types

- **url**: Plain URLs
- **text**: Plain text content
- **email**: Email with optional subject and body
- **wifi**: WiFi network credentials

## Error Correction Levels

- **L**: Low (7% damage recovery)
- **M**: Medium (15% damage recovery) - Default
- **Q**: Quartile (25% damage recovery)
- **H**: High (30% damage recovery)

## Security Features

- JWT authentication
- Password hashing with bcrypt
- Rate limiting (100 requests per 15 minutes per IP)
- Input validation and sanitization
- CORS protection
- Helmet security headers
- File upload restrictions (5MB limit, image types only)

## Development

### Running Tests
```bash
npm test
```

### Code Structure
```
├── middleware/          # Authentication middleware
├── models/             # MongoDB models
├── routes/             # API route handlers
├── uploads/            # File upload directory
├── server.js           # Main application file
├── package.json        # Dependencies and scripts
└── .env.example        # Environment variables template
```

## Deployment

1. Set up production environment variables
2. Use a process manager like PM2
3. Set up MongoDB database
4. Configure reverse proxy (nginx recommended)
5. Enable SSL/TLS

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details