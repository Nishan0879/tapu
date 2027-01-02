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
- PASS: status: memory 11.8 of 15.0 GB free, disk 111 GB free
- PASS: phone page answers 
- PASS: helpers: clip notes send shelf music today timer shot find pc
- raw: [["loginwindow","string","1"],["ViewBridgeAuxiliary","string","2"],["universalaccessd","string","2"],["SystemUIServer","string","1"],["CoreServicesUIAgent","string","1"],["Control Center","string","1"],["WindowManager","string","1"],["Dock","string","1"],["CoreLocationAgent","string","1"],["talagentd","string","1"],["Finder","string","0"],["ViewBridgeAuxiliary","string","2"],["Wallpaper","string","1"],["QuickLookUIService (Finder)","string","2"],["TextInputMenuAgent","string","1"],["AirPlay Screen Mirroring","string","1"],["Dock Extra","string","1"],["chronod","string","2"],["TextInputSwitcher","string","1"],["UIKitSystem","string","2"],["Spotlight","string","1"],["CursorUIViewService","string","2"],["Single Sign-On","string","1"],["SoftwareUpdateNotificationManager","string","1"],["IOUIAgent","string","1"],["AppSSODaemon","string","2"],["Wi-Fi","string","1"],["BackgroundTaskManagementAg
- PASS: internet speed and open apps: [{"down":905839.3075356416,"up":17009.775967413443},[{"id":"com.apple.TextEdit","name":"TextEdit","mem":49369088}]]
- PASS: an open app closes
- PASS: search finds 89 apps, for example Activity Monitor, AirPort Utility, App Store
- PASS: a screenshot is kept: [["Screenshot 2027-01-02 04.26.20.png","900 × 900"]]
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
- PASS: a corner opens Orla
- PASS: island closes
- PASS: no page errors 
- PASS: app still runs at the end
- PASS: app quits

```
[1447:0102/042537.737241:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1447:0102/042537.737596:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1447:0102/042537.737616:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1447:0102/042537.737643:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.

[1447:0102/042538.142378:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
2027-01-02 04:25:38.478 Orla[1442:7247] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 04:25:38.479 Orla[1442:7247] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 04:25:38.481 Orla[1442:7247] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 04:25:38.647 Orla[1442:7247] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 04:25:38.979 Orla Helper[1452:7441] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 04:25:38.979 Orla Helper[1452:7449] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 04:25:38.986 Orla Helper[1452:7449] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
[1476:0102/042539.622979:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1476:0102/042539.623527:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1476:0102/042539.623556:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1476:0102/042539.623572:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
(electron) 'safeStorage.decryptString' is deprecated and will be removed. Please use 'safeStorage.decryptStringAsync' instead.
[1476:0102/042539.861119:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
[1442:0102/042655.684570:ERROR:base/process/process_mac.cc:45] task_policy_set TASK_CATEGORY_POLICY: (os/kern) invalid argument (4)
[1442:0102/042655.684823:ERROR:base/process/process_mac.cc:90] task_policy_set TASK_SUPPRESSION_POLICY: (os/kern) invalid argument (4)

```
