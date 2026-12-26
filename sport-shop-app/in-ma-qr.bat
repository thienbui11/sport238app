@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem In ma QR dan tai shop: tam lon treo quay + tem tung san pham con hang. Mo trang roi bam Ctrl+P (kho A4).
rem Can SITE_URL trong .env (dia chi web that). Lan dau: pip install segno
set "PY=python"
py --version >nul 2>nul && set "PY=py"
%PY% -c "import segno" >nul 2>nul || %PY% -m pip install segno
%PY% tools\in_ma_qr.py --mo %*
pause
