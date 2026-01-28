import { TelegramClient } from "telegram";
import { NewMessage, NewMessageEvent } from "telegram/events";
import { Raw } from "telegram/events";
import { Api } from "telegram";
import { AutoCommentConfig } from "./config";

let isRunning = false;
let pollIntervalId: NodeJS.Timeout | null = null;
const processedMessages = new Set<string>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function startAutoCommenter(
  client: TelegramClient,
  config: AutoCommentConfig
): Promise<void> {
  if (!config.enabled) {
    console.log("자동 댓글 기능이 비활성화되어 있습니다.");
    return;
  }

  if (config.channels.length === 0) {
    console.log("자동 댓글: 감시할 채널이 설정되지 않았습니다.");
    return;
  }

  isRunning = true;

  // 채널 ID를 댓글로 매핑
  const channelCommentMap = new Map<string, string>();
  for (const channel of config.channels) {
    channelCommentMap.set(channel.channelId, channel.comment);
  }

  const delay = (config.delay ?? 3) * 1000;

  console.log("\n자동 댓글 기능이 시작되었습니다.");
  console.log(`- 감시 채널 수: ${config.channels.length}`);
  for (const channel of config.channels) {
    console.log(`  - ${channel.channelId}: "${channel.comment}"`);
  }
  console.log(`- 댓글 대기 시간: ${config.delay ?? 3}초`);

  // 새 메시지 이벤트 핸들러
  async function handleNewMessage(event: NewMessageEvent): Promise<void> {
    if (!isRunning) return;

    const message = event.message;
    if (!message || !message.peerId) return;

    // 채널/슈퍼그룹 메시지인지 확인
    const peerId = message.peerId;
    let chatId = "";

    if (peerId instanceof Api.PeerChannel) {
      chatId = `-100${peerId.channelId.toString()}`;
    } else if (peerId instanceof Api.PeerChat) {
      chatId = `-${peerId.chatId.toString()}`;
    } else {
      return; // 개인 메시지는 무시
    }

    console.log(`[DEBUG] 메시지 수신 - 채널: ${chatId}, 메시지ID: ${message.id}`);

    // 설정된 채널인지 확인
    const comment = channelCommentMap.get(chatId);
    if (!comment) {
      console.log(`[DEBUG] 감시 대상 채널 아님: ${chatId}`);
      return;
    }

    // 중복 처리 방지
    const messageKey = `${chatId}_${message.id}`;
    if (processedMessages.has(messageKey)) {
      console.log(`[DEBUG] 이미 처리된 메시지: ${messageKey}`);
      return;
    }
    processedMessages.add(messageKey);

    // 오래된 메시지 키 정리 (메모리 관리)
    if (processedMessages.size > 1000) {
      const keys = Array.from(processedMessages);
      keys.slice(0, 500).forEach((key) => processedMessages.delete(key));
    }

    // 자신이 보낸 메시지는 무시
    if (message.out) {
      console.log(`[DEBUG] 자신이 보낸 메시지 무시`);
      return;
    }

    // 채널 포스트인 경우 replyTo가 있어도 처리 (토론 그룹 연결)
    const isChannelPost = (message as any).post === true;
    if (message.replyTo && !isChannelPost) {
      console.log(`[DEBUG] 댓글 메시지 무시`);
      return;
    }

    const now = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
    console.log(`\n[${now}] 새 글 감지: 채널 ${chatId}`);

    try {
      // 지연 시간 대기
      await sleep(delay);

      if (!isRunning) return;

      // 채널 포스트에 댓글 달기 (commentTo 사용)
      await client.sendMessage(chatId, {
        message: comment,
        commentTo: message.id,
      });

      console.log(`[${now}] 댓글 작성 완료: "${comment}"`);
    } catch (error) {
      const err = error as Error;
      console.error(`댓글 작성 실패: ${err.message}`);

      // commentTo 실패 시 replyTo로 재시도
      try {
        await client.sendMessage(chatId, {
          message: comment,
          replyTo: message.id,
        });
        console.log(`[${now}] 댓글 작성 완료 (replyTo): "${comment}"`);
      } catch (retryError) {
        const retryErr = retryError as Error;
        console.error(`재시도 실패: ${retryErr.message}`);
      }
    }
  }

  // 감시할 채널 ID 목록
  const channelIds = config.channels.map((ch) => ch.channelId);
  // -100 접두사 제거한 순수 채널 ID 목록 (Raw 업데이트 비교용)
  const rawChannelIds = channelIds.map((id) => {
    const match = id.match(/^-100(\d+)$/);
    return match ? match[1] : id;
  });

  console.log(`[DEBUG] 감시 채널 IDs: ${channelIds.join(", ")}`);
  console.log(`[DEBUG] Raw 채널 IDs: ${rawChannelIds.join(", ")}`);

  // 각 채널의 마지막으로 확인한 메시지 ID 저장
  const lastSeenMessageId = new Map<string, number>();

  // 채널 접근 테스트 및 초기 메시지 ID 저장
  for (const channelId of channelIds) {
    try {
      console.log(`[TEST] 채널 ${channelId} 접근 테스트 중...`);
      const messages = await client.getMessages(channelId, { limit: 1 });
      if (messages.length > 0) {
        const lastMsg = messages[0];
        lastSeenMessageId.set(channelId, lastMsg.id);
        console.log(`[TEST] 채널 ${channelId} 접근 성공! 최근 메시지ID: ${lastMsg.id}`);
      } else {
        lastSeenMessageId.set(channelId, 0);
        console.log(`[TEST] 채널 ${channelId} 접근 성공! (메시지 없음)`);
      }
    } catch (err) {
      const error = err as Error;
      console.error(`[TEST] 채널 ${channelId} 접근 실패: ${error.message}`);
    }
  }

  // 폴링 방식으로 새 메시지 확인 (3초마다)
  pollIntervalId = setInterval(async () => {
    if (!isRunning) {
      if (pollIntervalId) clearInterval(pollIntervalId);
      return;
    }

    for (const channelId of channelIds) {
      try {
        const lastId = lastSeenMessageId.get(channelId) ?? 0;
        const messages = await client.getMessages(channelId, {
          limit: 5,
          minId: lastId
        });

        // 새 메시지가 있으면 처리
        for (const msg of messages.reverse()) {
          if (msg.id <= lastId) continue;

          // 마지막 확인 ID 업데이트
          lastSeenMessageId.set(channelId, msg.id);

          console.log(`[POLL] 새 메시지 발견 - 채널: ${channelId}, 메시지ID: ${msg.id}`);
          console.log(`[POLL] 메시지 속성 - out: ${msg.out}, replyTo: ${JSON.stringify(msg.replyTo)}, post: ${(msg as any).post}`);

          // 자신이 보낸 메시지는 무시
          if (msg.out) {
            console.log(`[POLL] 자신이 보낸 메시지 무시`);
            continue;
          }

          // 채널 포스트인 경우 replyTo가 있어도 처리 (토론 그룹 연결)
          // 실제 댓글은 replyTo.replyToMsgId가 같은 채널 내 메시지를 가리킴
          const isChannelPost = (msg as any).post === true;
          if (msg.replyTo && !isChannelPost) {
            // replyTo가 있지만 채널 포스트가 아닌 경우만 무시
            console.log(`[POLL] 댓글 메시지 무시`);
            continue;
          }

          const comment = channelCommentMap.get(channelId);
          if (!comment) continue;

          const now = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
          console.log(`\n[${now}] 새 글 감지 (폴링): 채널 ${channelId}`);

          // 지연 시간 대기
          await sleep(delay);

          if (!isRunning) return;

          // 댓글 작성
          try {
            await client.sendMessage(channelId, {
              message: comment,
              commentTo: msg.id,
            });
            console.log(`[${now}] 댓글 작성 완료: "${comment}"`);
          } catch (error) {
            const err = error as Error;
            console.error(`댓글 작성 실패: ${err.message}`);

            // replyTo로 재시도
            try {
              await client.sendMessage(channelId, {
                message: comment,
                replyTo: msg.id,
              });
              console.log(`[${now}] 댓글 작성 완료 (replyTo): "${comment}"`);
            } catch (retryError) {
              const retryErr = retryError as Error;
              console.error(`재시도 실패: ${retryErr.message}`);
            }
          }
        }
      } catch (err) {
        const error = err as Error;
        console.error(`[POLL] 채널 ${channelId} 확인 실패: ${error.message}`);
      }
    }
  }, 3000); // 3초마다 폴링

  // Raw 업데이트 핸들러 (디버깅용 - 채널 포스트 감지)
  async function handleRawUpdate(event: Api.TypeUpdate): Promise<void> {
    // UpdateNewChannelMessage 이벤트 확인
    if (event instanceof Api.UpdateNewChannelMessage) {
      const msg = event.message;
      if (msg instanceof Api.Message && msg.peerId instanceof Api.PeerChannel) {
        const channelId = msg.peerId.channelId.toString();
        console.log(`[RAW] 채널 메시지 감지 - 채널ID: ${channelId}, 메시지ID: ${msg.id}`);

        // 감시 대상 채널인지 확인
        if (rawChannelIds.includes(channelId)) {
          console.log(`[RAW] *** 감시 대상 채널 메시지 발견! ***`);
        }
      }
    }
  }

  // Raw 이벤트 핸들러 등록
  client.addEventHandler(handleRawUpdate, new Raw({}));

  // 이벤트 핸들러 등록 (모든 메시지 수신 후 내부에서 필터링)
  client.addEventHandler(handleNewMessage, new NewMessage({}));

  console.log("\n채널 메시지 감시 중...");
}

export function stopAutoCommenter(): void {
  isRunning = false;
  if (pollIntervalId) {
    clearInterval(pollIntervalId);
    pollIntervalId = null;
  }
  processedMessages.clear();
  console.log("자동 댓글 기능이 중지되었습니다.");
}
