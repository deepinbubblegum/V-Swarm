// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn stream_torrent(info_hash: String) -> String {
    println!("[V-Swarm] stream_torrent called with info_hash: {}", info_hash);
    format!("Starting stream for: {}", info_hash)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![greet, stream_torrent])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
