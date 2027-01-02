# apple-chip

```
ProductName:		macOS
ProductVersion:		26.7.3
BuildVersion:		25G342
arm64
```

- PASS: signature is valid. app-under-test/Orla.app: valid on disk app-under-test/Orla.app: satisfies its Designated Requirement
- PASS: signature of the trackpad part is valid
- PASS: app starts
- PASS: island is at the top edge: 437,0,150,32,1024
- PASS: copy history sees a new copy
- PASS: Mac mode is on
- PASS: island opens: 180,0,664,404
- PASS: music helper runs. volume=100 note= error=
- PASS: volume control: 35
- PASS: status: memory 3.9 of 7.5 GB free, disk 102 GB free
- PASS: phone page answers 
- PASS: helpers: clip notes send shelf music today timer shot find pc
- raw: [["loginwindow","string","1"],["universalaccessd","string","2"],["CoreServicesUIAgent","string","1"],["Dock","string","1"],["SystemUIServer","string","1"],["WindowManager","string","1"],["talagentd","string","1"],["Control Center","string","1"],["Finder","string","0"],["Wallpaper","string","1"],["ViewBridgeAuxiliary","string","2"],["chronod","string","2"],["QuickLookUIService (Finder)","string","2"],["AirPlay Screen Mirroring","string","1"],["TextInputMenuAgent","string","1"],["Dock Extra","string","1"],["Spotlight","string","1"],["CursorUIViewService","string","2"],["CoreLocationAgent","string","1"],["UIKitSystem","string","2"],["SoftwareUpdateNotificationManager","string","1"],["TextInputSwitcher","string","1"],["Accessibility","string","1"],["Single Sign-On","string","1"],["IOUIAgent","string","1"],["AppSSODaemon","string","2"],["Wi-Fi","string","1"],["BackgroundTaskManagementAgent","
- PASS: internet speed and open apps: [{"down":23032.977883096366,"up":1599.3285939968405},[{"id":"com.apple.TextEdit","name":"TextEdit","mem":139411456}]]
- PASS: an open app closes
- PASS: search finds 88 apps, for example Activity Monitor, AirPort Utility, App Store
- PASS: a screenshot is kept: [["Screenshot 2027-01-02 07.47.40.png","900 × 900"]]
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
- PASS: app quits (1080 ms)

```

(electron) 'safeStorage.decryptString' is deprecated and will be removed. Please use 'safeStorage.decryptStringAsync' instead.

```
