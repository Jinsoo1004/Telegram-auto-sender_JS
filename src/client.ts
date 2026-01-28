import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";
import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";

const SESSION_FILE = path.join(__dirname, "..", "session.txt");

function createReadlineInterface(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

async function askQuestion(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

function loadSession(): string {
  try {
    if (fs.existsSync(SESSION_FILE)) {
      return fs.readFileSync(SESSION_FILE, "utf-8").trim();
    }
  } catch (error) {
    console.log("기존 세션을 불러올 수 없습니다. 새로 로그인합니다.");
  }
  return "";
}

function saveSession(session: string): void {
  fs.writeFileSync(SESSION_FILE, session, "utf-8");
  console.log("세션이 저장되었습니다.");
}

export async function createClient(
  apiId: number,
  apiHash: string
): Promise<TelegramClient> {
  const sessionString = loadSession();
  const stringSession = new StringSession(sessionString);

  const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 5,
  });

  const rl = createReadlineInterface();

  await client.start({
    phoneNumber: async () => {
      const phone = await askQuestion(rl, "전화번호를 입력하세요 (예: +821012345678): ");
      return phone;
    },
    password: async () => {
      const password = await askQuestion(rl, "2단계 인증 비밀번호를 입력하세요: ");
      return password;
    },
    phoneCode: async () => {
      const code = await askQuestion(rl, "텔레그램으로 받은 인증 코드를 입력하세요: ");
      return code;
    },
    onError: (err) => {
      console.error("인증 오류:", err.message);
    },
  });

  rl.close();

  // 세션 저장
  const newSession = client.session.save() as unknown as string;
  if (newSession && newSession !== sessionString) {
    saveSession(newSession);
  }

  console.log("텔레그램에 연결되었습니다!");
  return client;
}
