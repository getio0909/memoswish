//! 离线参考生成与只读漂移检查，复用实际目录、权限与合成默认配置。

mod ast;
mod configuration;
mod mcp;
mod routes;
#[cfg(test)]
mod tests;

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

fn header(title: &str) -> String {
    format!(
        "# {title}\n\n<!-- 由 scripts/gen-references 生成，禁止手改。 -->\n\n\
         由服务端代码离线生成。运行 `scripts/gen-references --write` 更新，\
         `scripts/gen-references --check` 只检查漂移。生成机制见 [说明](README.md)。\n\n"
    )
}

fn cell(value: impl AsRef<str>) -> String {
    value.as_ref().replace('|', "&#124;").replace(['\n', '\r'], " ")
}

fn render() -> BTreeMap<String, String> {
    let sources = ast::Sources::load(&root());
    BTreeMap::from([
        ("mcp-tools.md".into(), mcp::render(&sources)),
        ("configuration.md".into(), configuration::render(&sources)),
        ("http-endpoints.md".into(), routes::render(&sources)),
    ])
}

fn check_documents(directory: &Path, expected: &BTreeMap<String, String>) -> Result<(), String> {
    for (name, text) in expected {
        let actual = std::fs::read_to_string(directory.join(name)).map_err(|e| format!("{name}: {e}"))?;
        if actual != *text {
            return Err(format!("{name} has drifted; run scripts/gen-references --write"));
        }
    }
    Ok(())
}

#[test]
fn committed_references_are_up_to_date() {
    check_documents(&root().join("docs/generated"), &render()).unwrap();
}

#[cfg(test)]
#[path = "../compatibility-inventory.rs"]
mod compatibility_inventory;
