@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem MAY MOI: keo tha tep SPORT238-chuyen-may-....zip vao tep nay (hoac de .zip ngoai man hinh roi bam dup tep nay).
rem Can cai truoc: Node.js, Python. Xem HUONG-DAN-MAY-KHAC.md muc D.
where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] May chua cai Node.js. Mo PowerShell go: winget install OpenJS.NodeJS.LTS   roi lam lai.
  pause
  exit /b 1
)
set "PY=python"
py --version >nul 2>nul && set "PY=py"
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo [LOI] May chua cai Python. Mo PowerShell go: winget install Python.Python.3.13   roi lam lai.
  pause
  exit /b 1
)
%PY% tools\chuyen_may.py cai-dat "%~1"
pause
