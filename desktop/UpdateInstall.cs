using System;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Typecraft
{
    // An immutable package per version lets a shortcut keep pointing at the original exe.
    // Only the small active-version file changes, after the practice window checkpoints.
    internal sealed class UpdateInstall
    {
        private readonly string root;
        private string ActiveFile { get { return Path.Combine(root, "active.json"); } }
        private static readonly HttpClient Downloads = new HttpClient {
            Timeout = TimeSpan.FromMinutes(3), MaxResponseContentBufferSize = 64 * 1024 * 1024
        };

        internal UpdateInstall(string home) { root = Path.Combine(home, "Updates"); }

        private static bool Elevated()
        {
            using (var identity = WindowsIdentity.GetCurrent())
                return new WindowsPrincipal(identity).IsInRole(WindowsBuiltInRole.Administrator);
        }

        private string Package(UpdateChannel.Release release)
        {
            return Path.Combine(root, release.version, release.sha256.ToLowerInvariant(), "Typecraft.exe");
        }

        private static bool Verified(string path, UpdateChannel.Release release)
        {
            if (!File.Exists(path) || new FileInfo(path).Length != release.size) return false;
            using (var file = File.OpenRead(path))
            using (var sha = SHA256.Create())
            {
                var hash = BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "");
                return String.Equals(hash, release.sha256, StringComparison.OrdinalIgnoreCase) &&
                    AssemblyName.GetAssemblyName(path).Version.ToString(3) == release.version;
            }
        }

        internal async Task StageAsync(UpdateChannel.Release release)
        {
            if (Elevated()) throw new InvalidOperationException("请以普通用户身份打开 Typecraft 更新。");
            string target = Package(release);
            if (await Task.Run(() => Verified(target, release))) return;
            var bytes = await Downloads.GetByteArrayAsync(UpdateChannel.DownloadAddress(release.version));
            await Task.Run(() => StorePackage(release, bytes));
        }

        internal void StorePackage(UpdateChannel.Release release, byte[] bytes)
        {
            string target = Package(release);
            Directory.CreateDirectory(Path.GetDirectoryName(target));
            string temp = target + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllBytes(temp, bytes);
                if (!Verified(temp, release)) throw new InvalidDataException("安装包校验失败。");
                if (File.Exists(target)) File.Replace(temp, target, null);
                else
                {
                    try { File.Move(temp, target); }
                    catch (IOException) { if (!Verified(target, release)) throw; }
                }
            }
            finally { if (File.Exists(temp)) File.Delete(temp); }
        }

        private UpdateChannel.Release Active()
        {
            if (!File.Exists(ActiveFile)) return null;
            string text = File.ReadAllText(ActiveFile);
            // A fresh verified update can replace corrupt metadata. Disk errors still surface.
            try {
                var data = new JavaScriptSerializer().Deserialize<UpdateChannel.Release>(text);
                if (data == null || UpdateChannel.DownloadAddress(data.version) == null) return null;
                return UpdateChannel.ReadRelease(text, data.version);
            }
            catch (ArgumentException) { return null; }
            catch (FormatException) { return null; }
            catch (InvalidOperationException) { return null; }
            catch (OverflowException) { return null; }
        }

        private static void Start(string path, string token)
        {
            Process.Start(new ProcessStartInfo(path, token == null ? "" : "--resume-update " + token) {
                UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(path)
            }).Dispose();
        }

        internal bool LaunchActive(string token)
        {
            // A missing or damaged local cache must never block the portable app.
            try
            {
                if (!File.Exists(ActiveFile) || Elevated()) return false;
                var active = Active();
                if (active == null || !Verified(Package(active), active)) return false;
                Start(Package(active), token);
                return true;
            }
            catch (Exception) { return false; }
        }

        internal void Activate(UpdateChannel.Release release, string token)
        {
            Guid id;
            if (!Guid.TryParseExact(token, "N", out id) || Elevated()) throw new InvalidOperationException();
            using (File.Open(Path.Combine(root, "activate.lock"), FileMode.OpenOrCreate, FileAccess.Write, FileShare.None))
            {
                var active = Active();
                if (active != null && new Version(active.version) >= new Version(release.version) && Verified(Package(active), active))
                {
                    Start(Package(active), token);
                    return;
                }
                var path = Package(release);
                if (!Verified(path, release)) throw new InvalidDataException();
                string temp = ActiveFile + "." + id.ToString("N") + ".tmp";
                string previous = temp + ".previous";
                try
                {
                    File.WriteAllText(temp, new JavaScriptSerializer().Serialize(release));
                    if (File.Exists(ActiveFile)) File.Replace(temp, ActiveFile, previous);
                    else File.Move(temp, ActiveFile);
                    try { Start(path, token); }
                    catch
                    {
                        if (File.Exists(previous)) File.Replace(previous, ActiveFile, null);
                        else File.Delete(ActiveFile);
                        throw;
                    }
                }
                finally
                {
                    if (File.Exists(temp)) File.Delete(temp);
                    if (File.Exists(previous)) File.Delete(previous);
                }
            }
        }
    }
}
