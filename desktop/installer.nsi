Unicode true
!include "MUI2.nsh"
!include "x64.nsh"

!define APP_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Bb-02.Typecraft"
Name "Typecraft"
OutFile "..\dist\Typecraft-Setup-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Typecraft"
SetCompressor /SOLID lzma
BrandingText "Typecraft ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Typecraft"
VIAddVersionKey "FileDescription" "Typecraft 安装程序"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Bb-02"

!define MUI_ICON "Typecraft.ico"
!define MUI_UNICON "Typecraft.ico"
!define MUI_WELCOMEPAGE_TITLE "安装 Typecraft"
!define MUI_WELCOMEPAGE_TEXT "离线练习键盘指法、编程和中英文输入。$\r$\n$\r$\n程序将安装到当前用户的个人目录，并添加桌面和开始菜单快捷方式。$\r$\n$\r$\n如果正在使用 Typecraft，请先关闭程序。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Typecraft.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "Typecraft 需要 64 位 Windows。" /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

; Leave an existing user-created shortcut alone, including during uninstall.
!macro AddLink folder marker
  ${IfNot} ${FileExists} "${folder}\Typecraft.lnk"
    ClearErrors
    CreateShortcut "${folder}\Typecraft.lnk" "$INSTDIR\Typecraft.exe"
    ${IfNot} ${Errors}
      WriteRegDWORD HKCU "${APP_KEY}" "${marker}" 1
    ${EndIf}
  ${EndIf}
!macroend

Section "Typecraft"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File "..\Typecraft.exe"
  File /oname=LICENSE.txt "..\LICENSE"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "${APP_KEY}" "DisplayName" "Typecraft"
  WriteRegStr HKCU "${APP_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${APP_KEY}" "Publisher" "Bb-02"
  WriteRegStr HKCU "${APP_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${APP_KEY}" "DisplayIcon" "$INSTDIR\Typecraft.exe"
  WriteRegStr HKCU "${APP_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${APP_KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${APP_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${APP_KEY}" "NoRepair" 1
  !insertmacro AddLink "$SMPROGRAMS" "StartLink"
  !insertmacro AddLink "$DESKTOP" "DesktopLink"
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  ClearErrors
  Delete "$INSTDIR\Typecraft.exe"
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONSTOP "请先关闭 Typecraft，再重新卸载。" /SD IDOK
    Abort
  ${EndIf}
  ReadRegDWORD $0 HKCU "${APP_KEY}" "StartLink"
  ${If} $0 == 1
    Delete "$SMPROGRAMS\Typecraft.lnk"
  ${EndIf}
  ReadRegDWORD $0 HKCU "${APP_KEY}" "DesktopLink"
  ${If} $0 == 1
    Delete "$DESKTOP\Typecraft.lnk"
  ${EndIf}
  DeleteRegKey HKCU "${APP_KEY}"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
