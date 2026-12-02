# XION — Personal AI Assistant

<p align="center">
  <strong>Your Personal AI. Your Desktop. Your Intelligence.</strong>
</p>

<p align="center">
  A desktop-based personal AI assistant combining conversational intelligence, persistent memory, task management, and voice interaction in one unified application.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-Backend-blue?logo=python" alt="Python"/>
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react" alt="React"/>
  <img src="https://img.shields.io/badge/Tauri-Desktop-FFC131?logo=tauri" alt="Tauri"/>
  <img src="https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/Platform-macOS-black?logo=apple" alt="macOS"/>
  <img src="https://img.shields.io/badge/Architecture-ARM64-lightgrey" alt="ARM64"/>
</p>

---

## Overview

**XION** is a personal AI assistant designed to bring intelligent assistance directly to your desktop.

It combines a Python-powered backend, a modern React interface, and a native desktop application built using Tauri.

Unlike a basic chatbot, XION is designed around multiple capabilities: understanding natural-language requests, maintaining conversation history, managing tasks, interacting through voice, and providing a persistent assistant experience.

The goal is to build an extensible personal AI ecosystem that can understand, remember, and assist with everyday activities.

## Features

### AI-Powered Conversations
- Natural-language interaction.
- Intent recognition and request processing.
- Context-aware conversational responses.
- Optimized conversational processing.

### Persistent Memory
- Conversation history stored using SQLite.
- Persistent session management.
- Retrieval of previous conversations.
- Structured memory management.

### Task Management
- Create and manage tasks using natural language.
- Task priorities: High, Medium, and Low.
- Pending and completed task tracking.
- Duplicate prevention and task matching.

### Voice Interaction
- Speech recognition for voice input.
- Text-to-speech responses.
- Voice-enabled assistant interaction.
- Packaged voice transcription support.

### Desktop Experience
- Native macOS desktop application.
- React-based user interface.
- Tauri desktop integration.
- Automatically managed local backend process.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python |
| Frontend | React |
| Desktop Framework | Tauri |
| API Framework | FastAPI |
| AI Inference | Ollama |
| Language Model | Qwen 2.5 3B |
| Database | SQLite |
| Speech Recognition | SpeechRecognition |
| Text-to-Speech | pyttsx3 |
| Build and Packaging | PyInstaller |
| Frontend Build Tool | Vite |

## Architecture

XION follows a modular architecture that separates the desktop interface, backend services, AI processing, memory, and task management.

```text
XION-Personal-AI-Agent/
│
├── agent/
│   ├── brain.py
│   ├── context.py
│   ├── planner.py
│   └── router.py
│
├── api/
│   ├── server.py
│   └── assistant_service.py
│
├── backend_launcher/
│   └── xion_backend.py
│
├── memory/
│   ├── database.py
│   └── conversation_manager.py
│
├── tasks/
│   └── task_manager.py
│
├── tools/
│
├── voice/
│
├── frontend/
│   ├── src/
│   └── src-tauri/
│
├── packaging/
│   ├── hooks/
│   └── spec/
│
├── data/
├── logs/
├── main.py
├── requirements.txt
└── README.md
```

### Application Flow

```text
          User
           |
           v
    React Desktop UI
           |
           v
      Tauri Layer
           |
           v
    FastAPI Backend
           |
           v
      Agent Brain
           |
     +-----+------+
     |            |
     v            v
  AI Model     Intent Router
     |            |
     +------+-----+
            |
     +------+------+
     |      |      |
     v      v      v
   Memory Tasks  Tools
     |      |      |
     +------+------+
            |
            v
       Assistant Response
            |
            v
       Desktop UI
```

## Installation

### Option 1: Download the macOS Application

The easiest way to try XION is through the packaged macOS installer.

