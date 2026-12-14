using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Windows.Forms;

[assembly: AssemblyTitle("Typecraft")]
[assembly: AssemblyProduct("Typecraft")]
[assembly: AssemblyDescription("Offline typing practice")]
[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.8")]
[assembly: AssemblyVersion("1.11.4.0")]

namespace Typecraft
{
    internal static class Program
    {
        internal const string Title = "Typecraft · 打字练习";
        private static readonly Assembly Package = typeof(Program).Assembly;

        internal static string ResumeToken;

        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string fallback = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html");
            try
            {
                string home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Typecraft");
                Guid token;
                if (args.Length == 2 && args[0] == "--resume-update" && Guid.TryParseExact(args[1], "N", out token))
                    ResumeToken = token.ToString("N");
                if (new UpdateInstall(home).LaunchActive(ResumeToken)) return;
                string assets = PrepareAssets(home);
                fallback = Path.Combine(assets, "site", "index.html");
                Launch(assets, Path.Combine(home, "Profile"));
            }
            catch (Exception error)
            {
                ShowFallback(null, fallback, error.Message);
            }
        }

        // Resolve the managed WebView2 references only after the package is extracted.
        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void Launch(string assets, string profile)
        {
            using (TrainerWindow window = new TrainerWindow(assets, profile))
                Application.Run(window);
        }

        internal static string PrepareAssets(string home)
        {
            string version;
            using (SHA256 sha = SHA256.Create())
            using (FileStream executable = File.OpenRead(Package.Location))
                version = BitConverter.ToString(sha.ComputeHash(executable), 0, 12).Replace("-", "");
            string assets = Path.Combine(home, "Assets", version);
            string site = Directory.CreateDirectory(Path.Combine(assets, "site")).FullName;
            foreach (string name in Package.GetManifestResourceNames())
            {
                if (name.StartsWith("site.", StringComparison.Ordinal))
                    Extract(name, Path.Combine(site, name.Substring(5)));
                else if (name.StartsWith("sdk.", StringComparison.Ordinal))
                    Extract(name, Path.Combine(assets, name.Substring(4)));
                else if (name.StartsWith("notice.", StringComparison.Ordinal))
                {
                    string notices = Directory.CreateDirectory(Path.Combine(home, "Licenses", "Microsoft.Web.WebView2-1.0.1661.34")).FullName;
                    Extract(name, Path.Combine(notices, name.Substring(7)));
                }
            }
            AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs args)
            {
                string name = new AssemblyName(args.Name).Name;
                if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms")
                    return null;
                return Assembly.LoadFrom(Path.Combine(assets, name + ".dll"));
            };
            return assets;
        }

        private static void Extract(string resource, string destination)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(destination));
            using (Stream input = Package.GetManifestResourceStream(resource))
            {
                bool repair = File.Exists(destination);
                if (repair)
                {
                    using (FileStream existing = File.OpenRead(destination))
                    using (SHA256 sha = SHA256.Create())
                    {
                        if (existing.Length == input.Length &&
                            Convert.ToBase64String(sha.ComputeHash(existing)) == Convert.ToBase64String(sha.ComputeHash(input)))
                            return;
                    }
                    input.Position = 0;
                }
                string temporary = destination + "." + Guid.NewGuid().ToString("N") + ".tmp";
                try
                {
                    using (FileStream output = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                        input.CopyTo(output);
                    if (repair)
                        File.Replace(temporary, destination, null);
                    else
                    {
                        try { File.Move(temporary, destination); }
                        catch (IOException) { if (!File.Exists(destination)) throw; }
                    }
                }
                finally { if (File.Exists(temporary)) File.Delete(temporary); }
            }
        }

        internal static void ShowFallback(IWin32Window owner, string file, string error)
        {
            string message = "桌面训练窗口未能启动。请确认已安装 Microsoft Edge WebView2 运行时，并可写入本地应用数据目录。\n\n" + error;
            if (!File.Exists(file))
            {
                MessageBox.Show(owner, message + "\n\n也可以在项目文件夹中打开 index.html。", Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            if (MessageBox.Show(owner, message + "\n\n现在用默认浏览器打开本地训练页面？", Title, MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes)
            {
                try { Process.Start(new ProcessStartInfo(file) { UseShellExecute = true }); }
                catch (Exception openError)
                {
                    MessageBox.Show(owner, "请在浏览器中打开以下文件：\n" + file + "\n\n" + openError.Message,
                        Title, MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
            }
        }
    }
}
