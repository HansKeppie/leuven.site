"""Rebuild the bundled street texture files from pinned CC0 Poly Haven downloads.

Run with Python and Pillow. Runtime and city tile builds use the bundled WebP files.
"""
import hashlib
from io import BytesIO
from pathlib import Path
import subprocess

from PIL import Image

OUTPUT = Path(__file__).resolve().parents[1] / 'static/game/materials'
BASE = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'
# Asset path, MD5 supplied by Poly Haven, and output texture width.
ASSETS = [
    ('setts', 'patterned_cobblestone/patterned_cobblestone_diff_1k.jpg', 'fc5d962a414e82447b6d3f6e24f2ae1e', 1024),
    ('pavers', 'cobblestone_pavement/cobblestone_pavement_diff_1k.jpg', 'a1b10c497b682a04084316527efb497d', 1024),
    ('brick', 'brick_wall_006/brick_wall_006_diff_1k.jpg', 'bca4cfee6a5aa6d4bac41e05dfc0cd40', 1024),
    ('brick-normal', 'brick_wall_006/brick_wall_006_nor_gl_1k.jpg', '499473e4ce673cdbfa1784d045f80521', 512),
    ('plaster', 'rough_plaster_03/rough_plaster_03_diff_1k.jpg', '4c711d88787062d59a0d9a5243a0392f', 640),
    ('roof', 'clay_roof_tiles_02/clay_roof_tiles_02_diff_1k.jpg', '43c45fa3ac4c68ffb28aa813cec32608', 512),
    ('asphalt', 'asphalt_02/asphalt_02_diff_1k.jpg', 'fa19772d4817754c3efab708c651f5a8', 768),
    ('turf', 'grass_ground/grass_ground_diff_1k.jpg', '299047258586c762735b7284d3c662c3', 1024),
    ('bark', 'bark_brown_01/bark_brown_01_diff_1k.jpg', 'b6d5dcde10b7cd1b36d70cd33a34724a', 640),
    ('bark-normal', 'bark_brown_01/bark_brown_01_nor_gl_1k.jpg', '8ae9907be7ce562c11aab619615d30d4', 512),
]
# OpenGL normal XY, roughness and ambient occlusion come from the same
# registered scan as the albedo. Packing them costs one texture fetch per surface.
RELIEF = [
    ('setts', 'patterned_cobblestone', 768, '4f75688a936ef944578cf43c86e29291', '3004eace5b77ae2917bde06d3df9ffac', 'c866a14e317bbee54570d35abfafbcea'),
    ('pavers', 'cobblestone_pavement', 768, 'fdf410896de8bcf6a78cc968fa361a2d', 'af95a84e9c0047fd630bcaf6d5ebd331', '1b43c2eff5d0cb419f5b0edd7a22613d'),
    ('asphalt', 'asphalt_02', 640, '338da8de636ea36133170578cac82e8e', 'ec80a2929797c1b3ffc121c4f665585a', 'db52e3eb4895bbf347246fe8d2d0ebe7'),
    ('turf', 'grass_ground', 768, 'd518c5b2af6f2c0297bc807b351f511f', '2e6afca246cf6b80bdb53f46fe7e5ce5', 'de85b335b1dafb6a9296b93563607f4d'),
]


def read_scan(path, checksum, width):
    data = subprocess.check_output(['curl', '--fail', '--location', '--retry', '2', '--silent', '--show-error', BASE + path])
    if hashlib.md5(data).hexdigest() != checksum:
        raise ValueError(f'Source checksum changed for {path}')
    with Image.open(BytesIO(data)) as original:
        image = original.convert('RGB')
        image.thumbnail((width, width), Image.Resampling.LANCZOS)
        return image


def bake_relief():
    for name, asset, width, normal_md5, rough_md5, ao_md5 in RELIEF:
        def channel(kind, checksum):
            return read_scan(f'{asset}/{asset}_{kind}_1k.jpg', checksum, width)

        normal = channel('nor_gl', normal_md5)
        rough = channel('rough', rough_md5).getchannel('R')
        ao = channel('ao', ao_md5).getchannel('R')
        # A nonzero alpha floor preserves the normal in deep joints on browsers
        # that decode through premultiplied RGBA. Decode this range in the shader.
        ao = ao.point(lambda v: 128 + v // 2)
        packed = Image.merge('RGBA', (normal.getchannel('R'), normal.getchannel('G'), rough, ao))
        packed.save(OUTPUT / (name + '-relief.webp'), 'WEBP', quality=91, method=6)


if __name__ == '__main__':
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, path, checksum, width in ASSETS:
        read_scan(path, checksum, width).save(OUTPUT / (name + '.webp'), 'WEBP', quality=85, method=6)
    bake_relief()
