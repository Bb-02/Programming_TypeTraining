[CmdletBinding()]
param([string]$WebView2Sdk)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$version = '1.0.1661.34'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) {
    throw 'Install .NET Framework 4.8 on 64-bit Windows to build the desktop application.'
}

if ($WebView2Sdk) {
    $locations = @((Resolve-Path -LiteralPath $WebView2Sdk).Path)
} else {
    $packageCache = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { Join-Path $env:USERPROFILE '.nuget\packages' }
    $locations = @(Join-Path $packageCache "microsoft.web.webview2\$version")
    $vsRoot = Join-Path $env:ProgramFiles 'Microsoft Visual Studio\2022'
    if (Test-Path -LiteralPath $vsRoot) {
        foreach ($edition in (Get-ChildItem -Directory -LiteralPath $vsRoot)) {
            $locations += Join-Path $edition.FullName 'Common7\IDE\Extensions\Microsoft\Web Live Preview'
        }
    }
}

$core = $forms = $loader = $null
foreach ($sdk in $locations) {
    foreach ($subdirectory in @('.', 'lib\net45', 'lib\net462')) {
        $lib = Join-Path $sdk $subdirectory
        $coreFile = Join-Path $lib 'Microsoft.Web.WebView2.Core.dll'
        $formsFile = Join-Path $lib 'Microsoft.Web.WebView2.WinForms.dll'
        if (!(Test-Path -LiteralPath $coreFile -PathType Leaf) -or !(Test-Path -LiteralPath $formsFile -PathType Leaf)) { continue }
        if ([Diagnostics.FileVersionInfo]::GetVersionInfo($coreFile).FileVersion -ne $version) { continue }
        foreach ($native in @('runtimes\win-x64\native\WebView2Loader.dll', 'build\native\x64\WebView2Loader.dll')) {
            $nativeFile = Join-Path $sdk $native
            if (Test-Path -LiteralPath $nativeFile -PathType Leaf) {
                $core = $coreFile
                $forms = $formsFile
                $loader = $nativeFile
                break
            }
        }
        if ($loader) { break }
    }
    if ($loader) { break }
}
if (!$loader) {
    throw "Supply the extracted Microsoft.Web.WebView2 $version NuGet package with -WebView2Sdk. Package: https://www.nuget.org/packages/Microsoft.Web.WebView2/$version"
}

$desktop = Join-Path $root 'desktop'
$result = Join-Path $root 'Typecraft.exe'
$temporary = Join-Path $root ('.Typecraft-' + [Guid]::NewGuid().ToString('N') + '.exe')
$flags = @(
    '/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001',
    "/out:$temporary", "/win32icon:$desktop\Typecraft.ico", "/win32manifest:$desktop\app.manifest",
    '/reference:System.dll', '/reference:System.Core.dll', '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
    '/reference:System.Net.Http.dll', '/reference:System.Web.Extensions.dll',
    "/reference:$core", "/reference:$forms",
    "/resource:$core,sdk.Microsoft.Web.WebView2.Core.dll",
    "/resource:$forms,sdk.Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$loader,sdk.WebView2Loader.dll"
)
foreach ($notice in @('LICENSE.txt', 'NOTICE.txt')) {
    $file = Join-Path $desktop "licenses\Microsoft.Web.WebView2-$version\$notice"
    $flags += "/resource:$file,notice.$notice"
}
# Use the same entry point as WebView2. Only ship local app files, never
# untracked working files, test profiles or documentation screenshots.
$entry = Get-Content -LiteralPath (Join-Path $root 'index.html') -Raw -Encoding UTF8
$assets = @('index.html', 'LICENSE', 'assets/audio/README.md', 'assets/fonts/README.md',
    'assets/fonts/OFL-NotoSansSC.txt', 'assets/fonts/OFL-JetBrainsMono.txt')
foreach ($match in [regex]::Matches($entry, '(?:src|href)="([^"]+)"')) {
    $asset = $match.Groups[1].Value
    if ($asset -notmatch '^(src|assets)/([a-z0-9_-]+/)*[a-z0-9_-]+\.(js|css|svg)$') {
        throw "Unexpected app resource: $asset"
    }
    $assets += $asset
}
$assets += @('assets/fonts/NotoSansSC.woff2', 'assets/fonts/JetBrainsMono.woff2')
foreach ($name in @('01-sigh', '07-yes', 'applause', 'celebration', 'cheer', 'didnt-work', 'interesting', 'poppers', 'well-done')) {
    $assets += "assets/audio/$name.wav"
}
foreach ($asset in ($assets | Sort-Object -Unique)) {
    $file = Join-Path $root $asset
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing frontend file: $file" }
    $flags += "/resource:$file,site.$asset"
}
$flags += Join-Path $desktop 'Program.cs'
$flags += Join-Path $desktop 'WindowFrame.cs'
$flags += Join-Path $desktop 'TrainerWindow.cs'
$flags += Join-Path $desktop 'UpdateChannel.cs'
$flags += Join-Path $desktop 'UpdateInstall.cs'

try {
    & $compiler @flags
    if ($LASTEXITCODE -ne 0) { throw "C# compiler exited with code $LASTEXITCODE." }
    if ([IO.File]::Exists($result)) {
        [IO.File]::Replace($temporary, $result, [System.Management.Automation.Language.NullString]::Value)
    } else {
        [IO.File]::Move($temporary, $result)
    }
    $release = [ordered]@{
        version = [Reflection.AssemblyName]::GetAssemblyName($result).Version.ToString(3)
        notes = (Get-Content -LiteralPath (Join-Path $desktop 'release-notes.txt') -Encoding UTF8 -Raw).Trim()
        sha256 = (Get-FileHash -LiteralPath $result -Algorithm SHA256).Hash
        size = (Get-Item -LiteralPath $result).Length
    }
    [IO.File]::WriteAllText((Join-Path $desktop 'release.json'), (ConvertTo-Json $release), (New-Object Text.UTF8Encoding($false)))
    Get-Item -LiteralPath $result | Select-Object FullName, Length
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
}
