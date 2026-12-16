# Run in Windows PowerShell 5.1 with -STA after building the desktop package.
param(
    [string]$Executable = (Join-Path (Split-Path $PSScriptRoot) 'Typecraft.exe'),
    [string]$ProbeDirectory
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Desktop' -or [Threading.Thread]::CurrentThread.ApartmentState -ne 'STA') {
    throw 'Run this check with powershell.exe -NoProfile -STA -File desktop\verify-desktop.ps1'
}
if (!$ProbeDirectory) {
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    $session = Join-Path $tempRoot ('Typecraft-check-' + [Guid]::NewGuid().ToString('N'))
    try {
        & (Join-Path $PSHOME 'powershell.exe') -NoProfile -STA -ExecutionPolicy Bypass -File $PSCommandPath -Executable $Executable -ProbeDirectory $session
        if ($LASTEXITCODE -ne 0) { throw 'Desktop verification failed.' }
    } finally {
        # The probe process must exit before its package DLLs can be removed.
        $resolved = [IO.Path]::GetFullPath($session)
        if ((Split-Path $resolved -Parent).TrimEnd('\') -eq $tempRoot.TrimEnd('\') -and
            (Split-Path $resolved -Leaf) -match '^Typecraft-check-[a-f0-9]{32}$') {
            for ($attempt = 0; $attempt -lt 8 -and [IO.Directory]::Exists($resolved); $attempt++) {
                Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
                if ([IO.Directory]::Exists($resolved)) { Start-Sleep -Milliseconds 200 }
            }
        }
    }
    return
}
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class FrameProbe {
    [DllImport("user32.dll")]
    public static extern IntPtr SendMessage(IntPtr window, int message, IntPtr w, IntPtr l);
}
"@

function Test-WindowFrame($window, $view, $frame) {
    # Keep maximized probes offscreen too. Exercise only this isolated test window.
    $bounds = $window.Bounds
    $max = [Drawing.Rectangle]::new($bounds.X, $bounds.Y, $bounds.Width + 180, $bounds.Height + 100)
    [Windows.Forms.Form].GetProperty('MaximizedBounds', [Reflection.BindingFlags]'Instance,NonPublic').SetValue($window, $max, $null)
    $y = [int]$frame.y
    foreach ($hit in @(2, 8, 9, 20, 1)) {
        $x = switch ($hit) {
            2 { [int]$frame.drag }
            1 { [int]$frame.home }
            8 { [int]($window.ClientSize.Width - 2.5 * $frame.button) }
            9 { [int]($window.ClientSize.Width - 1.5 * $frame.button) }
            20 { [int]($window.ClientSize.Width - 0.5 * $frame.button) }
        }
        $p = $window.PointToScreen([Drawing.Point]::new($x, $y))
        $coords = ($p.Y -shl 16) -bor ($p.X -band 65535)
        $actual = [FrameProbe]::SendMessage($window.Handle, 0x84, 0, $coords).ToInt32()
        if ($actual -ne $hit -or $view.Region.IsVisible($x, $y) -ne ($hit -eq 1)) {
            throw "Unexpected title bar hit at $x,$y. Expected $hit, got $actual."
        }
    }
    for ($i = 0; $i -lt 2; $i++) {
        $window.WindowState = 'Maximized'
        $window.WindowState = 'Normal'
        if ($window.Bounds -ne $bounds) { throw "Restore changed window bounds from $bounds to $($window.Bounds)." }
    }
}
[Windows.Forms.Application]::EnableVisualStyles()
$package = [Reflection.Assembly]::LoadFrom((Resolve-Path -LiteralPath $Executable).Path)
$channel = $package.GetType('Typecraft.UpdateChannel')
$projectLink = $channel.GetMethod('IsProjectLink', [Reflection.BindingFlags]'Static,NonPublic')
$repo = 'https://github.com/Bb-02/Programming_TypeTraining'
if (!$projectLink.Invoke($null, @($repo)) -or !$projectLink.Invoke($null, @("$repo/issues/new")) -or
    $projectLink.Invoke($null, @("$repo/other")) -or $projectLink.Invoke($null, @('file:///test'))) {
    throw 'Unexpected project link policy.'
}
$latest = $channel.GetMethod('Latest', [Reflection.BindingFlags]'Static,NonPublic')
$sample = '[{"ref":"refs/tags/v1.10.2"},{"ref":"refs/tags/v1.9.9"},{"ref":"refs/tags/v2.0.0-beta.1"}]'
if ($latest.Invoke($null, @($sample)) -ne '1.10.2') { throw 'Stable version comparison failed.' }
$download = $channel.GetMethod('DownloadAddress', [Reflection.BindingFlags]'Static,NonPublic')
$installed = $package.GetName().Version.ToString(3)
$future = ([string]($package.GetName().Version.Major + 1)) + '.0.0'
if ($download.Invoke($null, @($installed)) -or $download.Invoke($null, @('../main')) -or
    $download.Invoke($null, @($future)) -ne "https://github.com/Bb-02/Programming_TypeTraining/raw/refs/tags/v$future/Typecraft.exe") {
    throw 'Versioned desktop download validation failed.'
}
$session = $ProbeDirectory
[IO.Directory]::CreateDirectory($session) | Out-Null
# Use a harmless next-version executable and an isolated update directory.
# It records only its restart arguments, without opening the user's real profile.
$sampleExe = Join-Path $session 'NextBuild.exe'
$fixture = @"
using System.IO;
using System.Reflection;
[assembly: AssemblyVersion("$future.0")]
class NextBuild {
    static void Main(string[] args) {
        File.WriteAllText(Path.Combine(System.AppDomain.CurrentDomain.BaseDirectory, "started.txt"), string.Join(" ", args));
    }
}
"@
Add-Type -TypeDefinition $fixture -OutputAssembly $sampleExe -OutputType WindowsApplication
$releaseData = @{version=$future; size=(Get-Item $sampleExe).Length; notes='test'; sha256=(Get-FileHash $sampleExe).Hash}
$release = $channel.GetMethod('ReadRelease', [Reflection.BindingFlags]'Static,NonPublic').Invoke($null, @(
    [string](ConvertTo-Json $releaseData), [string]$future))
$installer = $package.GetType('Typecraft.UpdateInstall').GetConstructor([Reflection.BindingFlags]'Instance,NonPublic', $null,
    [type[]]@([string]), $null).Invoke(@([string]$session))
$flags = [Reflection.BindingFlags]'Instance,NonPublic'
$store = $installer.GetType().GetMethod('StorePackage', $flags)
$bytes = [IO.File]::ReadAllBytes($sampleExe)
$bytes[0] = $bytes[0] -bxor 1
$rejected = $false
try { $store.Invoke($installer, @($release, $bytes)) } catch { $rejected = $true }
if (!$rejected -or (Test-Path (Join-Path $session 'Updates/active.json'))) { throw 'Damaged download accepted.' }
$store.Invoke($installer, @($release, [IO.File]::ReadAllBytes($sampleExe)))
if (Test-Path (Join-Path $session 'Updates/active.json')) { throw 'Staging activated the update too early.' }
$token = [guid]::NewGuid().ToString('N')
[IO.File]::WriteAllText((Join-Path $session 'Updates/active.json'), '{"version":')
if ($installer.GetType().GetMethod('LaunchActive', $flags).Invoke($installer, @($null))) { throw 'Corrupt metadata accepted.' }
$installer.GetType().GetMethod('Activate', $flags).Invoke($installer, @($release, $token))
$marker = Join-Path $session ("Updates/" + $future + "/" + $release.sha256.ToLowerInvariant() + "/started.txt")
for ($i = 0; $i -lt 50 -and !(Test-Path $marker); $i++) { Start-Sleep -Milliseconds 100 }
if ([IO.File]::ReadAllText($marker) -ne "--resume-update $token") { throw 'New process lost the recovery token.' }
if (!$installer.GetType().GetMethod('LaunchActive', $flags).Invoke($installer, @($null))) { throw 'Original launcher missed the update.' }
for ($i = 0; $i -lt 50 -and (Get-Item $marker).Length -ne 0; $i++) { Start-Sleep -Milliseconds 100 }
if ((Get-Item $marker).Length -ne 0) { throw 'Regular startup replayed an update session.' }
$method = $package.GetType('Typecraft.Program').GetMethod('PrepareAssets', [Reflection.BindingFlags]'Static,NonPublic')
$assets = $method.Invoke($null, @([string]$session))
$site = Join-Path $assets 'site'
foreach ($file in @('LICENSE', 'assets/audio/README.md', 'assets/fonts/OFL-NotoSansSC.txt', 'assets/fonts/OFL-JetBrainsMono.txt')) {
    if (!(Test-Path -LiteralPath (Join-Path $site $file) -PathType Leaf)) { throw "Missing license or credit: $file" }
}
$profile = Join-Path $session 'Profile'
$constructor = $package.GetType('Typecraft.TrainerWindow').GetConstructor([type[]]@([string], [string]))
$form = $constructor.Invoke([object[]]@([string]$assets, [string]$profile))
$form.ShowInTaskbar = $false
$form.StartPosition = 'Manual'
$form.Location = New-Object Drawing.Point(-12000, -12000)
$browser = $form.Controls[0]
$deadline = [DateTime]::UtcNow.AddSeconds(30)
$script:probe = $null
$script:status = $null
$script:failure = $null
$form.add_StartupFailed({ param($message) $script:failure = $message })
$query = @'
(() => {
    const keyboard = document.querySelector('#home-keyboard');
    if (!window.startPageVerified && keyboard && window.TypeTopicDashboard &&
        !document.querySelector('#dashboard').hidden && document.activeElement === keyboard) {
        keyboard.click();
        const chapters = document.querySelectorAll('#topic [data-topic-chapter]');
        window.themeDirectoryVerified = chapters.length === 6 && !document.querySelector('#topic').hidden &&
            !document.querySelector('#code .here') && document.activeElement.id !== 'typing';
        document.querySelector('#dashboard-start').click();
        const lesson = document.querySelector('#topic [data-topic-lesson="home-anchors"]');
        window.lessonDirectoryVerified = !document.querySelector('#topic').hidden &&
            localStorage.getItem('typecraft.selection') === null && lesson.offsetWidth > 0;
        lesson.click();
        window.startPageVerified = document.activeElement.id === 'typing' &&
            document.querySelector('#filename').textContent === 'home_anchors.txt';
        document.querySelector('#menu').click();
        const second = document.querySelector('[data-nav-lesson="home-left"]');
        const here = document.activeElement.dataset.navLesson === 'home-anchors';
        if (here && second) second.click();
        window.drawerVerified = here && document.activeElement.id === 'typing' &&
            document.querySelector('#crumb').textContent === window.TypeCatalog.getLesson('keyboard', 'home-left').title &&
            document.querySelector('#workspace-back').offsetWidth > 0;
        document.querySelector('#open-settings').click();
        window.settingsVerified = document.querySelector('#page-title').textContent === '\u8bbe\u7f6e' &&
            document.querySelector('#practice').hidden && document.querySelector('#settings').offsetWidth > 0 &&
            document.querySelector('.project-card img').naturalWidth > 0 &&
            document.querySelector('#project-repo').href === 'https://github.com/Bb-02/Programming_TypeTraining' &&
            document.querySelector('#project-star').href === document.querySelector('#project-repo').href &&
            document.querySelector('#project-issue').href === document.querySelector('#project-repo').href + '/issues/new' &&
            document.querySelectorAll('.project-card a[target="_blank"][rel~="noopener"]').length === 3 &&
            !document.querySelector('#sound-tone') &&
            Array.from(document.querySelectorAll('#reaction-frequency option'), o => o.textContent).join('/') ===
                '\u4f4e/\u4e2d\u7b49/\u9ad8' &&
            document.querySelectorAll('#reaction-level option').length === 4 &&
            document.querySelector('#settings-back').offsetWidth > 0;
        document.querySelector('#settings-back').click();
    }
    if (!window.packagedVoiceProbe && window.TypeReactions) {
        window.packagedVoiceProbe = Promise.all(TypeReactions.clips.map(clip => new Promise(resolve => {
            const media = new Audio();
            media.onloadedmetadata = () => resolve(media.duration > 0 && Number.isFinite(media.duration));
            media.onerror = () => resolve(false);
            media.src = 'assets/audio/' + clip.file + '.wav';
            media.preload = 'metadata';
            media.load();
        }))).then(results => { window.loadedVoices = results.filter(Boolean).length; });
    }
    const bar = document.querySelector('#window-bar');
    const path = bar.querySelector('.crumbs').getBoundingClientRect();
    const home = bar.querySelector('#workspace-home').getBoundingClientRect();
    const px = n => Math.round(n * devicePixelRatio);
    return JSON.stringify({
        frame: document.documentElement.classList.contains('desktop') && {
            home: px(home.left + 12), drag: px(path.right + 10), y: px(20),
            button: px(parseFloat(getComputedStyle(bar).getPropertyValue('--caption-button')))
        },
        url: location.href,
        languages: document.querySelectorAll('#dashboard-language option').length,
        lessons: window.TypeCatalog.units.reduce((sum, u) => sum + u.lessons.length, 0),
        activities: document.querySelectorAll('#dashboard [data-mode]').length,
        articles: window.TypeArticles.list(undefined, 'passage').length,
        readingChapters: ['classics','fiction'].every(id =>
            window.TypeArticles.groups('zh').find(group => group.id === id)?.lessons.length === 4),
        vocabulary: ['zh','en'].every(scope => window.TypeArticles.list(scope,'vocabulary').length >= 5),
        wordlists: ['zh','en'].every(scope => window.TypeArticles.list(scope,'wordlist').length === 10 &&
            window.TypeArticles.list(scope,'wordlist').every(sheet => {
                const lines = sheet.text.split('\n');
                return lines.length === 8 && lines.every(line => line.split(' ').length === 8) &&
                    lines.join(' ') === sheet.targetWords.join(' ');
            })),
        stl: window.TypeCatalog.unitsFor('cpp').find(unit => unit.id === 'stl')?.lessons.length,
        javaKeywords: window.TypeCatalog.keywords('java').length,
        keyboard: document.querySelector('#keyboard').childElementCount,
        editorThemes: document.querySelectorAll('#editor-theme option').length,
        inputView: Boolean(window.TypeEditorView && document.querySelector('.editor-caret') && document.querySelector('#code .here')),
        correctionModes: document.querySelectorAll('#correction-mode option').length,
        guidedStart: Boolean(window.startPageVerified),
        chapterSelection: Boolean(window.themeDirectoryVerified && window.lessonDirectoryVerified),
        courseNavigation: Boolean(window.drawerVerified),
        settingsReturn: window.settingsVerified && document.activeElement.id === 'typing' && !document.querySelector('#practice').hidden,
        handOverlay: document.querySelectorAll('.tk-keyboard > .tk-overlay .tk-hand .tk-skin[d]').length === 2 &&
            Boolean(document.querySelector('.tk-finger.is-target .tk-edge[d]')),
        soundLevels: window.TypeSound && document.querySelectorAll('#sound-level option').length,
        voices: window.loadedVoices,
        selectedSounds: window.TypeReactions.clips.map(clip => clip.file).sort().join(',') ===
            '01-sigh,07-yes,applause,celebration,cheer,didnt-work,interesting,poppers,well-done',
        installed: document.querySelector('#installed-version').textContent,
        updateOptIn: !document.querySelector('#app-updates').hidden && !document.querySelector('#auto-update').checked,
        practiceStages: window.TypeCatalog.getLesson('cpp', 'home-anchors').stages?.length,
        statementPhases: window.TypeCatalog.getLesson('java', 'dev-validate').steps.length,
        statementLines: window.TypeCatalog.getLesson('cpp', 'stl-sort').code.split('\n').length,
        loadedFaces: Array.from(document.fonts).filter(face => face.status === 'loaded' &&
            (face.family.includes('Typecraft Sans') || face.family.includes('Typecraft Mono'))).length,
        ready: Boolean(window.TypeEngine && document.querySelector('#code').textContent.length)
    });
})()
'@
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 150
$timer.Add_Tick({
    try {
        if ([DateTime]::UtcNow -gt $deadline) { throw "Timed out waiting for the packaged training UI. Last state: $script:lastReply" }
        if (!$browser.CoreWebView2 -or $browser.CoreWebView2.Source -ne 'https://typecraft.example/index.html') { return }
        if ($script:probe) {
            if (!$script:probe.IsCompleted) { return }
            $reply = $script:probe.GetAwaiter().GetResult()
            $script:probe = $null
            if ($reply -ne 'null') {
                $script:lastReply = $reply
                $state = $reply | ConvertFrom-Json | ConvertFrom-Json
                if ($state.ready -and $state.languages -eq 4 -and $state.lessons -eq 427 -and
                    $state.activities -eq 4 -and $state.articles -eq 18 -and $state.readingChapters -and
                    $state.vocabulary -and $state.wordlists -and $state.stl -eq 19 -and
                    $state.javaKeywords -ge 51 -and $state.keyboard -gt 0 -and $state.editorThemes -eq 4 -and
                    $state.inputView -and $state.correctionModes -eq 2 -and $state.loadedFaces -eq 2 -and
                    $state.chapterSelection -and $state.guidedStart -and $state.courseNavigation -and $state.settingsReturn -and
                    $state.handOverlay -and $state.soundLevels -eq 4 -and $state.practiceStages -eq 4 -and
                    $state.statementPhases -ge 3 -and $state.statementLines -ge 12 -and $state.voices -eq 9 -and $state.selectedSounds -and
                    $state.installed -eq "v$installed" -and $state.updateOptIn -and $state.frame) {
                    $timer.Stop()
                    Test-WindowFrame $form $browser $state.frame
                    $script:status = $state
                    $form.Close()
                    return
                }
            }
        }
        $script:probe = $browser.CoreWebView2.ExecuteScriptAsync($query)
    } catch {
        $script:failure = $_
        $timer.Stop()
        $form.Close()
    }
})
try {
    $timer.Start()
    [Windows.Forms.Application]::Run($form)
} finally {
    $timer.Dispose()
    $form.Dispose()
}
if ($script:failure) { throw $script:failure }
if (!$script:status) { throw 'The desktop window closed before the training UI was ready.' }
$script:status
