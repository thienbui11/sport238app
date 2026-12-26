@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem MAY CU: dong goi du lieu, anh, .env thanh mot tep .zip ngoai man hinh de chuyen may chinh sang may khac.
rem Xem HUONG-DAN-MAY-KHAC.md muc D.
set "PY=python"
py --version >nul 2>nul && set "PY=py"
%PY% tools\chuyen_may.py dong-goi
pause
