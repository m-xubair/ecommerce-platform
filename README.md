# TikTok Shops Manager

A comprehensive e-commerce management system for managing multiple TikTok shops and Amazon accounts.

## Features

- **Multi-Platform Management**: Manage TikTok shops and Amazon accounts from one dashboard
- **Inventory Management**: Track stock levels, SKUs, and product information across all platforms
- **Sales Analytics**: Real-time sales data, revenue tracking, and performance metrics
- **Financial Management**: Profit/loss tracking, expense management, tax calculations (US & Pakistan)
- **Employee Management**: Staff tracking, roles, permissions, and performance
- **Reporting Dashboard**: Comprehensive reports and analytics
- **Multi-Currency Support**: Handle transactions in USD and PKR

## Tech Stack

- **Backend**: Node.js, Express.js, MySQL
- **Frontend**: React.js, Material-UI, Chart.js
- **Database**: MySQL with Sequelize ORM
- **Authentication**: JWT tokens
- **File Upload**: Multer for document management

## Quick Start (Local Dev)

1. **Install Dependencies**
   ```bash
   npm run install-all
   ```

2. **Setup Database**
   ```bash
   npm run setup-db
   ```

3. **Seed Initial Data**
   ```bash
   npm run seed
   ```

4. **Start Development Servers**
   ```bash
   npm run dev
   ```

5. **Open the app**
   - Client: `http://localhost:3000`
   - API health: `http://localhost:5001/api/health`

## Project Structure

```
tiktok-shops-manager/
├── server/                 # Backend API
│   ├── config/            # Database and app configuration
│   ├── controllers/       # Route controllers
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware
│   ├── utils/            # Utility functions
│   └── uploads/          # File uploads
├── client/               # Frontend React app
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API services
│   │   ├── utils/        # Utility functions
│   │   └── styles/       # CSS and styling
└── docs/                 # Documentation
```

## Environment Variables

Create `.env` files in both `server/` and `client/` directories:

### Server (.env)
```
PORT=5001
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tiktok_shops_db
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

### Client (.env)
```
REACT_APP_API_URL=http://localhost:5001/api
```

## Docker (Production-like)

This repo includes Docker for API, MySQL, and the built React app behind Nginx.

### Build and Run
```bash
docker compose build
docker compose up -d
```

### Open
- Client (Nginx): `http://localhost:3000`
- API: `http://localhost:5001/api/health`

### Environment (docker-compose defaults)
- DB_NAME: `tiktok_shops_db`
- DB_USER: `tiktok`
- DB_PASSWORD: `tiktokpw`
- MYSQL_ROOT_PASSWORD: `rootpassword`
- JWT_SECRET: `devsecret`

Override by exporting env vars before `docker compose up`.

### Seed/Setup inside containers
```bash
docker compose exec server npm run setup-db
docker compose exec server npm run seed
# Optional cleanup
docker compose exec server npm run clean-db
```

## Default Login (seeded)

- Email: `admin@tiktokshops.com`  Password: `password123`  (role: super_admin)
- Email: `manager@tiktokshops.com` Password: `password123`
- Email: `employee@tiktokshops.com` Password: `password123`

## API Endpoints

- `GET /api/dashboard` - Dashboard overview
- `GET /api/shops` - List all shops
- `GET /api/inventory` - Inventory management
- `GET /api/sales` - Sales data
- `GET /api/finances` - Financial reports
- `GET /api/employees` - Employee management
- `GET /api/expenses` - Expense tracking

## Troubleshooting

- Port already in use (EADDRINUSE): stop existing processes on 3000/5001 or change ports in env.
- Auth issues: ensure client `.env` has `REACT_APP_API_URL=http://localhost:5001/api` and you are logged in.
- MySQL errors: verify DB credentials in `server/.env` (local) or compose env (Docker).

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License
