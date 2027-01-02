# Talks to Windows for Orla: music, volume, brightness, full-screen check.
# Reads one JSON command per line, writes one JSON message per line. ASCII only, Windows PowerShell 5.1.
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$script:out = New-Object System.IO.StreamWriter([Console]::OpenStandardOutput(), $utf8)
$script:out.AutoFlush = $true
$in = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), $utf8)
function Send($o) { $script:out.WriteLine((ConvertTo-Json -InputObject $o -Compress -Depth 4)) }

$audioOk = $false
try {
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace Orla {
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr p); int UnregisterControlChangeNotify(IntPtr p); int GetChannelCount(out uint n);
    int SetMasterVolumeLevel(float db, ref Guid ctx); int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
    int GetMasterVolumeLevel(out float db); int GetMasterVolumeLevelScalar(out float level);
    int SetChannelVolumeLevel(uint c, float db, ref Guid ctx); int SetChannelVolumeLevelScalar(uint c, float level, ref Guid ctx);
    int GetChannelVolumeLevel(uint c, out float db); int GetChannelVolumeLevelScalar(uint c, out float level);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid ctx); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
  }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice { int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator { int EnumAudioEndpoints(int flow, int mask, out IntPtr p); int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d); }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }
  public static class Win {
    [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int s);
    static IAudioEndpointVolume Ep() { return Ep(0); }
    // 0: sound out, 1: microphone
    static IAudioEndpointVolume Ep(int flow) {
      IMMDevice d; object o; Guid iid = typeof(IAudioEndpointVolume).GUID;
      Marshal.ThrowExceptionForHR(((IMMDeviceEnumerator)(object)new MMDeviceEnumerator()).GetDefaultAudioEndpoint(flow, 1, out d));
      Marshal.ThrowExceptionForHR(d.Activate(ref iid, 23, IntPtr.Zero, out o));
      return (IAudioEndpointVolume)o;
    }
    public static int Volume() { float v; Marshal.ThrowExceptionForHR(Ep().GetMasterVolumeLevelScalar(out v)); return (int)Math.Round(v * 100); }
    public static bool Muted() { bool m; Marshal.ThrowExceptionForHR(Ep().GetMute(out m)); return m; }
    public static void SetVolume(int v) { Guid g = Guid.Empty; Ep().SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, v)) / 100f, ref g); }
    public static void SetMuted(bool m) { Guid g = Guid.Empty; Ep().SetMute(m, ref g); }
    public static bool MicMuted() { bool m; Marshal.ThrowExceptionForHR(Ep(1).GetMute(out m)); return m; }
    public static void SetMicMuted(bool m) { Guid g = Guid.Empty; Ep(1).SetMute(m, ref g); }
    [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, IntPtr extra);
    // Windows key + H: voice typing of Windows
    public static void Dictate() { keybd_event(0x5B, 0, 1, IntPtr.Zero); keybd_event(0x48, 0, 0, IntPtr.Zero); keybd_event(0x48, 0, 2, IntPtr.Zero); keybd_event(0x5B, 0, 3, IntPtr.Zero); }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr w, uint f);
    // The monitor of the window in front: left and top, in pixels
    public static int[] FrontMonitor() { RealPixels(); Info i = new Info(); i.size = Marshal.SizeOf(typeof(Info)); return GetMonitorInfo(MonitorFromWindow(GetForegroundWindow(), 2), ref i) ? new int[] { i.mon.l, i.mon.t } : null; }

    // Brightness of separate monitors, through DDC/CI
    [StructLayout(LayoutKind.Sequential)] struct Rect { public int l, t, r, b; }
    [StructLayout(LayoutKind.Sequential)] struct Info { public int size; public Rect mon, work; public uint flags; }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Physical { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string name; }
    delegate bool EnumProc(IntPtr m, IntPtr dc, IntPtr r, IntPtr p);
    [DllImport("user32.dll")] static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr clip, EnumProc f, IntPtr p);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref Info i);
    [DllImport("dxva2.dll")] static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr m, out uint n);
    [DllImport("dxva2.dll", CharSet = CharSet.Unicode)] static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr m, uint n, [Out] Physical[] p);
    [DllImport("dxva2.dll")] static extern bool DestroyPhysicalMonitor(IntPtr h);
    [DllImport("dxva2.dll")] static extern bool GetMonitorBrightness(IntPtr h, out uint lo, out uint cur, out uint hi);
    [DllImport("dxva2.dll")] static extern bool SetMonitorBrightness(IntPtr h, uint v);
    [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
    // real pixels, also when the monitors have different scales
    static void RealPixels() { try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { } }
    // One row for each monitor: left, top, brightness (0 to 100, or -1 if the monitor does not permit it).
    // With set >= 0, change only the monitor at x, y.
    public static int[][] Monitors(int x, int y, int set) {
      RealPixels();
      System.Collections.Generic.List<int[]> rows = new System.Collections.Generic.List<int[]>();
      EnumProc each = delegate(IntPtr m, IntPtr dc, IntPtr r, IntPtr p) {
        Info i = new Info(); i.size = Marshal.SizeOf(typeof(Info));
        if (!GetMonitorInfo(m, ref i) || (set >= 0 && (i.mon.l != x || i.mon.t != y))) return true;
        int value = -1; uint n;
        if (GetNumberOfPhysicalMonitorsFromHMONITOR(m, out n) && n > 0 && n < 9) {
          Physical[] ph = new Physical[n];
          if (GetPhysicalMonitorsFromHMONITOR(m, n, ph)) {
            uint lo = 0, cur = 0, hi = 0; bool ok = false;
            for (int k = 0; k < 3 && !ok; k++) { ok = GetMonitorBrightness(ph[0].h, out lo, out cur, out hi) && hi > lo; if (!ok) System.Threading.Thread.Sleep(60); }
            if (ok && set >= 0) { cur = lo + (uint)((hi - lo) * Math.Min(100, set) / 100); ok = SetMonitorBrightness(ph[0].h, cur); }
            if (ok) value = (int)Math.Round((cur - lo) * 100.0 / (hi - lo));
            foreach (Physical q in ph) DestroyPhysicalMonitor(q.h);
          }
        }
        rows.Add(new int[] { i.mon.l, i.mon.t, value }); return true;
      };
      EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, each, IntPtr.Zero); GC.KeepAlive(each);
      return rows.ToArray();
    }
    public static bool FullScreen() { int s; return SHQueryUserNotificationState(out s) == 0 && s >= 2 && s <= 4; }
  }
}
'@
  $audioOk = $true
} catch { Send @{ log = 'audio: ' + $_.Exception.Message } }

