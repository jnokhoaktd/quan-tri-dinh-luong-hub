Set WshShell = CreateObject("WScript.Shell")
Set objHTTP = CreateObject("MSXML2.ServerXMLHTTP.6.0")

On Error Resume Next
objHTTP.open "GET", "http://127.0.0.1:8080/", False
objHTTP.setTimeouts 400, 400, 400, 400
objHTTP.send
serverUp = (Err.Number = 0 And objHTTP.status = 200)
On Error GoTo 0

If Not serverUp Then
  WshShell.Run "node ""C:\Users\huynh\.gemini\antigravity\scratch\chuong2-quan-tri-dinh-luong\server.js""", 0, False
  WScript.Sleep 600
End If

WshShell.Run "http://localhost:8080", 1, False
