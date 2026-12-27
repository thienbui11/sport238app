' SPORT 238 - bieu tuong "Quan tri" tren man hinh: trang quan tri chua chay thi bat (an), roi mo trinh duyet.
Option Explicit
Dim sh, fso, dir, port, rc, i
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
port = DocCong(dir)
If Not DangChay(port) Then
  sh.Run "wscript.exe """ & dir & "\chay-an.vbs""", 0, False
  For i = 1 To 30
    WScript.Sleep 500
    If DangChay(port) Then Exit For
  Next
End If
sh.Run "http://localhost:" & port & "/admin"

Function DangChay(p)
  DangChay = (sh.Run("cmd /c netstat -ano | findstr /r /c:"":" & p & " .*LISTENING"" >nul", 0, True) = 0)
End Function

Function DocCong(d)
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
