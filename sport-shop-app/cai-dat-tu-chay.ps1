# Q6: trang quản trị SPORT 238 tự chạy khi bật máy + biểu tượng "SPORT 238 - Quản trị" trên màn hình.
# Cách chạy: bấm chuột phải vào tệp này → "Run with PowerShell". Gỡ: .\cai-dat-tu-chay.ps1 -Go
# Không cần quyền quản trị Windows. Trang quản trị chạy ẩn (không có cửa sổ đen); nhật ký ở data\may-chu.log.
param(
  [switch]$Go,
  [string]$ThuMuc = ""     # chỉ dùng khi kiểm thử: tạo lối tắt vào thư mục này thay vì Khởi động / Màn hình
)
$ErrorActionPreference = "Stop"
$app = $PSScriptRoot
$khoiDong = if ($ThuMuc) { $ThuMuc } else { [Environment]::GetFolderPath("Startup") }
$manHinh = if ($ThuMuc) { $ThuMuc } else { [Environment]::GetFolderPath("Desktop") }
$lnkChay = Join-Path $khoiDong "SPORT 238 - may chu quan tri.lnk"
$lnkMo = Join-Path $manHinh "SPORT 238 - Quan tri.lnk"
if ($Go) {
  Remove-Item $lnkChay, $lnkMo -ErrorAction SilentlyContinue
  Write-Host "Đã gỡ: trang quản trị không tự chạy khi bật máy nữa, đã xóa biểu tượng trên màn hình."
  exit 0
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host "Máy chưa cài Node.js (nodejs.org). Cài xong rồi chạy lại tệp này."; exit 1 }
$sh = New-Object -ComObject WScript.Shell
$icon = Join-Path $app "public\favicon.ico"
function Tao($duongDan, $vbs, $moTa) {
  $l = $sh.CreateShortcut($duongDan)
  $l.TargetPath = "$env:WINDIR\System32\wscript.exe"
  $l.Arguments = '"' + (Join-Path $app $vbs) + '"'
  $l.WorkingDirectory = $app
  $l.Description = $moTa
  if (Test-Path $icon) { $l.IconLocation = $icon }
  $l.Save()
}
Tao $lnkChay "chay-an.vbs" "Chạy trang quản trị SPORT 238 khi bật máy"
Tao $lnkMo "mo-quan-tri.vbs" "Mở trang quản trị SPORT 238"
Write-Host "Xong:"
Write-Host " - Bật máy là trang quản trị tự chạy (ẩn)."
Write-Host " - Trên màn hình có biểu tượng 'SPORT 238 - Quan tri': bấm đúp để mở."