1. Visit the [XION Releases](https://github.com/Soham2004-hash/Xion-Personal-AI-Agent/releases) page.
2. Download the latest Apple Silicon `.dmg` installer.
3. Open the downloaded DMG file.
4. Drag XION into the Applications folder.
5. Launch XION from Applications.

**System requirements:**
- macOS.
- Apple Silicon Mac (ARM64).
- Ollama installed and running.
- The configured AI model available locally.

> **Note:** Initial releases may be unsigned. macOS Gatekeeper may display a security warning. The application currently uses local Ollama inference, so Ollama and the configured model must be available separately.

### Option 2: Run from Source

#### Prerequisites

Install the following:

- Python 3.12
- Node.js and npm
- Rust toolchain
- Tauri development prerequisites for macOS
- Ollama

#### 1. Clone the Repository

```bash
git clone https://github.com/Soham2004-hash/Xion-Personal-AI-Agent.git

cd Xion-Personal-AI-Agent
```

#### 2. Set Up the Python Environment

```bash
python -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt
```

#### 3. Set Up Ollama

Install Ollama and download the configured model:

```bash
ollama pull qwen2.5:3b
```

Ensure the Ollama service is running before using AI-powered features.

#### 4. Install Frontend Dependencies

```bash
cd frontend

npm install
```

#### 5. Start the Development Environment

Start the Python backend using the project's backend development entry point and run the React/Tauri frontend using the configured development scripts.

For the frontend:

```bash
npm run dev
```

For the native desktop development application, use:

```bash
npx tauri dev
```

> Development setup may require starting the backend separately. The packaged desktop application uses its bundled backend launcher.

## Building the macOS Installer

XION uses Tauri and PyInstaller to package the desktop application and Python backend.

The current Apple Silicon DMG build command is:

```bash
cd frontend

npx tauri build --target aarch64-apple-darwin --bundles dmg --no-sign
```

The generated installer is located at:

```text
frontend/src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/
```

The installer filename follows this format:

```text
XION_<version>_aarch64.dmg
```

## API

The packaged backend exposes a local FastAPI service.

Default backend address:

```text
http://127.0.0.1:8000
```

Health check:

```bash
curl http://127.0.0.1:8000/api/health
```

The API provides endpoints for assistant interactions and related application functionality.

## Testing

Run the Python test suite from the project root:

```bash
python -m unittest discover -v
```

The test suite includes conversation management and conversation-processing optimization tests.

## Project Roadmap

XION is actively evolving. Planned development areas include:

- [x] Modular Python assistant architecture.
- [x] Conversational AI integration.
- [x] Persistent SQLite conversation storage.
- [x] Task management system.
- [x] Voice interaction.
- [x] React desktop interface.
- [x] Tauri macOS integration.
- [x] Packaged Python backend.
- [x] Apple Silicon DMG generation.
- [ ] Cloud-based AI inference.
- [ ] Enhanced long-term memory.
- [ ] Improved voice interaction and assistant responsiveness.
- [ ] Application distribution with code signing and notarization.
- [ ] Cross-platform desktop support.

## Current Release

**Version:** 0.1.0

**Platform:** macOS

**Architecture:** Apple Silicon (ARM64)

**Release status:** Initial development release

Download the installer from [GitHub Releases](https://github.com/Soham2004-hash/Xion-Personal-AI-Agent/releases).

## Contributing

XION is an evolving project, and contributions, suggestions, and ideas are welcome.

If you want to contribute:

1. Fork this repository.
2. Create a new feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

## Author

**Soham Sarkar**

Computer Science and Engineering

Interested in Artificial Intelligence, Machine Learning, and building intelligent software systems.

- GitHub: [@Soham2004-hash](https://github.com/Soham2004-hash)

## License

A license has not yet been specified for this repository.

Until a license is added, all rights are reserved by the copyright holder. Please contact the author before redistributing or using this project beyond what GitHub's default terms permit.

---

<p align="center">
  <strong>XION — Intelligence that works with you.</strong>
</p>
