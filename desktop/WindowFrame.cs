using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Typecraft
{
    // Keep the standard resizable window styles and system menu. Expose the form
    // through the child WebView only where Windows should receive pointer input.
    internal class WindowFrame : Form
    {
        private const int Caption = 2, Min = 8, Max = 9, TopEdge = 12, CloseButton = 20;
        private const int NcCalcSize = 0x83, NcHitTest = 0x84, NcMove = 0xa0,
            NcDown = 0xa1, NcLeave = 0x2a2, ClientMove = 0x200, ClientUp = 0x202;

        [StructLayout(LayoutKind.Sequential)]
        private struct Tracking { public int size, flags; public IntPtr window; public int time; }

        [DllImport("user32.dll")] private static extern bool IsZoomed(IntPtr window);
        [DllImport("user32.dll")] private static extern bool TrackMouseEvent(ref Tracking tracking);
        [DllImport("user32.dll")] private static extern bool PostMessage(IntPtr window, int message, IntPtr w, IntPtr l);

        private Control content;
        private int buttonWidth = 46, barHeight = 45, dragLeft, dragRight = Int32.MaxValue, grip = 4, hover, pressed;
        private float scale = 1;
        private Rectangle buttons;

        protected void AttachFrame(Control view)
        {
            DoubleBuffered = true;
            if (SystemInformation.HighContrast) BackColor = SystemColors.Window;
            content = view;
            content.SizeChanged += UpdateRegion;
            UpdateRegion(null, EventArgs.Empty);
        }

        protected override void OnSystemColorsChanged(EventArgs e)
        {
            base.OnSystemColorsChanged(e);
            BackColor = SystemInformation.HighContrast ? SystemColors.Window : Color.FromArgb(21, 25, 29);
            Invalidate();
        }

        protected void SetFrame(string message)
        {
            string[] parts = message.Split(':');
            int[] values = new int[5];
            if (parts.Length != 6) return;
            for (int i = 0; i < values.Length; ++i)
                if (!int.TryParse(parts[i + 1], out values[i]) || values[i] < 0 || values[i] > 65535) return;
            if (values[0] < 8 || values[0] > 600 || values[1] < 7 || values[1] > 600 || values[4] < 25 || values[4] > 1250) return;
            buttonWidth = values[0];
            barHeight = values[1];
            dragLeft = values[2];
            dragRight = values[3];
            scale = values[4] / 100f;
            grip = (int)Math.Round(4 * scale);
            UpdateRegion(null, EventArgs.Empty);
        }

        private void UpdateRegion(object sender, EventArgs e)
        {
            if (content == null || content.IsDisposed || WindowState == FormWindowState.Minimized) return;
            int width = content.Width;
            buttons = new Rectangle(width - 3 * buttonWidth, 0, 3 * buttonWidth, barHeight);
            var region = new Region(content.ClientRectangle);
            region.Exclude(buttons);
            int end = Math.Min(dragRight, buttons.Left);
            if (end > dragLeft) region.Exclude(new Rectangle(dragLeft, 0, end - dragLeft, barHeight));
            if (!IsHandleCreated || !IsZoomed(Handle)) region.Exclude(new Rectangle(0, 0, width, grip));
            content.Region = region;
            Invalidate(new Rectangle(0, 0, width, barHeight));
        }

        private int ButtonAt(Point point)
        {
            if (!buttons.Contains(point)) return 0;
            int index = (point.X - buttons.Left) / buttonWidth;
            return index == 0 ? Min : index == 1 ? Max : CloseButton;
        }

        private void Highlight(int hit)
        {
            if (hover == hit) return;
            hover = hit;
            Invalidate(buttons);
        }

        private bool processingPositionChange;

        // .NET Framework adds the standard caption back when converting the
        // restored client size. Keep the bounds that Windows just restored.
        protected override void SetBoundsCore(int x, int y, int width, int height, BoundsSpecified specified)
        {
            if (processingPositionChange && width == Width && height == base.SizeFromClientSize(ClientSize).Height)
                height = Height;
            base.SetBoundsCore(x, y, width, height, specified);
        }

        private static GraphicsPath RoundedBox(float x, float y, float w, float h, float radius)
        {
            var path = new GraphicsPath();
            float d = radius * 2;
            path.AddArc(x, y, d, d, 180, 90);
            path.AddArc(x + w - d, y, d, d, 270, 90);
            path.AddArc(x + w - d, y + h - d, d, d, 0, 90);
            path.AddArc(x, y + h - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            if (content == null || !buttons.IntersectsWith(e.ClipRectangle)) return;
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.Half;
            bool contrast = SystemInformation.HighContrast;
            Color ink = contrast ? SystemColors.WindowText : Color.FromArgb(204, 215, 220);
            for (int i = 0; i < 3; i++) {
                int hit = i == 0 ? Min : i == 1 ? Max : CloseButton;
                g.ResetTransform();
                g.TranslateTransform(buttons.Left + (i + .5f) * buttonWidth, barHeight / 2f);
                g.ScaleTransform(scale, scale);
                bool active = hover == hit && (pressed == 0 || pressed == hit);
                Color bg = BackColor;
                if (active) {
                    bg = hit == CloseButton ? Color.FromArgb(194, 55, 64) : Color.FromArgb(48, 57, 64);
                    if (pressed == hit) bg = ControlPaint.Dark(bg, .12f);
                    if (contrast) bg = SystemColors.Highlight;
                    float w = Math.Min(38, buttonWidth / scale - 6), h = Math.Min(31, barHeight / scale - 6);
                    using (var box = RoundedBox(-w / 2, -h / 2, w, h, 7))
                    using (var brush = new SolidBrush(bg)) g.FillPath(brush, box);
                }
                using (var pen = new Pen(active ? (contrast ? SystemColors.HighlightText : Color.White) : ink, 1.8f)) {
                    pen.StartCap = pen.EndCap = LineCap.Round;
                    if (hit == Min) g.DrawLine(pen, -5.5f, 0, 5.5f, 0);
                    else if (hit == CloseButton) {
                        g.DrawLine(pen, -4.8f, -4.8f, 4.8f, 4.8f);
                        g.DrawLine(pen, 4.8f, -4.8f, -4.8f, 4.8f);
                    } else if (!IsZoomed(Handle)) {
                        using (var box = RoundedBox(-5.5f, -5.5f, 11, 11, 2.4f)) g.DrawPath(pen, box);
                    } else {
                        using (var back = RoundedBox(-2.5f, -6, 8.5f, 8.5f, 2)) g.DrawPath(pen, back);
                        using (var front = RoundedBox(-6, -2.5f, 8.5f, 8.5f, 2))
                        using (var brush = new SolidBrush(bg)) {
                            g.FillPath(brush, front);
                            g.DrawPath(pen, front);
                        }
                    }
                }
            }
            g.ResetTransform();
        }

        private static Point Unpack(IntPtr param)
        {
            long value = param.ToInt64();
            return new Point((short)value, (short)(value >> 16));
        }

        protected override void OnMouseCaptureChanged(EventArgs e)
        {
            if (!Capture && pressed != 0) { pressed = 0; Highlight(0); }
            base.OnMouseCaptureChanged(e);
        }

        protected override void WndProc(ref Message m)
        {
            if (content == null) { base.WndProc(ref m); return; }
            switch (m.Msg) {
                case 0x47: // WM_WINDOWPOSCHANGED
                    if (processingPositionChange) break;
                    processingPositionChange = true;
                    try { base.WndProc(ref m); }
                    finally { processingPositionChange = false; }
                    return;
                case NcCalcSize:
                    // Let Windows compute the side and bottom borders. Keep only the
                    // maximized frame inset above our client area, not the title.
                    int top = Marshal.ReadInt32(m.LParam, 4), left = Marshal.ReadInt32(m.LParam);
                    base.WndProc(ref m);
                    int inset = IsZoomed(Handle) ? Math.Max(0, Marshal.ReadInt32(m.LParam) - left) : 0;
                    Marshal.WriteInt32(m.LParam, 4, top + inset);
                    m.Result = IntPtr.Zero;
                    return;
                case NcHitTest:
                    Point p = PointToClient(Unpack(m.LParam));
                    if (!ClientRectangle.Contains(p)) break;
                    if (p.Y < grip && !IsZoomed(Handle)) {
                        m.Result = (IntPtr)(p.X < grip * 2 ? 13 : p.X >= ClientSize.Width - grip * 2 ? 14 : TopEdge);
                        return;
                    }
                    int button = ButtonAt(p);
                    // HTMAXBUTTON lets Windows 11 offer snap layouts.
                    m.Result = (IntPtr)(button != 0 ? button : p.Y < barHeight && p.X >= dragLeft && p.X < dragRight ? Caption : 1);
                    return;
                case NcMove:
                    if (hover == 0) {
                        var track = new Tracking { size = Marshal.SizeOf(typeof(Tracking)), flags = 0x12, window = Handle };
                        TrackMouseEvent(ref track);
                    }
                    Highlight(ButtonAt(PointToClient(Unpack(m.LParam))));
                    break;
                case NcLeave:
                    if (pressed == 0) Highlight(0);
                    break;
                case NcDown:
                    int hit = m.WParam.ToInt32();
                    if (hit != Min && hit != Max && hit != CloseButton) break;
                    Capture = true;
                    pressed = hit;
                    Highlight(hit);
                    return;
                case ClientMove:
                    if (pressed != 0) Highlight(ButtonAt(Unpack(m.LParam)));
                    break;
                case ClientUp:
                    if (pressed == 0) break;
                    int action = pressed;
                    pressed = 0;
                    Capture = false;
                    Highlight(0);
                    if (ButtonAt(Unpack(m.LParam)) == action) {
                        int command = action == Min ? 0xf020 : action == CloseButton ? 0xf060 : IsZoomed(Handle) ? 0xf120 : 0xf030;
                        PostMessage(Handle, 0x112, (IntPtr)command, IntPtr.Zero); // WM_SYSCOMMAND
                    }
                    return;
            }
            base.WndProc(ref m);
        }
    }
}
