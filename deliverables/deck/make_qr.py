"""Generate the slide-16 QR code for the verified live URL: python3 make_qr.py https://...  (high error correction)."""
import sys
import segno
segno.make(sys.argv[1], error="h").save("img/qr.png", scale=20, border=2, dark="#070A12", light="#FFFFFF")
print("qr ->", sys.argv[1])
