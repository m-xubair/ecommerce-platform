#!/bin/bash

echo "🚀 Setting up TikTok Shops Manager..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL is not installed. Please install MySQL first."
    exit 1
fi

echo "✅ Node.js and MySQL are installed"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install server dependencies
echo "📦 Installing server dependencies..."
cd server
npm install

# Create .env file for server
if [ ! -f .env ]; then
    echo "📝 Creating server .env file..."
    cp env.example .env
    echo "⚠️  Please update server/.env with your database credentials"
fi

# Install client dependencies
echo "📦 Installing client dependencies..."
cd ../client
npm install

# Create .env file for client
if [ ! -f .env ]; then
    echo "📝 Creating client .env file..."
    cp env.example .env
fi

cd ..

echo ""
echo "🎉 Setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Update server/.env with your MySQL credentials"
echo "2. Start MySQL service"
echo "3. Run: npm run setup-db"
echo "4. Run: npm run seed"
echo "5. Run: npm run dev"
echo ""
echo "🔑 Default login credentials:"
echo "   Admin: admin@tiktokshops.com / admin123"
echo "   Manager: manager@tiktokshops.com / manager123"
echo ""
echo "🌐 The application will be available at:"
echo "   Frontend: http://localhost:3000"
echo "   Backend: http://localhost:5000"
