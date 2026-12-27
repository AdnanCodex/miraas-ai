Unicode True
Name "Miraas AI"
OutFile "Miraas_AI_Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\MiraasAI"
RequestExecutionLevel user
SetCompressor /SOLID lzma
Icon "build\icon.ico"
UninstallIcon "build\icon.ico"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Miraas AI"
VIAddVersionKey "CompanyName" "Muhammad Adnan"
VIAddVersionKey "FileDescription" "Miraas AI Setup, offline Islamic inheritance calculator"
VIAddVersionKey "FileVersion" "1.0.0.0"
VIAddVersionKey "LegalCopyright" "Muhammad Adnan"

Page directory
Page instfiles
UninstPage instfiles

Section "Install"
  SetOutPath "$INSTDIR"
  File /r "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Miraas AI.lnk" "$INSTDIR\Miraas AI.exe" "" "$INSTDIR\icon.ico"
  CreateDirectory "$SMPROGRAMS\Miraas AI"
  CreateShortcut "$SMPROGRAMS\Miraas AI\Miraas AI.lnk" "$INSTDIR\Miraas AI.exe" "" "$INSTDIR\icon.ico"
  CreateShortcut "$SMPROGRAMS\Miraas AI\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraasAI" "DisplayName" "Miraas AI"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraasAI" "UninstallString" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraasAI" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraasAI" "Publisher" "Muhammad Adnan"
SectionEnd

Section "Uninstall"
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\Miraas AI.lnk"
  RMDir /r "$SMPROGRAMS\Miraas AI"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiraasAI"
SectionEnd
