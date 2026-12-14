param([string]$MakeNSIS = 'makensis.exe')
$ErrorActionPreference = 'Stop'
$release = Get-Content -LiteralPath "$PSScriptRoot\desktop\release.json" -Encoding UTF8 -Raw | ConvertFrom-Json
$app = Get-Item -LiteralPath "$PSScriptRoot\Typecraft.exe"
$hash = (Get-FileHash -LiteralPath $app.FullName -Algorithm SHA256).Hash
if ($release.version -notmatch '^\d+\.\d+\.\d+$' -or
    [Reflection.AssemblyName]::GetAssemblyName($app.FullName).Version.ToString(3) -ne $release.version -or
    $app.Length -ne $release.size -or $hash -ne $release.sha256) {
    throw 'Typecraft.exe does not match desktop/release.json. Run build-desktop.ps1 first.'
}

$dist = [IO.Directory]::CreateDirectory("$PSScriptRoot\dist").FullName
& $MakeNSIS /V2 /INPUTCHARSET UTF8 "/DVERSION=$($release.version)" "$PSScriptRoot\desktop\installer.nsi"
if ($LASTEXITCODE -ne 0) { throw 'NSIS build failed.' }
$setup = Get-Item -LiteralPath "$dist\Typecraft-Setup-x64.exe"
$setupHash = (Get-FileHash -LiteralPath $setup.FullName -Algorithm SHA256).Hash
Copy-Item -LiteralPath $app.FullName -Destination $dist -Force
@("$setupHash  $($setup.Name)", "$hash  $($app.Name)") | Set-Content -LiteralPath "$dist\SHA256SUMS.txt" -Encoding ASCII
Write-Host "Typecraft v$($release.version) release files: $dist"
