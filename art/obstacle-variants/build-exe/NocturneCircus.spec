# -*- mode: python ; coding: utf-8 -*-

a = Analysis(
    ['launcher.py'],
    pathex=[],
    binaries=[],
    datas=[('index.html', '.'), ('style.css', '.'), ('game.js', '.'), ('circus-bg.png', '.'), ('clown-sprite.png', '.'), ('melee-01-gearbrawler.png', '.'), ('melee-02-pipewrench-automaton.png', '.'), ('melee-03-spring-hammer-toy.png', '.'), ('ranged-01-firework-mortar.png', '.'), ('ranged-02-gear-slinger.png', '.'), ('ranged-03-ferris-launcher.png', '.'), ('obstacle-cage.png', '.'), ('obstacle-crates.png', '.')],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='NocturneCircus',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
