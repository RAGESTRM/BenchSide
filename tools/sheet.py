import sys
from PIL import Image
pre, out = sys.argv[1], sys.argv[2]; idx = [int(x) for x in sys.argv[3:]]
ims = [Image.open('%s%02d.png' % (pre, i)) for i in idx]
o = Image.new('RGB', (sum(i.width for i in ims) + 10 * (len(ims) - 1), max(i.height for i in ims)), 'white'); x = 0
for i in ims: o.paste(i, (x, 0)); x += i.width + 10
o.save(out)
