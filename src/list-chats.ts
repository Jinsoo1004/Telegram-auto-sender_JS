import * as dotenv from "dotenv";
import { createClient } from "./client";
import { Api } from "telegram";

dotenv.config();

async function main() {
  const apiId = process.env.API_ID;
  const apiHash = process.env.API_HASH;

  if (!apiId || !apiHash) {
    console.error("오류: API_ID와 API_HASH가 .env 파일에 설정되어 있지 않습니다.");
    console.error("1. https://my.telegram.org 에서 API ID와 Hash를 발급받으세요.");
    console.error("2. .env.example을 .env로 복사하고 값을 입력하세요.");
    process.exit(1);
  }

  console.log("텔레그램에 연결 중...\n");

  const client = await createClient(parseInt(apiId, 10), apiHash);

  console.log("\n========== 채팅방 목록 ==========\n");

  const dialogs = await client.getDialogs({ limit: 50 });

  for (const dialog of dialogs) {
    const entity = dialog.entity;
    let type = "알 수 없음";
    let chatId = "";

    if (entity instanceof Api.User) {
      type = entity.bot ? "봇" : "개인";
      chatId = entity.id.toString();
    } else if (entity instanceof Api.Chat) {
      type = "그룹";
      chatId = `-${entity.id}`;
    } else if (entity instanceof Api.Channel) {
      type = entity.megagroup ? "슈퍼그룹" : "채널";
      // 채널/슈퍼그룹의 경우 -100 접두사 필요
      chatId = `-100${entity.id}`;
    }

    const name = dialog.title || dialog.name || "이름 없음";
    console.log(`[${type}] ${name}`);
    console.log(`  ID: ${chatId}`);
    console.log("");
  }

  console.log("=================================");
  console.log("\n위의 ID를 config.json의 chatId에 입력하세요.");
  console.log('(예: "chatId": "-1001234567890")');
  console.log('\n본인에게 보내려면 chatId를 "me"로 설정하세요.');

  await client.disconnect();
  process.exit(0);
}

main().catch((error) => {
  console.error("오류 발생:", error);
  process.exit(1);
});
