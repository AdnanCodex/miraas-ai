Unicode True
Name "Miraas AI"
OutFile "Miraas_AI_Setup.exe"
InstallDir "$LOCALAPPDATA\MiraasAI"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Miraas AI"
VIAddVersionKey "CompanyName" "Muhammad Adnan"
VIAddVersionKey "FileDescription" "Miraas AI - Islamic Inheritance Calculator"
VIAddVersionKey "FileVersion" "1.0.0.0"
VIAddVersionKey "LegalCopyright" "Muhammad Adnan"
Page directory
Page instfiles
Section "Install"
  SetOutPath "$INSTDIR"
  File "..\frontend\index_en.html"
  File "..\frontend\index_ur.html"
  Rename "$INSTDIR\index_en.html" "$INSTDIR\Miraas_AI.html"
  Rename "$INSTDIR\index_ur.html" "$INSTDIR\Miraas_AI_Urdu.html"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Miraas AI.lnk" "$INSTDIR\Miraas_AI.html"
  CreateDirectory "$SMPROGRAMS\Miraas AI"
  CreateShortcut "$SMPROGRAMS\Miraas AI\Miraas AI.lnk" "$INSTDIR\Miraas_AI.html"
  CreateShortcut "$SMPROGRAMS\Miraas AI\Miraas AI Urdu.lnk" "$INSTDIR\Miraas_AI_Urdu.html"
  CreateShortcut "$SMPROGRAMS\Miraas AI\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
SectionEnd
Section "Uninstall"
  Delete "$INSTDIR\Miraas_AI.html"
  Delete "$INSTDIR\Miraas_AI_Urdu.html"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$DESKTOP\Miraas AI.lnk"
  RMDir /r "$SMPROGRAMS\Miraas AI"
  RMDir "$INSTDIR"
SectionEnd
