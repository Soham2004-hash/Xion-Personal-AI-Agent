use std::fs::{self, OpenOptions};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use tauri::Manager;

struct BackendProcess(Mutex<Option<Child>>);

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let application = tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // Resolve persistent application storage.
            let data_dir = app.path().app_local_data_dir()?;
            fs::create_dir_all(&data_dir)?;

            // Locate the backend executable.
            let backend_path: PathBuf = if cfg!(debug_assertions) {
                PathBuf::from(env!("CARGO_MANIFEST_DIR"))
                    .join("../../packaging/dist/xion-backend/xion-backend")
            } else {
                app.path().resource_dir()?.join("xion-backend/xion-backend")
            };

            if !backend_path.is_file() {
                return Err(std::io::Error::new(
                    std::io::ErrorKind::NotFound,
                    format!(
                        "XION backend executable not found: {}",
                        backend_path.display()
                    ),
                )
                .into());
            }

            // Do not silently connect to another process on port 8000.
            let port_check = TcpListener::bind(("127.0.0.1", 8000)).map_err(|error| {
                std::io::Error::new(
                    error.kind(),
                    format!(
                        "XION cannot start because port 8000 is unavailable: {}",
                        error
                    ),
                )
            })?;
            drop(port_check);

            // Save backend output in the persistent application directory.
            let log_path = data_dir.join("backend.log");
            let log_file = OpenOptions::new()
                .create(true)
                .append(true)
                .open(log_path)?;

            let error_log = log_file.try_clone()?;

            // Start the packaged FastAPI backend.
            let mut child = Command::new(&backend_path)
                .env("XION_DATA_DIR", &data_dir)
                .env("PYTHONUNBUFFERED", "1")
                .stdout(Stdio::from(log_file))
                .stderr(Stdio::from(error_log))
                .spawn()?;

            // Wait until the backend starts accepting connections.
            let deadline = Instant::now() + Duration::from_secs(30);
            let mut ready = false;

            while Instant::now() < deadline {
                if let Some(status) = child.try_wait()? {
                    return Err(std::io::Error::new(
                        std::io::ErrorKind::Other,
                        format!("XION backend exited during startup: {}", status),
                    )
                    .into());
                }

                if TcpStream::connect(("127.0.0.1", 8000)).is_ok() {
                    ready = true;
                    break;
                }

                thread::sleep(Duration::from_millis(250));
            }

            if !ready {
                let _ = child.kill();
                let _ = child.wait();

                return Err(std::io::Error::new(
                    std::io::ErrorKind::TimedOut,
                    "XION backend did not become ready within 30 seconds.",
                )
                .into());
            }

            // Keep the process handle for application shutdown.
            app.manage(BackendProcess(Mutex::new(Some(child))));

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Failed to build XION desktop application");

    // Stop the backend when the desktop application exits.
    application.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            let state = app_handle.state::<BackendProcess>();

            if let Ok(mut process) = state.0.lock() {
                if let Some(child) = process.as_mut() {
                    let _ = child.kill();
                    let _ = child.wait();
                }

                *process = None;
            }
        }
    });
}
