using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Typecraft
{
    internal sealed class TrainerWindow : WindowFrame
    {
        private const string Host = "typecraft.example";
        private const int UseImmersiveDarkMode = 20;
        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
        private readonly string site;
        private readonly string profile;
        private readonly WebView2 browser;
        private bool showingError;
        private bool checkingUpdate;
        private readonly UpdateInstall updates;
        private UpdateChannel.Release offered, staged;
        private bool downloading;
        public event Action<string> StartupFailed;

        public TrainerWindow(string assets, string profile)
        {
            this.site = Path.Combine(assets, "site");
            this.profile = profile;
            updates = new UpdateInstall(Path.GetDirectoryName(profile));
            CoreWebView2Environment.SetLoaderDllFolderPath(assets);

            Text = Program.Title;
            Icon = Icon.ExtractAssociatedIcon(typeof(Program).Assembly.Location);
            StartPosition = FormStartPosition.CenterScreen;
            Rectangle area = Screen.FromPoint(Cursor.Position).WorkingArea;
            MinimumSize = new Size(Math.Min(area.Width, 390), Math.Min(area.Height, 440));
            Size = new Size(Math.Min(area.Width, 1360), Math.Min(area.Height, 900));
            BackColor = Color.FromArgb(21, 25, 29);
            browser = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
            Controls.Add(browser);
            AttachFrame(browser);
            Shown += InitializeBrowser;
        }

        protected override void OnHandleCreated(EventArgs args)
        {
            base.OnHandleCreated(args);
            int useDarkFrame = SystemInformation.HighContrast ? 0 : 1;
            DwmSetWindowAttribute(Handle, UseImmersiveDarkMode, ref useDarkFrame, sizeof(int));
            if (useDarkFrame != 0) {
                int color = ColorTranslator.ToWin32(BackColor);
                DwmSetWindowAttribute(Handle, 35, ref color, sizeof(int)); // DWMWA_CAPTION_COLOR
            }
        }

        private async void InitializeBrowser(object sender, EventArgs args)
        {
            try
            {
                var environment = await CoreWebView2Environment.CreateAsync(null, profile);
                if (IsDisposed || Disposing) return;
                await browser.EnsureCoreWebView2Async(environment);
                if (IsDisposed || Disposing) return;
                var core = browser.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping(Host, site, CoreWebView2HostResourceAccessKind.Deny);
                core.Settings.IsStatusBarEnabled = false;
                core.WebMessageReceived += OnBrowserMessage;
                core.NewWindowRequested += (s, e) => {
                    e.Handled = true;
                    if (!e.IsUserInitiated || !UpdateChannel.IsProjectLink(e.Uri)) return;
                    try {
                        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(e.Uri) { UseShellExecute = true });
                    }
                    catch (System.ComponentModel.Win32Exception) {
                        MessageBox.Show(this, "无法打开默认浏览器，请手动访问 " + e.Uri, Program.Title);
                    }
                };
                core.NavigationStarting += (s, e) => {
                    Uri address;
                    e.Cancel = !Uri.TryCreate(e.Uri, UriKind.Absolute, out address)
                        || address.Scheme != Uri.UriSchemeHttps || address.Host != Host;
                };
                core.NavigationCompleted += (s, e) => {
                    if (!e.IsSuccess && e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                        Failed(e.WebErrorStatus.ToString());
                };
                core.Navigate("https://" + Host + "/index.html");
            }
            catch (Exception error) { Failed(error.Message); }
        }

        private async void OnBrowserMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            Uri source;
            if (!Uri.TryCreate(e.Source, UriKind.Absolute, out source) ||
                source.GetLeftPart(UriPartial.Path) != "https://" + Host + "/index.html") return;
            string command;
            try { command = e.TryGetWebMessageAsString(); }
            catch (ArgumentException) { return; }
            if (command != null && command.StartsWith("frame:", StringComparison.Ordinal))
                SetFrame(command);
            else if (command == "update:init")
            {
                Reply("ready", UpdateChannel.Installed);
                if (Program.ResumeToken != null) { Reply("resume", Program.ResumeToken); Program.ResumeToken = null; }
            }
            else if (command == "update:check" && !checkingUpdate)
            {
                checkingUpdate = true;
                try {
                    string latest = await UpdateChannel.CheckAsync();
                    offered = UpdateChannel.DownloadAddress(latest) == null ? null : await UpdateChannel.GetReleaseAsync(latest);
                    Reply("checked", latest);
                    if (offered != null) Reply("release", offered);
                }
                catch (InvalidOperationException error) { Reply("error", error.Message); }
                catch (Exception) { Reply("error", "暂时无法检查更新，请检查网络后重试。"); }
                finally { checkingUpdate = false; }
            }
            else if (command != null && command.StartsWith("update:download:", StringComparison.Ordinal) && !downloading)
            {
                string version = command.Substring("update:download:".Length);
                if (UpdateChannel.DownloadAddress(version) == null) return;
                downloading = true;
                try {
                    var release = offered != null && offered.version == version ? offered : await UpdateChannel.GetReleaseAsync(version);
                    await updates.StageAsync(release);
                    staged = release;
                    Reply("staged", version);
                }
                catch (InvalidOperationException error) { Reply("error", error.Message); }
                catch (System.IO.InvalidDataException) { Reply("error", "安装包校验失败，请重新下载。"); }
                catch (Exception) { Reply("error", "下载未完成，请检查网络与磁盘空间后重试。"); }
                finally { downloading = false; }
            }
            else if (command != null && command.StartsWith("update:restart:", StringComparison.Ordinal) && staged != null)
            {
                try {
                    updates.Activate(staged, command.Substring("update:restart:".Length));
                    Close();
                }
                catch (Exception) { Reply("error", "未能启动新版。你的练习已保存，可稍后重试。"); }
            }
        }

        private void Reply(string state, object value)
        {
            if (IsDisposed || Disposing || browser.IsDisposed) return;
            var json = new System.Web.Script.Serialization.JavaScriptSerializer();
            browser.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { channel = "updates", state, value }));
        }

        private void Failed(string message)
        {
            if (IsDisposed || Disposing || showingError) return;
            showingError = true;
            if (StartupFailed == null)
                Program.ShowFallback(this, Path.Combine(site, "index.html"), message);
            else
                StartupFailed(message);
            Close();
        }
    }
}
