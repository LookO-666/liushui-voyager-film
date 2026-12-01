param([string]$Source, [string]$Output, [int]$Width, [int]$Height, [uint32]$Bitrate)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.StorageFolder, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType=WindowsRuntime]
$null = [Windows.Media.Transcoding.PrepareTranscodeResult, Windows.Media.Transcoding, ContentType=WindowsRuntime]
$null = [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType=WindowsRuntime]
$null = [Windows.Media.MediaProperties.VideoEncodingQuality, Windows.Media.MediaProperties, ContentType=WindowsRuntime]
$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetParameters().Count -eq 1 }
$op = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$progress = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' } | Select-Object -First 1
function Read-Async($instance, [type]$type) {
    $task = $op.MakeGenericMethod($type).Invoke($null, @($instance))
    return $task.GetAwaiter().GetResult()
}
$sourcePath = (Resolve-Path -LiteralPath $Source).Path
$outputPath = [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path $Output))
$src = Read-Async ([Windows.Storage.StorageFile]::GetFileFromPathAsync($sourcePath)) ([Windows.Storage.StorageFile])
$folder = Read-Async ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync([System.IO.Path]::GetDirectoryName($outputPath))) ([Windows.Storage.StorageFolder])
$dst = Read-Async ($folder.CreateFileAsync([System.IO.Path]::GetFileName($outputPath), [Windows.Storage.CreationCollisionOption]::FailIfExists)) ([Windows.Storage.StorageFile])
$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp4([Windows.Media.MediaProperties.VideoEncodingQuality]::HD720p)
$profile.Audio = $null
$profile.Video.Width = $Width
$profile.Video.Height = $Height
$profile.Video.Bitrate = $Bitrate
$profile.Video.FrameRate.Numerator = 30
$profile.Video.FrameRate.Denominator = 1
$profile.Video.PixelAspectRatio.Numerator = 1
$profile.Video.PixelAspectRatio.Denominator = 1
$transcoder = [Windows.Media.Transcoding.MediaTranscoder]::new()
$transcoder.AlwaysReencode = $true
$result = Read-Async ($transcoder.PrepareFileTranscodeAsync($src, $dst, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if (-not $result.CanTranscode) { throw "Windows transcoder: $($result.FailureReason)" }
$task = $progress.MakeGenericMethod([double]).Invoke($null, @($result.TranscodeAsync()))
$null = $task.GetAwaiter().GetResult()
Get-Item -LiteralPath $outputPath | Select-Object Name, Length
