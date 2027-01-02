# intel

```
ProductName:		macOS
ProductVersion:		15.8.3
BuildVersion:		24H241
x86_64
```

- PASS: signature is valid. app-under-test/Orla.app: valid on disk app-under-test/Orla.app: satisfies its Designated Requirement
- PASS: signature of the trackpad part is valid
- PASS: app starts
- PASS: island is at the top edge: 885,0,150,32,1920
- PASS: copy history sees a new copy
- PASS: Mac mode is on
- PASS: island opens: 628,0,664,404
- PASS: music helper runs. volume=0 note= error=
- PASS: volume control: 35
- PASS: status: memory 11.7 of 15.0 GB free, disk 111 GB free
- PASS: phone page answers 
- PASS: helpers: clip notes send shelf music today timer shot find pc
- raw: [["loginwindow","string","1"],["ViewBridgeAuxiliary","string","2"],["universalaccessd","string","2"],["WindowManager","string","1"],["SystemUIServer","string","1"],["CoreServicesUIAgent","string","1"],["Control Center","string","1"],["Dock","string","1"],["Single Sign-On","string","1"],["Wallpaper","string","1"],["ViewBridgeAuxiliary","string","2"],["QuickLookUIService (PID 415)","string","2"],["Finder","string","0"],["Dock Extra","string","1"],["CoreLocationAgent","string","1"],["talagentd","string","1"],["AirPlay Screen Mirroring","string","1"],["TextInputMenuAgent","string","1"],["UIKitSystem","string","2"],["Spotlight","string","1"],["chronod","string","2"],["TextInputSwitcher","string","1"],["CursorUIViewService","string","2"],["IOUIAgent","string","1"],["SoftwareUpdateNotificationManager","string","1"],["AppSSODaemon","string","2"],["Wi-Fi","string","1"],["BackgroundTaskManagementA
- PASS: internet speed and open apps: [{"down":12556.827150749803,"up":1677.9794790844514},[{"id":"com.apple.TextEdit","name":"TextEdit","mem":49623040}]]
- PASS: an open app closes
- PASS: search finds 89 apps, for example Activity Monitor, AirPort Utility, App Store
- PASS: a screenshot is kept: [["Screenshot 2027-01-02 07.47.17.png","900 × 900"]]
- PASS: text in the picture: {"words":4} "Order 2048 is ready"
- PASS: microphone off and on
- PASS: the notes of Tapu are here
- PASS: the old calendar link: Paste your calendar link again. This copy of Orla cannot open the saved one.
- PASS: the trackpad part runs and answers: {"can":true,"on":true,"pads":0,"edges":[3,1,4,3],"key":1,"allowed":true}
- PASS: the settings of Tapu Edge are here
- PASS: one copy of the trackpad part
- PASS: after the user allows Orla in Accessibility, the trackpad part sees it: {"can":true,"on":true,"pads":0,"edges":[3,1,4,3],"key":1,"allowed":true}
- PASS: "Change the edges": still one copy
- PASS: the trackpad part comes back after a crash
- PASS: the switch stops it
- PASS: a slide shows in the island
- PASS: a corner opens Orla (try 1)
- PASS: island closes
- PASS: no page errors 
- PASS: app still runs at the end
- PASS: app quits (305 ms)

```

[1546:0102/074639.469194:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1546:0102/074639.470726:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1546:0102/074639.470749:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1546:0102/074639.470758:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1546:0102/074639.521308:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
2027-01-02 07:46:39.577 Orla[1544:7541] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 07:46:39.578 Orla[1544:7541] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 07:46:39.579 Orla[1544:7541] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 07:46:39.698 Orla[1544:7541] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 07:46:39.783 Orla Helper[1548:7647] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 07:46:39.784 Orla Helper[1548:7648] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 07:46:39.792 Orla Helper[1548:7647] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
(electron) 'safeStorage.decryptString' is deprecated and will be removed. Please use 'safeStorage.decryptStringAsync' instead.
[1567:0102/074639.891347:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1567:0102/074639.891877:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1567:0102/074639.891896:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1567:0102/074639.891905:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1567:0102/074639.981711:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization

```
