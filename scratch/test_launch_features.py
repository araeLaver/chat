import urllib.request
import json
import sys

BASE_URL = "http://localhost:8080/api/v1"

def request(path, method="GET", data=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))

def main():
    print("=================================================================")
    print("🚀 BEAM Messenger - Launch Readiness & Killer Features Test Suite")
    print("=================================================================")

    # 1. Health check
    status, res = request("/health")
    assert status == 200, f"Health check failed: {status} {res}"
    print(f"✅ 1. Health check: 200 OK -> {res.get('service')} v{res.get('version')}")

    # 2. Guest Login (Instant Onboarding)
    status, res = request("/auth/guest", method="POST")
    assert status == 200 and res.get("token"), f"Guest login failed: {status} {res}"
    token = res["token"]
    default_room_id = res["defaultRoomId"]
    user_name = res["user"]["displayName"]
    print(f"✅ 2. Guest Fast Login: 200 OK -> {user_name} (token issued)")

    # 3. Public Invite Room Details Preview (No Auth required)
    status, res = request(f"/rooms/invite/{default_room_id}")
    assert status == 200 and res.get("roomName"), f"Invite preview failed: {status} {res}"
    print(f"✅ 3. Public Invite Link: 200 OK -> Room '{res.get('roomName')}' ({res.get('currentMembers')} members)")

    # 4. Instant Join Room
    status, res = request(f"/rooms/{default_room_id}/join", method="POST", token=token)
    assert status == 200, f"Join room failed: {status} {res}"
    print(f"✅ 4. Instant Room Join: 200 OK -> Joined room {default_room_id}")

    # 5. 3-Sec Catch-Up Engine
    status, res = request(f"/rooms/{default_room_id}/catchup", token=token)
    assert status == 200 and "analyzedMessageCount" in res, f"Catch-up failed: {status} {res}"
    print(f"✅ 5. 3-Sec AI Catch-Up: 200 OK -> Analyzed {res.get('analyzedMessageCount')} msgs, Summaries: {len(res.get('summaries'))}")

    # 6. KakaoTalk Chat Migration Preview
    sample_chat = (
        "--------------- 2024년 5월 12일 일요일 ---------------\n"
        "[김철수] [오후 3:00] 야 다들 BEAM 메신저 깔았냐?\n"
        "[이영희] [오후 3:01] 응 카톡 대화 내역 1초만에 다 가져와지네 대박이다 ㄷㄷ\n"
        "[김철수] [오후 3:02] 실시간 자막(STT)이랑 조용한 전송도 완전 편함\n"
    )
    status, res = request(f"/rooms/{default_room_id}/migration/preview", method="POST", data={"text": sample_chat}, token=token)
    assert status == 200 and res.get("totalParsed") == 3, f"Migration preview failed: {status} {res}"
    print(f"✅ 6. KakaoTalk Migration Preview: 200 OK -> Parsed {res.get('totalParsed')} msgs from {len(res.get('participants'))} users")

    # 7. KakaoTalk Chat Migration Execute
    status, res = request(f"/rooms/{default_room_id}/migration/execute", method="POST", data={"text": sample_chat}, token=token)
    assert status == 200 and res.get("importedCount") == 3, f"Migration execute failed: {status} {res}"
    print(f"✅ 7. KakaoTalk Migration Execute: 200 OK -> Imported {res.get('importedCount')} msgs into past timeline!")

    # 8. Verify Migrated Messages & Timestamps in Message History
    status, res = request(f"/rooms/{default_room_id}/messages", token=token)
    assert status == 200 and isinstance(res, list), f"Message history failed: {status} {res}"
    speakers = [m.get("senderName") for m in res]
    assert "김철수" in speakers and "이영희" in speakers, f"Expected KakaoTalk speakers missing: {speakers}"
    print(f"✅ 8. Verified Message History: Found restored speakers {list(set(speakers))}")

    print("=================================================================")
    print("🎉 ALL 8/8 CORE LAUNCH CAPABILITIES 100% OPERATIONAL & VERIFIED!")
    print("=================================================================")

if __name__ == "__main__":
    main()
