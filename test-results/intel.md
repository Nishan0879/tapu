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
- raw: [["loginwindow","string","1"],["ViewBridgeAuxiliary","string","2"],["universalaccessd","string","2"],["SystemUIServer","string","1"],["CoreServicesUIAgent","string","1"],["WindowManager","string","1"],["Control Center","string","1"],["Dock","string","1"],["Wallpaper","string","1"],["ViewBridgeAuxiliary","string","2"],["Finder","string","0"],["QuickLookUIService (Finder)","string","2"],["talagentd","string","1"],["CoreLocationAgent","string","1"],["AirPlay Screen Mirroring","string","1"],["TextInputMenuAgent","string","1"],["Dock Extra","string","1"],["TextInputSwitcher","string","1"],["chronod","string","2"],["UIKitSystem","string","2"],["CursorUIViewService","string","2"],["Spotlight","string","1"],["Single Sign-On","string","1"],["SoftwareUpdateNotificationManager","string","1"],["IOUIAgent","string","1"],["Wi-Fi","string","1"],["AppSSODaemon","string","2"],["BackgroundTaskManagementAg
- PASS: internet speed and open apps: [{"down":13842.860028277115,"up":12570.793779034539},[{"id":"com.apple.TextEdit","name":"TextEdit","mem":49491968}]]
- PASS: an open app closes
- PASS: search finds 89 apps, for example Activity Monitor, AirPort Utility, App Store
- PASS: a screenshot is kept: [["Screenshot 2027-01-02 05.25.45.png","900 × 900"]]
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
- PASS: app quits (504 ms)

```

[1445:0102/052504.060604:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1445:0102/052504.061482:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1445:0102/052504.061515:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1445:0102/052504.061545:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1445:0102/052504.314554:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
2027-01-02 05:25:04.752 Orla[1440:7405] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 05:25:04.754 Orla[1440:7405] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 05:25:04.757 Orla[1440:7405] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 05:25:04.821 Orla[1440:7405] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 05:25:05.168 Orla Helper[1449:7610] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 05:25:05.168 Orla Helper[1449:7602] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 05:25:05.175 Orla Helper[1449:7602] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
(electron) 'safeStorage.decryptString' is deprecated and will be removed. Please use 'safeStorage.decryptStringAsync' instead.
[1490:0102/052505.657061:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1490:0102/052505.657749:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1490:0102/052505.657784:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1490:0102/052505.657801:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1490:0102/052505.732496:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
[1440:0102/052622.499940:ERROR:base/process/process_mac.cc:45] task_policy_set TASK_CATEGORY_POLICY: (os/kern) invalid argument (4)
[1440:0102/052622.501875:ERROR:base/process/process_mac.cc:90] task_policy_set TASK_SUPPRESSION_POLICY: (os/kern) invalid argument (4)

```