$mgr = $null
function Await($op, $type) {
  $task = $script:asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(4000)) { throw 'Windows did not answer' }
  $task.Result
}
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $script:asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
  $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
} catch { Send @{ log = 'media: ' + $_.Exception.Message } }

function Bright {
  try { [int](Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1).CurrentBrightness } catch { $null }
}
# PowerShell sees the cover only as an unnamed object without methods, so each method is called through its type.
$null = [Windows.Storage.Streams.IRandomAccessStreamReference, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IInputStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
function SendArt($props, $key) {
  $url = ''
  try {
    $ref = $props.Thumbnail
    if ($null -ne $ref) {
      $op = [Windows.Storage.Streams.IRandomAccessStreamReference].GetMethod('OpenReadAsync').Invoke($ref, $null)
      $s = Await $op ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
      $read = [System.IO.WindowsRuntimeStreamExtensions].GetMethod('AsStreamForRead', [Type[]]@([Windows.Storage.Streams.IInputStream]))
      $net = $read.Invoke($null, [object[]]@(, $s))
      $mem = New-Object System.IO.MemoryStream
      $net.CopyTo($mem); $net.Dispose()
      if ($mem.Length -gt 0 -and $mem.Length -lt 6000000) { $url = [Convert]::ToBase64String($mem.ToArray()) }
    }
  } catch { Send @{ log = 'cover: ' + $_.Exception.Message } }
  Send @{ art = $url; key = $key }
}
$lastKey = ''; $artTries = 0; $session = $null
function Snapshot {
  $m = $null
  if ($script:mgr) {
    try {
      $script:session = $script:mgr.GetCurrentSession()
      if ($script:session) {
        $p = Await ($script:session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $tl = $script:session.GetTimelineProperties()
        $playing = ([string]$script:session.GetPlaybackInfo().PlaybackStatus) -eq 'Playing'
        $pos = $tl.Position.TotalSeconds
        $age = ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds
        if ($playing -and $age -gt 0 -and $age -lt 86400) { $pos += $age }
        $dur = $tl.EndTime.TotalSeconds
        if ($dur -gt 0 -and $pos -gt $dur) { $pos = $dur }
        $key = [string]$p.Title + '|' + [string]$p.Artist
        if ($p.Title) {
          $m = @{ title = [string]$p.Title; artist = [string]$p.Artist; app = [string]$script:session.SourceAppUserModelId; playing = $playing; pos = [math]::Round($pos, 1); dur = [math]::Round($dur, 1); key = $key }
          if ($key -ne $script:lastKey) { $script:lastKey = $key; $script:artTries = 0 }
          # Players often publish the cover a moment after the title, so read it twice.
          if ($script:artTries -eq 0 -or $script:artTries -eq 3) { SendArt $p $key }
          $script:artTries++
        }
      }
    } catch { }
  }
  $o = @{ media = $m; mediaOk = [bool]$script:mgr }
  if ($script:audioOk) {
    try { $o.vol = [Orla.Win]::Volume(); $o.mute = [Orla.Win]::Muted() } catch { }
    try { $o.mic = [Orla.Win]::MicMuted() } catch { }   # no microphone: nothing is sent
    try { $o.full = [Orla.Win]::FullScreen(); if ($o.full) { $o.fullAt = [Orla.Win]::FrontMonitor() } } catch { }
  }
  Send $o
}
# Messages from other apps. Only read while the user has this turned on. Nothing is saved.
$listener = $null; $seen = @{}; $toastAt = [DateTime]::MinValue
function StartToasts {
  try {
    $null = [Windows.UI.Notifications.Management.UserNotificationListener, Windows.UI.Notifications.Management, ContentType = WindowsRuntime]
    $null = [Windows.UI.Notifications.UserNotification, Windows.UI.Notifications, ContentType = WindowsRuntime]
    $l = [Windows.UI.Notifications.Management.UserNotificationListener]::Current
    $access = Await ($l.RequestAccessAsync()) ([Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus])
    if ([string]$access -ne 'Allowed') { throw 'Turn on: Windows Settings, Privacy & security, Notifications.' }
    foreach ($n in (ReadToasts $l)) { $script:seen[[string]$n.Id] = $true }      # do not repeat old messages
    $script:appsFolder = (New-Object -ComObject Shell.Application).NameSpace('shell:AppsFolder')
    $script:listener = $l
  } catch { $script:listener = $null; Send @{ toastError = 'Orla cannot read messages. ' + $_.Exception.Message } }
}
function ReadToasts($l) { Await ($l.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)) ([System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]]) }
function CheckToasts {
  $now = @{}
  try { $list = ReadToasts $script:listener } catch { return }
  foreach ($n in $list) {
    $id = [string]$n.Id; $now[$id] = $true
    if ($script:seen.ContainsKey($id)) { continue }
    try {
      $texts = @($n.Notification.Visual.GetBinding([Windows.UI.Notifications.KnownNotificationBindings]::ToastGeneric).GetTextElements() | ForEach-Object { $_.Text })
      $name = ''; try { $name = [string]$n.AppInfo.DisplayInfo.DisplayName } catch { }
      # the app to open with a click; empty if Windows has no app with this name
      $open = ''; try { $a = [string]$n.AppInfo.AppUserModelId; if ($a -and $script:appsFolder.ParseName($a)) { $open = $a } } catch { }
      if ($texts.Count) { Send @{ toast = @{ open = $open; app = $name; title = [string]$texts[0]; body = [string]$texts[1] } } }
    } catch { }
  }
  $script:seen = $now
}
# The text in a picture, read by Windows on this computer
function ReadPicture($c) {
  $a = @{ id = [int]$c.id; text = ''; error = '' }; $stream = $null
  try {
    $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
    $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
    $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
    if (-not $engine) { throw 'Windows cannot read text in your language. Add English in Windows Settings, Language.' }
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync([string]$c.path)) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $a.text = (@($result.Lines | ForEach-Object { $_.Text }) -join "`n")
  } catch { $a.error = [string]$_.Exception.GetBaseException().Message } finally { if ($stream) { try { $stream.Dispose() } catch { } } }
  Send @{ ocr = $a }
}
function Monitors { try { Send @{ monitors = @([Orla.Win]::Monitors(0, 0, -1) | ForEach-Object { @{ x = $_[0]; y = $_[1]; bright = $_[2] } }) } } catch { Send @{ log = 'monitors: ' + $_.Exception.Message } } }
# Apps with a window, by memory. Browser pages and other parts of an app are counted together.
$appNames = @{}; $notApps = 'explorer', 'TextInputHost', 'ApplicationFrameHost', 'SystemSettings', 'ShellExperienceHost', 'StartMenuExperienceHost', 'SearchHost', 'LockApp', 'Orla', 'OrlaEdge'
function Status {
  $rx = 0; $tx = 0
  try {
    foreach ($n in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
      if ([string]$n.OperationalStatus -ne 'Up' -or -not $n.GetIPProperties().GatewayAddresses.Count) { continue }
      $s = $n.GetIPStatistics(); if ($s.BytesReceived + $s.BytesSent -gt $rx + $tx) { $rx = $s.BytesReceived; $tx = $s.BytesSent }
    }
  } catch { }
  $sum = @{}; $open = @{}
  foreach ($p in [System.Diagnostics.Process]::GetProcesses()) {
    try { $sum[$p.ProcessName] = [long]$sum[$p.ProcessName] + $p.PrivateMemorySize64
      if ($p.MainWindowHandle -ne [IntPtr]::Zero -and $script:notApps -notcontains $p.ProcessName) {
        $open[$p.ProcessName] = $true
        if (-not $script:appNames.ContainsKey($p.ProcessName)) { $d = ''; try { $d = [string]$p.MainModule.FileVersionInfo.FileDescription } catch { }; if (-not $d) { $d = $p.ProcessName }; $script:appNames[$p.ProcessName] = $d }
      } } catch { } finally { $p.Dispose() }
  }
  $top = @($open.Keys | Sort-Object { $sum[$_] } -Descending | Select-Object -First 3 | ForEach-Object { @{ id = $_; name = $script:appNames[$_]; mem = $sum[$_] } })
  Send @{ status = @{ rx = $rx; tx = $tx; apps = $top } }
}
function Run($c) {
  switch ($c.c) {
    'toggle' { if ($script:session) { $null = $script:session.TryTogglePlayPauseAsync() } }
    'next' { if ($script:session) { $null = $script:session.TrySkipNextAsync() } }
    'prev' { if ($script:session) { $null = $script:session.TrySkipPreviousAsync() } }
    'seek' { if ($script:session) { $null = $script:session.TryChangePlaybackPositionAsync([long]([double]$c.v * 10000000)) } }
    'vol' { [Orla.Win]::SetVolume([int]$c.v) }
    'mic' { [Orla.Win]::SetMicMuted([bool]$c.v) }
    'dictate' { Start-Sleep -Milliseconds 120; [Orla.Win]::Dictate() }
    'ocr' { ReadPicture $c }
    'toasts' { if ($c.v) { StartToasts } else { $script:listener = $null } }
    'monitors' { Monitors }
    'monitor' { $null = [Orla.Win]::Monitors([int]$c.x, [int]$c.y, [int]$c.v) }
    'status' { Status }
    # the same as a click on the X of the window, so the app can ask to save
    'closeApp' { foreach ($p in [System.Diagnostics.Process]::GetProcesses()) { if ($p.ProcessName -eq $c.v -and $p.MainWindowHandle -ne [IntPtr]::Zero) { $null = $p.CloseMainWindow() } } }
    'mute' { [Orla.Win]::SetMuted([bool]$c.v) }
    'bright' {
      $w = Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightnessMethods | Select-Object -First 1
      $null = Invoke-CimMethod -InputObject $w -MethodName WmiSetBrightness -Arguments @{ Timeout = [uint32]0; Brightness = [byte]$c.v }
    }
  }
}
Send @{ bright = (Bright) }
Monitors
Send @{ ready = $true }
$next = [DateTime]::MinValue
$read = $in.ReadLineAsync()
while ($true) {
  while ($read.IsCompleted) {
    $line = $read.Result
    if ($null -eq $line) { exit 0 }   # Orla closed
    try { Run (ConvertFrom-Json $line) } catch { Send @{ log = 'command: ' + $_.Exception.Message } }
    $next = [DateTime]::UtcNow.AddMilliseconds(180)
    $read = $in.ReadLineAsync()
  }
  if ($listener -and [DateTime]::UtcNow -ge $toastAt) { CheckToasts; $toastAt = [DateTime]::UtcNow.AddSeconds(2) }
  if ([DateTime]::UtcNow -ge $next) { Snapshot; $next = [DateTime]::UtcNow.AddSeconds(1) }
  Start-Sleep -Milliseconds 60
}
