# SarahaApp

A secure and feature-rich Node.js backend application for user authentication, messaging, and email notifications with advanced security features.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Usage](#usage)
- [Security](#security)
- [Database Models](#database-models)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

- **User Authentication & Authorization**
  - JWT-based authentication
  - Role-based access control (RBAC)
  - Secure password hashing with bcrypt
  - Token revocation management

- **Messaging System**
  - Create, read, and manage messages
  - User-to-user communication

- **Email Services**
  - Automated email notifications
  - Email template support
  - Scheduled email jobs via cron

- **File Management**
  - File uploads with Multer
  - Cloudinary integration for image storage
  - Support for multiple file extensions

- **Security Features**
  - JWT token security
  - CORS protection
  - Rate limiting to prevent abuse
  - Helmet.js for HTTP header security
  - Crypto encryption for sensitive data
  - Input validation using Joi schema validation

- **Caching & Performance**
  - Redis caching with Upstash
  - Improved response times

- **Authentication Methods**
  - Traditional email/password login
  - Google OAuth integration

## 🛠️ Tech Stack

- **Runtime**: Node.js v22.20.0
- **Framework**: Express.js 5.2.1
- **Database**: MongoDB (Mongoose 9.2.0)
- **Authentication**: JWT (jsonwebtoken 9.0.3)
- **Password Hashing**: Bcrypt 6.0.0
- **Caching**: Redis 5.11.0
- **File Upload**: Multer 2.1.1
- **Cloud Storage**: Cloudinary 2.9.0
- **Email**: Nodemailer 8.0.1
- **Validation**: Joi 18.0.2
- **Security**: Helmet 8.1.0, Express Rate Limit 8.3.2
- **Scheduled Tasks**: node-cron 4.2.1
- **OAuth**: Google Auth Library 10.5.0

## 📦 Prerequisites

- Node.js v22.20.0 or higher
- MongoDB database
- Redis server or Upstash Redis account
- Cloudinary account (for image storage)
- Email service credentials (for Nodemailer)
- Google OAuth credentials (optional, for OAuth integration)

## 🚀 Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd SarahaApp
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

4. **Configure your environment** (see [Configuration](#configuration) section)

5. **Start the server**

   ```bash
   # Development mode with hot reload
   npm run dev

   # Production mode
   npm start
   ```

## ⚙️ Configuration

Create a `.env` file in the root directory with the following variables:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://your-mongodb-connection-string
MONGODB_NAME=saraha

# JWT
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRATION=24h

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Cloudinary
CLOUDINARY_NAME=your-cloudinary-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Redis
REDIS_URL=your-redis-url
REDIS_TOKEN=your-redis-token

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

## 📁 Project Structure

```
SarahaApp/
├── config/
│   └── config.services.js          # Configuration services
├── src/
│   ├── index.js                    # Application entry point
│   ├── index.controller.js         # Main controller
│   ├── common/
│   │   ├── enum/                   # Enumeration files
│   │   │   ├── cacheSubject.js
│   │   │   ├── emailEnum.js
│   │   │   ├── fileExt.js
│   │   │   ├── gender.js
│   │   │   ├── multerFilePaths.js
│   │   │   ├── provider.js
│   │   │   └── role.js
│   │   ├── middleWare/             # Express middleware
│   │   │   ├── authentication.js
│   │   │   ├── authorization.js
│   │   │   ├── checkEmail.js
│   │   │   ├── corsOptions.js
│   │   │   ├── multer.js
│   │   │   ├── rate-limit.js
│   │   │   └── validation.js
│   │   └── utils/                  # Utility functions
│   │       ├── cloudinary.js
│   │       ├── cronJob.js
│   │       ├── validationRules.js
│   │       ├── email/
│   │       │   ├── email.config.js
│   │       │   ├── email.event.js
│   │       │   ├── email.service.js
│   │       │   └── emailTemplate.js
│   │       ├── secuerity/
│   │       │   ├── crypto.securety.js
│   │       │   ├── hash.securety.js
│   │       │   └── jwt.sevices.js
│   │       └── successResponse/
│   │           └── response.js
│   ├── DB/
│   │   ├── connection.js           # Database connection
│   │   ├── DB.services.js
│   │   ├── models/
│   │   │   ├── user.js            # User schema
│   │   │   ├── message.js         # Message schema
│   │   │   └── revokeTokens.js    # Token revocation schema
│   │   └── redis/
│   │       ├── redis.connection.js
│   │       └── redis.services.js
│   └── module/
│       ├── users/                 # User management module
│       │   ├── user.controller.js
│       │   ├── users.services.js
│       │   ├── user.validation.Schema.js
│       │   └── services.helpers.js
│       └── message/               # Messaging module
│           ├── message.controller.js
│           ├── message.services.js
│           └── messages.schema.js
├── uploads/                        # Local file uploads directory
│   └── users/
└── package.json
```

## 📚 API Documentation

### Authentication Endpoints

- **Register**: `POST /api/auth/register`
- **Login**: `POST /api/auth/login`
- **Logout**: `POST /api/auth/logout`
- **Refresh Token**: `POST /api/auth/refresh`

### User Endpoints

- **Get Profile**: `GET /api/users/profile`
- **Update Profile**: `PUT /api/users/profile`
- **Delete Account**: `DELETE /api/users/account`

### Message Endpoints

- **Get Messages**: `GET /api/messages`
- **Send Message**: `POST /api/messages`
- **Delete Message**: `DELETE /api/messages/:id`

## 🔐 Security

This application implements multiple security layers:

- **Authentication**: JWT-based token authentication
- **Authorization**: Role-based access control
- **Password Security**: Bcrypt hashing with salt rounds
- **API Security**: Helmet.js headers, CORS protection
- **Rate Limiting**: Prevents brute force and DDoS attacks
- **Input Validation**: Joi schema validation for all inputs
- **Encryption**: Crypto utilities for sensitive data
- **Token Revocation**: Blacklist system for invalidated tokens

## 💾 Database Models

### User Model

- Email, password, profile information
- Role-based access (admin, user, etc.)
- Gender and provider information
- Timestamps

### Message Model

- Sender and receiver references
- Message content
- Read status
- Timestamps

### Revoked Tokens Model

- Tracks revoked/invalidated JWT tokens
- Expiration tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

---

**Note**: This is an active development project. For issues, feature requests, or contributions, please open an issue or submit a pull request.
