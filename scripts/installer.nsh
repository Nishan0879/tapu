; Orla takes the place of Tapu and Tapu Edge, the two programs that it was before.
!define RUNKEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define EDGEKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TapuEdge"

!macro customInit
  ; the folder of Tapu becomes the folder of Orla
  StrCpy $0 $INSTDIR "" -5
  ${If} $0 == "\Tapu"
    StrCpy $INSTDIR $INSTDIR -5
    StrCpy $INSTDIR "$INSTDIR\Orla"
  ${EndIf}
  ; ask Tapu and Tapu Edge to close, so that they save their data
  FindWindow $0 "TapuEdgeMain"
  ${If} $0 <> 0
    SendMessage $0 0x0111 202 0 /TIMEOUT=2000
  ${EndIf}
  nsExec::Exec 'taskkill /IM Tapu.exe'
  Pop $0
  ${If} $0 == 0
    Sleep 1500
    nsExec::Exec 'taskkill /F /IM Tapu.exe'
    Pop $0
  ${EndIf}
!macroend

!macro customInstall
  ; if one of the old programs starts with Windows, Orla starts with Windows
  ReadRegStr $0 HKCU "${RUNKEY}" "electron.app.Tapu"
  ReadRegStr $1 HKCU "${RUNKEY}" "TapuEdge"
  ${If} "$0$1" != ""
    WriteRegStr HKCU "${RUNKEY}" "electron.app.Orla" '"$INSTDIR\Orla.exe"'
    DeleteRegValue HKCU "${RUNKEY}" "electron.app.Tapu"
    DeleteRegValue HKCU "${RUNKEY}" "TapuEdge"
  ${EndIf}
  ; keep the settings of Tapu Edge, then remove it: it is a part of Orla now
  ReadRegStr $0 HKCU "${EDGEKEY}" "UninstallString"
  ${If} $0 != ""
    ClearErrors
    ReadRegDWORD $1 HKCU "Software\Orla\Edge" "Width"
    ${If} ${Errors}
      nsExec::Exec 'reg copy "HKCU\Software\TapuEdge" "HKCU\Software\Orla\Edge" /f'
      Pop $1
    ${EndIf}
    ExecWait '$0 /S'
  ${EndIf}
  ClearErrors
!macroend

!macro customUnInstall
  ${IfNot} ${isUpdated}
    DeleteRegValue HKCU "${RUNKEY}" "electron.app.Orla"
    DeleteRegKey HKCU "Software\Orla"
  ${EndIf}
!macroend
