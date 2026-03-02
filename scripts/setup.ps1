# Microfinance Loan Collections - Setup Script
Write-Host "Setting up project..." -ForegroundColor Cyan

# 1. Install dependencies
Write-Host "`nInstalling dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) { exit 1 }

# 2. Generate Prisma client
Write-Host "`nGenerating Prisma client..." -ForegroundColor Yellow
npx prisma generate
if ($LASTEXITCODE -ne 0) { exit 1 }

# 3. Create database (apply migrations)
Write-Host "`nCreating database..." -ForegroundColor Yellow
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { exit 1 }

# 4. Seed database
Write-Host "`nSeeding database..." -ForegroundColor Yellow
npm run db:seed
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`nSetup complete!" -ForegroundColor Green
Write-Host "Run: npm run dev" -ForegroundColor Cyan
Write-Host "Login: admin@microfinance.local / ChangeMe123!" -ForegroundColor Cyan
