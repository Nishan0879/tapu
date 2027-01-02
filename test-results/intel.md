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
- PASS: status: memory 11.5 of 15.0 GB free, disk 111 GB free
- PASS: phone page answers 
- PASS: helpers: clip notes send shelf music today timer shot find pc
- raw: [["loginwindow","string","1"],["ViewBridgeAuxiliary","string","2"],["universalaccessd","string","2"],["CoreServicesUIAgent","string","1"],["SystemUIServer","string","1"],["Control Center","string","1"],["WindowManager","string","1"],["Dock","string","1"],["CoreLocationAgent","string","1"],["talagentd","string","1"],["Wallpaper","string","1"],["Finder","string","0"],["ViewBridgeAuxiliary","string","2"],["QuickLookUIService (Finder)","string","2"],["AirPlay Screen Mirroring","string","1"],["Dock Extra","string","1"],["TextInputMenuAgent","string","1"],["Spotlight","string","1"],["CursorUIViewService","string","2"],["TextInputSwitcher","string","1"],["UIKitSystem","string","2"],["chronod","string","2"],["Single Sign-On","string","1"],["SoftwareUpdateNotificationManager","string","1"],["IOUIAgent","string","1"],["AppSSODaemon","string","2"],["Wi-Fi","string","1"],["BackgroundTaskManagementAg
- PASS: internet speed and open apps: [{"down":4204.2377869334905,"up":2241.1222287620167},[{"id":"com.apple.TextEdit","name":"TextEdit","mem":49500160}]]
- PASS: an open app closes
- PASS: search finds 89 apps, for example Activity Monitor, AirPort Utility, App Store
- PASS: a screenshot is kept: [["Screenshot 2027-01-02 09.46.57.png","900 × 900"]]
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
- PASS: app quits (308 ms)

```

[1723:0102/094616.671673:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1723:0102/094616.672287:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1723:0102/094616.672309:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1723:0102/094616.672318:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1723:0102/094616.942043:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
2027-01-02 09:46:17.423 Orla[1704:8550] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 09:46:17.426 Orla[1704:8550] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 09:46:17.428 Orla[1704:8550] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 09:46:17.485 Orla[1704:8550] NSWindow does not support nonactivating panel styleMask 0x80
2027-01-02 09:46:18.129 Orla Helper[1727:8792] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 09:46:18.136 Orla Helper[1727:8791] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
2027-01-02 09:46:18.219 Orla Helper[1727:8791] XPC error for connection com.apple.backupd.sandbox.xpc: Connection invalid
(electron) 'safeStorage.decryptString' is deprecated and will be removed. Please use 'safeStorage.decryptStringAsync' instead.
[1789:0102/094619.024344:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1789:0102/094619.026002:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1789:0102/094619.026499:ERROR:ui/gl/gl_display.cc:648] Initialization of all (1) EGL display types failed.
[1789:0102/094619.026536:ERROR:ui/gl/init/gl_initializer_mac.cc:127] GLDisplayEGL::Initialize failed.
[1789:0102/094619.130432:ERROR:components/viz/service/main/viz_main_impl.cc:192] Exiting GPU process due to errors during initialization
[1704:0102/094736.189523:ERROR:base/process/process_mac.cc:45] task_policy_set TASK_CATEGORY_POLICY: (os/kern) invalid argument (4)
[1704:0102/094736.191020:ERROR:base/process/process_mac.cc:90] task_policy_set TASK_SUPPRESSION_POLICY: (os/kern) invalid argument (4)

```
