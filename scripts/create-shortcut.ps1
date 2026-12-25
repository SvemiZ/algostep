$ErrorActionPreference = 'Stop'

$ProjectDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$ElectronExe = Join-Path $ProjectDir 'node_modules\electron\dist\electron.exe'
$IconPath = Join-Path $ProjectDir 'assets\icon.ico'
$DesktopDir = [Environment]::GetFolderPath('Desktop')
$ShortcutPath = Join-Path $DesktopDir 'AlgoStep 算法步步录.lnk'

if (-not (Test-Path $ElectronExe)) {
    throw "未找到 Electron 可执行文件：$ElectronExe，请先运行 npm install。"
}

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $ElectronExe
$Shortcut.Arguments = "`"$ProjectDir`""
$Shortcut.WorkingDirectory = $ProjectDir
$Shortcut.Description = 'AlgoStep 算法步步录（代码随想录 + Hot 100）'
if (Test-Path $IconPath) {
    $Shortcut.IconLocation = "$IconPath,0"
}
$Shortcut.Save()

Write-Output "已创建桌面快捷方式：$ShortcutPath"
