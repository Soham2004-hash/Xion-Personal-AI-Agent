# -*- mode: python ; coding: utf-8 -*-
import os

from PyInstaller.utils.hooks import collect_all

project_root = os.path.abspath(
    os.path.join(SPECPATH, "..", "..")
)

datas = []
binaries = []
hiddenimports = ['multipart', 'speech_recognition']
tmp_ret = collect_all('ollama')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]
tmp_ret = collect_all('uvicorn')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]

# Include native Apple Silicon FLAC for voice transcription.
flac_path = os.path.realpath('/opt/homebrew/bin/flac')
if not os.path.isfile(flac_path):
    raise RuntimeError('Native ARM64 FLAC executable not found')
binaries += [(flac_path, '.')]


a = Analysis(
    [os.path.join(project_root, "backend_launcher", "xion_backend.py")],
    pathex=[project_root],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[os.path.join(project_root, "packaging", "hooks")],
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
    [],
    exclude_binaries=True,
    name='xion-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=True,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='xion-backend',
)
