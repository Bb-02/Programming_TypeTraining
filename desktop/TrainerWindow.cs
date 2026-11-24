using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Typecraft
{
    internal sealed class TrainerWindow : Form
    {
        private const string Host = "typecraft.example";
        private const int UseImmersiveDarkMode = 20;
        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
        private readonly string site;
        private readonly string profile;
        private readonly WebView2 browser;
        private bool showingError;
        public event Action<string> StartupFailed;

        public TrainerWindow(string assets, string profile)
        {
            this.site = Path.Combine(assets, "site");
            this.profile = profile;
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
            Shown += InitializeBrowser;
        }

        protected override void OnHandleCreated(EventArgs args)
        {
            base.OnHandleCreated(args);
            int useDarkFrame = SystemInformation.HighContrast ? 0 : 1;
            DwmSetWindowAttribute(Handle, UseImmersiveDarkMode, ref useDarkFrame, sizeof(int));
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
                core.NewWindowRequested += (s, e) => { e.Handled = true; };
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
