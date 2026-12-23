import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const powershell=(script)=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';"+script],{windowsHide:true,encoding:'utf8',env:{...process.env,ACE_NODE:process.execPath}})
const task=String.raw`
$name='AceLap-Local-5175'
$root=(Get-Location).Path
$server=Join-Path $root 'serve.mjs'
$old=Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue
if($old -and ($old.Actions.WorkingDirectory -ne $root -or $old.Description -ne 'AceLap local production server on port 5175')){throw 'A different scheduled task already uses this name.'}
`
export function shortcut(local=false){
 const location=local?'(Get-Location).Path':"[Environment]::GetFolderPath('Desktop')"
 console.log(powershell(`
 $path=Join-Path (${location}) 'AceLap.lnk'
 $target=(Resolve-Path '.\\Launch-AceLap.bat').Path
 $shell=New-Object -ComObject WScript.Shell
 $link=$shell.CreateShortcut($path)
 if((Test-Path -LiteralPath $path) -and $link.TargetPath -ne $target){throw 'Another AceLap shortcut already exists.'}
 $link.TargetPath=$target
 $link.WorkingDirectory=(Get-Location).Path
 $link.Arguments='--play'
 $link.Description='Start AceLap on localhost port 5175'
 $link.Save()
 if($shell.CreateShortcut($path).TargetPath -ne $target){throw 'Shortcut verification failed'}
 Write-Output $path
 `).trim())
}
export function install(){
 console.log(powershell(task+String.raw`
 $user=[Security.Principal.WindowsIdentity]::GetCurrent().Name
 $principal=New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
 $trigger=New-ScheduledTaskTrigger -AtLogOn -User $user
 $action=New-ScheduledTaskAction -Execute $env:ACE_NODE -WorkingDirectory $root -Argument ('"'+$server+'" --host')
 $settings=New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 20 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
 Register-ScheduledTask -TaskName $name -Description 'AceLap local production server on port 5175' -Principal $principal -Trigger $trigger -Action $action -Settings $settings -Force | Out-Null
 $saved=Get-ScheduledTask -TaskName $name -TaskPath '\'
 if($saved.Actions.WorkingDirectory -ne $root -or $saved.Settings.RestartCount -lt 1){throw 'Task verification failed'}
 Write-Output 'Login startup and recovery registered.'
 `).trim())
}
export function scheduled(){
 try{return powershell(task+"if($old){Start-ScheduledTask -TaskName $name -TaskPath '\\';Write-Output 'started'}").trim()==='started'}
 catch{return false}
}

