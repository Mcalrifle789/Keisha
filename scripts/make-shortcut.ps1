# Creates a Keisha desktop shortcut that launches the double-click .cmd with the app icon.
$ws = New-Object -ComObject WScript.Shell
$desktop = $ws.SpecialFolders.Item("Desktop")
$root = Split-Path -Parent $PSScriptRoot
$lnk = Join-Path $desktop "Keisha.lnk"
$sc = $ws.CreateShortcut($lnk)
$sc.TargetPath = Join-Path $root "Keisha.cmd"
$sc.WorkingDirectory = $root
$sc.IconLocation = (Join-Path $root "web\assets\keisha.ico") + ",0"
$sc.Description = "Keisha - Turn your ideas into projects"
$sc.WindowStyle = 1
$sc.Save()
Write-Output ("Created shortcut: " + $lnk)
