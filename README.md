# Telegram Auto Sender

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

텔레그램 채팅방에 메시지를 자동으로 전송하고, 특정 채널에 자동으로 댓글을 다는 봇입니다.

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| **정기 메시지 전송** | 설정한 시간 간격으로 특정 채팅방에 메시지 자동 전송 |
| **자동 댓글** | 특정 채널에 새 글이 올라오면 자동으로 댓글 작성 |
| **채팅방 목록 조회** | 메시지를 보낼 채팅방 ID 확인 |

---

## 빠른 시작

### 1단계: 설치

```bash
git clone <repository-url>
cd telegram-auto-sender
npm install
```

### 2단계: 설정

```bash
# 환경 변수 파일 생성
cp .env.example .env

# 설정 파일 생성
cp config.example.json config.json
```

`.env` 파일을 열어 Telegram API 키를 입력하세요:
```env
API_ID=your_api_id
API_HASH=your_api_hash
```

> API 키 발급 방법은 [상세 설정](#telegram-api-키-발급) 섹션을 참고하세요.

### 3단계: 실행

```bash
# 먼저 채팅방 ID 확인
npm run list-chats

# 봇 실행
npm run dev
```

처음 실행 시 전화번호 인증이 필요합니다.

---

## 상세 설정

### Telegram API 키 발급

1. [https://my.telegram.org](https://my.telegram.org) 접속
2. 텔레그램 계정으로 로그인
3. **"API development tools"** 클릭
4. 앱 정보 입력:
   - App title: 아무 이름 (예: MyBot)
   - Short name: 아무 이름 (예: mybot)
   - Platform: Desktop
5. **API ID**와 **API Hash** 복사

### 환경 변수 설정 (.env)

```env
API_ID=12345678          # Telegram API ID (숫자)
API_HASH=abcdef123456    # Telegram API Hash (문자열)
```

### 설정 파일 (config.json)

```json
{
  "scheduler": {
    "enabled": true,
    "chatId": "me",
    "message": "자동 전송 메시지입니다.",
    "intervalMinutes": 30
  },
  "autoComment": {
    "enabled": true,
    "channels": [
      {
        "channelId": "-1001234567890",
        "comment": "좋은 글이네요!"
      }
    ],
    "delay": 10
  }
}
```

#### 설정 항목 설명

**scheduler (정기 메시지 전송)**

| 항목 | 타입 | 설명 |
|------|------|------|
| `enabled` | boolean | 기능 활성화 여부 |
| `chatId` | string | 메시지를 보낼 채팅방 ID (`"me"`는 자신에게 전송) |
| `message` | string | 전송할 메시지 내용 |
| `intervalMinutes` | number | 메시지 전송 간격 (분) |

**autoComment (자동 댓글)**

| 항목 | 타입 | 설명 |
|------|------|------|
| `enabled` | boolean | 기능 활성화 여부 |
| `channels` | array | 감시할 채널 목록 |
| `channels[].channelId` | string | 감시할 채널 ID |
| `channels[].comment` | string | 해당 채널에 달 댓글 내용 |
| `delay` | number | 새 글 감지 후 댓글 작성까지 대기 시간 (초) |

---

## 사용 방법

### 채팅방 ID 확인

```bash
npm run list-chats
```

출력 예시:
```
[개인] 홍길동: 123456789
[그룹] 스터디 모임: -987654321
[채널] 공지 채널: -1001234567890
```

### 채팅방 ID 형식

| 유형 | 형식 | 예시 |
|------|------|------|
| 자신 | `"me"` | `"me"` |
| 개인 채팅 | 숫자 | `"123456789"` |
| 일반 그룹 | `-`로 시작 | `"-123456789"` |
| 채널/슈퍼그룹 | `-100`로 시작 | `"-1001234567890"` |

### 봇 실행

```bash
# 개발 모드 (TypeScript 직접 실행)
npm run dev

# 프로덕션 모드 (빌드 후 실행)
npm run build
npm start
```

### 종료

`Ctrl+C`를 눌러 프로그램을 종료합니다.

---

## 문제 해결 (FAQ)

### Q: "PHONE_NUMBER_INVALID" 오류가 발생해요
**A:** 전화번호를 국가 코드와 함께 입력하세요. (예: `+821012345678`)

### Q: "AUTH_KEY_UNREGISTERED" 오류가 발생해요
**A:** `session.txt` 파일을 삭제하고 다시 실행하세요. 새로운 인증이 필요합니다.

### Q: 댓글이 안 달려요
**A:**
- 채널 ID가 올바른지 확인하세요 (`npm run list-chats`로 확인)
- 해당 채널에 댓글 권한이 있는지 확인하세요
- `delay` 값이 너무 짧지 않은지 확인하세요 (최소 3초 권장)

### Q: "FLOOD_WAIT" 오류가 발생해요
**A:** Telegram API 사용량 제한에 걸렸습니다. 표시된 시간만큼 기다린 후 다시 시도하세요.

### Q: 봇이 갑자기 멈췄어요
**A:**
- 인터넷 연결을 확인하세요
- `session.txt`가 손상되었을 수 있습니다. 삭제 후 재실행하세요

---

## 주의사항

- **API 사용량 제한**: Telegram API에는 사용량 제한이 있습니다. 너무 짧은 간격으로 메시지를 전송하면 계정이 일시적으로 차단될 수 있습니다.
- **스팸 정책**: 스팸으로 간주될 수 있는 행위는 계정 영구 제재의 원인이 될 수 있습니다.
- **채널 정책**: 자동 댓글 사용 시 해당 채널의 규칙을 확인하세요.
- **delay 설정**: 댓글 delay 값은 최소 3초 이상을 권장합니다.

---

## 파일 구조

```
telegram-auto-sender/
├── src/
│   ├── index.ts          # 메인 진입점
│   ├── client.ts         # 텔레그램 클라이언트 생성
│   ├── config.ts         # 설정 로드
│   ├── scheduler.ts      # 정기 메시지 전송
│   ├── auto-commenter.ts # 자동 댓글 기능
│   └── list-chats.ts     # 채팅방 목록 조회
├── config.json           # 설정 파일 (git 제외)
├── config.example.json   # 설정 파일 템플릿
├── .env                  # 환경 변수 (git 제외)
├── .env.example          # 환경 변수 템플릿
├── session.txt           # 세션 파일 (자동 생성, git 제외)
├── package.json
└── tsconfig.json
```

---

## 기여하기

버그를 발견하셨거나 새로운 기능을 제안하고 싶으시면:

1. [이슈](../../issues)를 생성해주세요
2. 또는 Pull Request를 보내주세요

모든 기여를 환영합니다!

---

## 라이선스

이 프로젝트는 [MIT 라이선스](LICENSE) 하에 배포됩니다.
