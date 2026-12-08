// Generates X Reader icons: navy rounded square with four feed bars.
// Usage: swift tools/make_icons.swift <outdir>
import AppKit

func hex(_ v: UInt32) -> NSColor {
    NSColor(srgbRed: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255,
            blue: CGFloat(v & 0xff) / 255, alpha: 1)
}

func render(size: Int, rounded: Bool, to path: String) {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
                               bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                               isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let s = CGFloat(size)
    let full = NSRect(x: 0, y: 0, width: s, height: s)
    if rounded {
        NSColor.clear.setFill(); full.fill()
        hex(0x15202B).setFill()
        NSBezierPath(roundedRect: full, xRadius: s * 0.22, yRadius: s * 0.22).fill()
    } else {
        hex(0x15202B).setFill(); full.fill()
    }
    // Four bars, centered; first light, others muted; widths full, 70%, full, 70%.
    let barW = s * 0.60, barH = s * 0.085, gap = s * 0.06
    let total = 4 * barH + 3 * gap
    var y = (s + total) / 2 - barH   // top bar first (AppKit origin is bottom-left)
    let left = (s - barW) / 2
    for i in 0..<4 {
        let w = i % 2 == 0 ? barW : barW * 0.7
        (i == 0 ? hex(0xE7E9EA) : hex(0x8B98A5)).setFill()
        NSBezierPath(roundedRect: NSRect(x: left, y: y, width: w, height: barH),
                     xRadius: barH / 2, yRadius: barH / 2).fill()
        y -= barH + gap
    }
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

let out = CommandLine.arguments[1]
for n in [16, 32, 48, 128] { render(size: n, rounded: true, to: "\(out)/icon\(n).png") }
render(size: 1024, rounded: false, to: "\(out)/appicon-1024.png")
