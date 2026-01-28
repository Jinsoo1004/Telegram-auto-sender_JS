import { TelegramClient } from "telegram";

export function startScheduler(
  client: TelegramClient,
  chatId: string,
  message: string,
  intervalMinutes: number
): NodeJS.Timeout {
  const intervalMs = intervalMinutes * 60 * 1000;

  console.log(`\n스케줄러가 시작되었습니다.`);
  console.log(`- 채팅방: ${chatId}`);
  console.log(`- 메시지: ${message}`);
  console.log(`- 간격: ${intervalMinutes}분`);
  console.log(`\n첫 번째 메시지를 전송합니다...`);

  // 즉시 첫 번째 메시지 전송
  sendMessage(client, chatId, message);

  // 이후 간격마다 메시지 전송
  const intervalId = setInterval(() => {
    sendMessage(client, chatId, message);
  }, intervalMs);

  return intervalId;
}

async function sendMessage(
  client: TelegramClient,
  chatId: string,
  message: string
): Promise<void> {
  try {
    await client.sendMessage(chatId, { message });
    const now = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
    console.log(`[${now}] 메시지 전송 완료`);
  } catch (error) {
    const err = error as Error;
    console.error(`메시지 전송 실패: ${err.message}`);
  }
}

export function stopScheduler(intervalId: NodeJS.Timeout): void {
  clearInterval(intervalId);
  console.log("스케줄러가 중지되었습니다.");
}
