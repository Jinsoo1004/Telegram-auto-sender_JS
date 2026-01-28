import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config();

export interface SchedulerConfig {
  enabled: boolean;
  chatId: string;
  message: string;
  intervalMinutes: number;
}

export interface ChannelCommentConfig {
  channelId: string;
  comment: string;
}

export interface AutoCommentConfig {
  enabled: boolean;
  channels: ChannelCommentConfig[];
  delay?: number;
}

export interface AppConfig {
  apiId: number;
  apiHash: string;
  scheduler: SchedulerConfig;
  autoComment: AutoCommentConfig;
}

interface ConfigJson {
  scheduler: {
    enabled: boolean;
    chatId: string;
    message: string;
    intervalMinutes: number;
  };
  autoComment: {
    enabled: boolean;
    channels: Array<{
      channelId: string;
      comment: string;
    }>;
    delay?: number;
  };
}

export function loadConfig(): AppConfig {
  // 환경 변수에서 API 인증 정보 로드
  const apiId = process.env.API_ID;
  const apiHash = process.env.API_HASH;

  if (!apiId || !apiHash) {
    console.error("오류: API_ID와 API_HASH가 .env 파일에 설정되어 있지 않습니다.");
    console.error("1. https://my.telegram.org 에서 API ID와 Hash를 발급받으세요.");
    console.error("2. .env.example을 .env로 복사하고 값을 입력하세요.");
    process.exit(1);
  }

  // config.json에서 설정 로드
  const configPath = path.join(__dirname, "..", "config.json");

  if (!fs.existsSync(configPath)) {
    console.error("오류: config.json 파일이 없습니다.");
    process.exit(1);
  }

  const configJson: ConfigJson = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  return {
    apiId: parseInt(apiId, 10),
    apiHash,
    scheduler: {
      enabled: configJson.scheduler.enabled,
      chatId: configJson.scheduler.chatId,
      message: configJson.scheduler.message,
      intervalMinutes: configJson.scheduler.intervalMinutes,
    },
    autoComment: {
      enabled: configJson.autoComment.enabled,
      channels: configJson.autoComment.channels,
      delay: configJson.autoComment.delay,
    },
  };
}
