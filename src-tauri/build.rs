/// Embed every `src/locales/<code>.json` in the binary: writes
/// `$OUT_DIR/locales.rs` with `LOCALES: &[(code, contents)]`, sorted by code.
/// Adding a language file is enough for Rust to pick it up.
fn embed_locales() {
    use std::path::Path;

    // Absolute without canonicalize(), which returns `\\?\C:\…` paths on Windows.
    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR");
    let dir = Path::new(&manifest_dir).join("../src/locales");
    println!("cargo:rerun-if-changed={}", dir.display());

    let mut files: Vec<_> = std::fs::read_dir(&dir)
        .expect("read src/locales")
        .map(|entry| entry.expect("read src/locales entry").path())
        .filter(|path| path.extension().is_some_and(|ext| ext == "json"))
        .collect();
    files.sort();

    let mut out = String::from("pub static LOCALES: &[(&str, &str)] = &[\n");
    for path in &files {
        println!("cargo:rerun-if-changed={}", path.display());
        let code = path.file_stem().unwrap().to_str().expect("UTF-8 file name");
        out.push_str(&format!("    ({code:?}, include_str!({path:?})),\n"));
    }
    out.push_str("];\n");

    let out_dir = std::env::var("OUT_DIR").expect("OUT_DIR");
    std::fs::write(Path::new(&out_dir).join("locales.rs"), out).expect("write locales.rs");
}

fn main() {
    embed_locales();

    // Every app command must be granted explicitly in capabilities/default.json
    // (`allow-<command>`); a command missing from both stays uncallable.
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "list_persons",
            "get_person",
            "create_person",
            "update_person",
            "delete_person",
            "list_companies",
            "get_company",
            "create_company",
            "update_company",
            "delete_company",
            "list_actions",
            "get_action",
            "create_action",
            "update_action",
            "delete_action",
            "list_projects",
            "get_project",
            "create_project",
            "update_project",
            "delete_project",
            "dashboard_stats",
            "global_search",
            "export_csv",
            "export_json",
            "import_json",
            "get_setting",
            "set_setting",
            "get_db_path",
            "run_backup_now",
            "list_backups",
            "restore_from_backup",
            "get_custom_db_path",
            "choose_db_folder",
            "reset_db_path",
            "get_language",
            "set_language",
            "import_linkedin_csv",
            "list_tags",
            "create_tag",
            "update_tag",
            "delete_tag",
            "get_person_tags",
            "set_person_tags",
            "get_company_tags",
            "set_company_tags",
            "get_all_person_tag_ids",
            "get_all_company_tag_ids",
            "get_note",
            "upsert_note",
            "delete_note",
            "list_attachments",
            "add_attachment",
            "delete_attachment",
            "open_attachment",
        ]),
    ))
    .expect("failed to run tauri-build");
}
