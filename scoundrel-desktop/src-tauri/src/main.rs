// Release builds on Windows run without a console window behind the game.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        // window.confirm() does nothing in the macOS webview, so "New game" asks through a native dialog.
        .plugin(tauri_plugin_dialog::init())
        .run(tauri::generate_context!())
        .expect("error while running Scoundrel");
}
