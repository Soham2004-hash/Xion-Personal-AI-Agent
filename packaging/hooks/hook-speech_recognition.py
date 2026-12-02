"""Collect only the SpeechRecognition data required by XION."""

from PyInstaller.utils.hooks import collect_data_files

datas = collect_data_files(
    "speech_recognition",
    excludes=[
        "flac-*",
        "pocketsphinx-data",
    ],
)
