using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Typecraft
{
    internal static class UpdateChannel
    {
        private const string Repository = "Bb-02/Programming_TypeTraining";
        internal static readonly string Installed = typeof(UpdateChannel).Assembly.GetName().Version.ToString(3);
        private static readonly HttpClient Client = new HttpClient {
            Timeout = TimeSpan.FromSeconds(10), MaxResponseContentBufferSize = 1024 * 1024
        };

        internal static bool StableVersion(string text, out Version version)
        {
            return Version.TryParse(text, out version) && version.Build >= 0 &&
                version.Revision < 0 && version.ToString(3) == text;
        }

        internal static string Latest(string json)
        {
            const string prefix = "refs/tags/v";
            var references = new JavaScriptSerializer().Deserialize<Dictionary<string, object>[]>(json);
            if (references == null) throw new FormatException();
            Version latest = null;
            foreach (var item in references)
            {
                object value;
                if (item == null || !item.TryGetValue("ref", out value) || !(value is string)) throw new FormatException();
                string name = (string)value;
                Version version;
                if (name.StartsWith(prefix, StringComparison.Ordinal) && StableVersion(name.Substring(prefix.Length), out version)
                    && (latest == null || version > latest)) latest = version;
            }
            return latest == null ? null : latest.ToString(3);
        }

        internal static async Task<string> CheckAsync()
        {
            using (var request = new HttpRequestMessage(HttpMethod.Get,
                "https://api.github.com/repos/" + Repository + "/git/matching-refs/tags/v"))
            {
                request.Headers.UserAgent.ParseAdd("Typecraft/" + Installed);
                using (var response = await Client.SendAsync(request))
                {
                    if (response.StatusCode == HttpStatusCode.Forbidden || (int)response.StatusCode == 429)
                        throw new InvalidOperationException("GitHub 暂时限制了访问，请稍后再试。");
                    if (response.StatusCode == HttpStatusCode.NotFound)
                        throw new InvalidOperationException("GitHub 更新通道暂未公开或不可用。");
                    response.EnsureSuccessStatusCode();
                    return Latest(await response.Content.ReadAsStringAsync());
                }
            }
        }

        internal static string DownloadAddress(string text)
        {
            Version version;
            if (!StableVersion(text, out version) || version <= new Version(Installed)) return null;
            return "https://github.com/" + Repository + "/raw/refs/tags/v" + text + "/Typecraft.exe";
        }
    }
}
