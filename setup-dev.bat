@echo off
cd /d "%~dp0"

echo Stopping Node processes...
taskkill /F /IM node.exe 2>nul
ping -n 3 127.0.0.1 >nul

echo Installing dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 (
  echo npm install failed
  pause
  exit /b 1
)

echo Generating Prisma client...
call npx prisma generate
if errorlevel 1 (
  echo Prisma generate failed - retrying with EPERM workaround...
  ping -n 4 127.0.0.1 >nul
  call npx prisma generate
)
if errorlevel 1 (
  echo Prisma generate failed. Try running this script as Administrator.
  pause
  exit /b 1
)

echo Applying migrations...
call npx prisma migrate deploy
if errorlevel 1 (
  echo Migrate failed, trying db push...
  call npx prisma db push
)

echo Seeding database...
call npm run db:seed

echo Starting dev server...
call npm run dev

pause
