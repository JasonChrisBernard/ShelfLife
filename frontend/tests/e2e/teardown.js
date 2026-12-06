export default async function teardown() {
  await fetch("http://127.0.0.1:5180/__qa/shutdown", { method: "POST" }).catch(() => {});
}
