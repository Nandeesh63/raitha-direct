# 🌾 Raitha Direct — Agritech Platform MVP

A production-ready platform connecting farmers directly to buyers.

## Stack
- **Frontend**: Next.js 15, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Mobile OTP (SMS via Twilio)
- **Storage**: Cloudinary (crop images)

## Project Structure
```
raitha-direct/
├── backend/          # Express + Prisma API server
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── config/
│   └── prisma/
└── frontend/         # Next.js 15 app
    └── src/
        ├── app/
        ├── components/
        ├── lib/
        ├── types/
        └── hooks/
```

## Quick Start

### 1. Database Setup
```bash
# Create PostgreSQL database
createdb raitha_direct

# Copy env files and fill values
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 2. Backend
```bash
cd backend
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

### Backend (`backend/.env`)
```
DATABASE_URL="postgresql://user:password@localhost:5432/raitha_direct"
JWT_SECRET="your-super-secret-jwt-key-min-32-chars"
JWT_REFRESH_SECRET="your-refresh-secret-key"
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your_auth_token"
TWILIO_PHONE_NUMBER="+1234567890"
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
PORT=5000
NODE_ENV=development
OTP_EXPIRY_MINUTES=10
```

### Frontend (`frontend/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME=Raitha Direct
```

## API Endpoints

### Auth
- `POST /api/auth/send-otp` — Send OTP to mobile
- `POST /api/auth/verify-otp` — Verify OTP + issue JWT
- `POST /api/auth/refresh` — Refresh access token
- `POST /api/auth/logout` — Invalidate refresh token

### Crops
- `GET  /api/crops` — List all crops (public, paginated)
- `GET  /api/crops/:id` — Get single crop
- `POST /api/crops` — Create crop listing (auth required)
- `PUT  /api/crops/:id` — Update crop (owner only)
- `DELETE /api/crops/:id` — Delete crop (owner only)
- `GET  /api/crops/my` — Farmer's own crops

### Farmers
- `GET  /api/farmers/profile` — Get own profile
- `PUT  /api/farmers/profile` — Update profile
