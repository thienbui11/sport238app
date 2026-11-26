' SPORT 238 - chay trang quan tri AN (khong hien cua so den). Dung khi bat may (cai-dat-tu-chay.ps1).
' Nhat ky: data\may-chu.log . Da co trang quan tri dang chay thi thoi.
Option Explicit
Dim sh, fso, dir, port, rc
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
port = DocCong(dir)
rc = sh.Run("cmd /c netstat -ano | findstr /r /c:"":" & port & " .*LISTENING"" >nul", 0, True)
If rc <> 0 Then
  If Not fso.FolderExists(dir & "\data") Then fso.CreateFolder(dir & "\data")
  sh.Run "cmd /c node --disable-warning=ExperimentalWarning --env-file-if-exists=.env src\server.js >> data\may-chu.log 2>&1", 0, False
End If

Function DocCong(d)
  ' Doc PORT trong tep .env (mac dinh 3000)
  Dim f, line
  DocCong = "3000"
  If fso.FileExists(d & "\.env") Then
    Set f = fso.OpenTextFile(d & "\.env", 1)
    Do Until f.AtEndOfStream
      line = Trim(f.ReadLine)
      If Left(line, 5) = "PORT=" And Len(line) > 5 Then DocCong = Trim(Mid(line, 6))
    Loop
    f.Close
  End If
End Function
