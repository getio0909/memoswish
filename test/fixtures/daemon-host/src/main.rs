//! 独立下游宿主只消费核心公开 API，不包含源码或复制服务组装。

use memoswishd::{Config, Daemon};

#[tokio::main(flavor = "current_thread")]
async fn main() -> anyhow::Result<()> {
    let data_dir = std::env::args_os().nth(1).expect("data directory argument is required").into();
    let mut config = Config { data_dir, seed_demo: false, ..Default::default() };
    config.tts.auto_detect_espeak = false;
    config.mode = serde_json::from_str("\"multi_tenant\"")?;
    let daemon = Daemon::start(config).await?;
    let operations = daemon.services().operations.clone();
    let (release, pending) = tokio::sync::oneshot::channel();
    let work = operations.spawn(async move { pending.await.unwrap() })?;
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
    let addr = listener.local_addr()?;
    let host = axum::Router::new().route("/ping", axum::routing::get(|| async { "downstream" }));
    let (stop, shutdown) = tokio::sync::oneshot::channel();
    let server = tokio::spawn(daemon.serve_http(listener, Some(host), async move { shutdown.await.unwrap() }));
    let client = reqwest::Client::new();
    let base = format!("http://{addr}");
    assert_eq!(client.get(format!("{base}/healthz")).send().await?.text().await?, "ok");
    assert_eq!(client.get(format!("{base}/v1/decks")).send().await?.status(), 401);
    assert_eq!(client.get(format!("{base}/extensions/ping")).send().await?.text().await?, "downstream");
    stop.send(()).unwrap();
    while let Ok(work) = operations.spawn(async {}) {
        work.await?;
        tokio::task::yield_now().await;
    }
    assert!(!server.is_finished(), "core shutdown must wait for admitted application work");
    release.send(()).unwrap();
    work.await?;
    server.await??;
    assert!(operations.spawn(async {}).is_err());
    assert!(tokio::net::TcpStream::connect(addr).await.is_err());
    println!("PASS downstream HTTP host, core authentication, extension route and shutdown drain");
    Ok(())
}
