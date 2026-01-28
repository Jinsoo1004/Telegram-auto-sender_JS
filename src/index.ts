import { createClient } from "./client";
import { loadConfig } from "./config";
import { startScheduler, stopScheduler } from "./scheduler";
import { startAutoCommenter, stopAutoCommenter } from "./auto-commenter";

async function main() {
  console.log("========================================");
  console.log("   텔레그램 자동 메시지 전송 봇");
  console.log("========================================\n");

  const config = loadConfig();

  console.log("텔레그램에 연결 중...\n");

  const client = await createClient(config.apiId, config.apiHash);

  let intervalId: NodeJS.Timeout | null = null;

  // 스케줄러 기능 (정기 메시지 전송)
  if (config.scheduler.enabled) {
    intervalId = startScheduler(
      client,
      config.scheduler.chatId,
      config.scheduler.message,
      config.scheduler.intervalMinutes
    );
  } else {
    console.log("정기 메시지 전송 기능이 비활성화되어 있습니다.");
  }

  // 자동 댓글 기능
  await startAutoCommenter(client, config.autoComment);

  console.log("\n프로그램을 종료하려면 Ctrl+C를 누르세요.\n");

  // 종료 시그널 처리
  const cleanup = async () => {
    console.log("\n종료 중...");
    if (intervalId) {
      stopScheduler(intervalId);
    }
    stopAutoCommenter();
    await client.disconnect();
    console.log("프로그램이 종료되었습니다.");
    process.exit(0);
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
}

main().catch((error) => {
  console.error("오류 발생:", error);
  process.exit(1);
});
