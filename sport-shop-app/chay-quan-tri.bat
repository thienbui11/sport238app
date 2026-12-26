@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Trang quan tri SPORT 238 - dong cua so nay la tat
rem Mo trang quan tri tren may shop. Chay thang bang node (khong qua npm) de it loi.

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] May chua cai Node.js. Tai ban LTS tai https://nodejs.org roi bam lai tep nay.
  pause
  exit /b 1
)

rem Cong 3000 dang co trang quan tri khac chay (cua so cu chua dong, hoac cap-nhat-web.bat dang chay): chi mo trinh duyet
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if not errorlevel 1 (
  echo Trang quan tri DA CHAY san o cong 3000 ^(mot cua so khac dang mo^). Mo trinh duyet...
  start "" http://localhost:3000/admin
  echo Neu dang nhap khong duoc: dong het cac cua so den roi bam lai tep nay.
  pause
  exit /b 0
)

if not exist .env echo [CHU Y] Chua co tep .env - dang dung mat khau tam admin123. Chep .env.example thanh .env va dat ADMIN_PASSWORD.
echo Trang quan tri: http://localhost:3000/admin   (dong cua so nay la tat)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000/admin"
node --disable-warning=ExperimentalWarning --env-file-if-exists=.env src/server.js
echo.
echo Trang quan tri da dung. Neu co dong bao loi o tren, chup man hinh gui de sua.
pause
