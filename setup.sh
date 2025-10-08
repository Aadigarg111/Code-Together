#!/bin/bash

echo ""
echo "========================================"
echo "  Real-Time Collaborative IDE Setup"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org"
    exit 1
fi

echo "[1/6] Checking Node.js version..."
node --version
echo ""

echo "[2/6] Installing server dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install server dependencies"
    exit 1
fi
echo ""

echo "[3/6] Installing client dependencies..."
cd client
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install client dependencies"
    exit 1
fi
cd ..
echo ""

echo "[4/6] Checking environment file..."
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "Created .env file from template"
        echo "IMPORTANT: Edit .env file with your credentials before running!"
    else
        echo "WARNING: No .env.example file found"
    fi
else
    echo ".env file already exists"
fi
echo ""

echo "[5/6] Setup complete!"
echo ""
echo "========================================"
echo "  Next Steps:"
echo "========================================"
echo ""
echo "1. Edit .env file with your credentials:"
echo "   - MongoDB Atlas URI"
echo "   - JWT secrets"
echo "   - OpenAI API key (optional)"
echo ""
echo "2. Start the development servers:"
echo "   npm run dev"
echo ""
echo "3. Open your browser:"
echo "   http://localhost:3000"
echo ""
echo "========================================"
echo ""
