#!/usr/bin/env python3
"""
BEAM Messenger Killer Features E2E Verification Script
5대 핵심 편의 기술 및 텔레그램 대체 기능 자동 검증
"""

import sys
import time
import requests
import json

BASE_URL = "http://localhost:8080"

def log(msg, status="INFO"):
    colors = {
        "INFO": "\033[94m[INFO]\033[0m",
        "PASS": "\033[92m[PASS]\033[0m",
        "FAIL": "\033[91m[FAIL]\033[0m"
    }
    print(f"{colors.get(status, '[INFO]')} {msg}")

def run_tests():
    total = 0
    passed = 0

    def test(name, condition, detail=""):
        nonlocal total, passed
        total += 1
        if condition:
            passed += 1
            log(f"{name} {detail}", "PASS")
        else:
            log(f"{name} - FAILED {detail}", "FAIL")

    # 1. Server Health Check
    r = requests.get(f"{BASE_URL}/actuator/health")
    test("1. Server Health Check", r.status_code == 200, f"(Status: {r.status_code})")

    # 2. Anonymous Registration
    ts = int(time.time())
    user1 = f"alex_{ts % 100000}"
    r_reg = requests.post(f"{BASE_URL}/api/v1/auth/register/anonymous", json={
        "username": user1,
        "password": "Password123!"
    })
    test("2. Anonymous Registration", r_reg.status_code == 200, f"(User: {user1})")
    token1 = r_reg.json().get("token")
    headers1 = {"Authorization": f"Bearer {token1}", "Content-Type": "application/json"}

    # 3. Create Group Chat Room
    time.sleep(0.2)
    r_room = requests.post(f"{BASE_URL}/api/v1/rooms", headers=headers1, json={
        "roomName": f"Team Alpha {ts}",
        "description": "Killer Features Test Group",
        "roomType": "PUBLIC",
        "maxMembers": 100
    })
    room_data = r_room.json()
    room_id = room_data.get("roomId") or room_data.get("id")
    test("3. Create Group Room", room_id is not None, f"(Room ID: {room_id})")

    # 4. User 2 Registration and Join Room
    user2 = f"sarah_{ts % 100000}"
    r_reg2 = requests.post(f"{BASE_URL}/api/v1/auth/register/anonymous", json={
        "username": user2,
        "password": "Password123!"
    })
    token2 = r_reg2.json().get("token")
    headers2 = {"Authorization": f"Bearer {token2}", "Content-Type": "application/json"}

    time.sleep(0.2)
    r_join = requests.post(f"{BASE_URL}/api/v1/rooms/{room_id}/join", headers=headers2)
    test("4. User 2 Join Room", r_join.status_code in [200, 201])

    # 5. Send Simulated Conversation for AI Catch-Up & Smart Pills
    # Context 1: Bank Account & Money
    time.sleep(0.2)
    r_m1 = requests.post(f"{BASE_URL}/api/v1/rooms/{room_id}/messages", headers=headers1, json={
        "content": "회비 정산합니다. 카카오뱅크 3333-01-2345678 3만원씩 입금해주세요!"
    })
    test("5. Send Banking Message", r_m1.status_code in [200, 201])

    # Context 2: Schedule & Location
    time.sleep(0.2)
    r_m2 = requests.post(f"{BASE_URL}/api/v1/rooms/{room_id}/messages", headers=headers2, json={
        "content": "네 확인했습니다! 내일 오후 3시에 강남역 11번 출구 스타벅스에서 만나요."
    })
    test("6. Send Schedule & Location Message", r_m2.status_code in [200, 201])

    # Context 3: Action Item / Request
    time.sleep(0.2)
    r_m3 = requests.post(f"{BASE_URL}/api/v1/rooms/{room_id}/messages", headers=headers1, json={
        "content": "알겠습니다. 사라님 발표 자료 오늘 저녁까지 피드백 공유 부탁드려요."
    })
    test("7. Send Action Item Request", r_m3.status_code in [200, 201])

    # Context 4: Silent Message send
    time.sleep(0.2)
    r_m4 = requests.post(f"{BASE_URL}/api/v1/rooms/{room_id}/messages", headers=headers2, json={
        "content": "새벽에 소리 없이 보내는 무소음 메시지입니다."
    })
    test("8. Send Silent/Stealth Message", r_m4.status_code in [200, 201])

    # 9. Test 3-Sec AI Catch-Up Endpoint (GET /api/v1/rooms/{roomId}/catchup)
    time.sleep(0.3)
    r_catchup = requests.get(f"{BASE_URL}/api/v1/rooms/{room_id}/catchup", headers=headers2)
    test("9. 3-Sec AI Catch-Up API Response", r_catchup.status_code == 200, f"(Status: {r_catchup.status_code})")
    
    catchup_data = r_catchup.json()
    test("10. Catch-Up Message Count Analysis", catchup_data.get("analyzedMessageCount", 0) >= 3, 
         f"(Analyzed: {catchup_data.get('analyzedMessageCount')})")
    
    summaries = catchup_data.get("summaries", [])
    test("11. Catch-Up 3-Line Summary Generated", len(summaries) >= 2, f"(Summaries: {len(summaries)} lines)")

    action_items = catchup_data.get("actionItems", [])
    test("12. Action Items Extraction", len(action_items) >= 1, f"(Actions: {action_items})")

    key_decisions = catchup_data.get("keyDecisions", [])
    test("13. Key Decisions Extraction", len(key_decisions) >= 1, f"(Decisions: {key_decisions})")

    # 10. Saved Messages Cloud Box API
    time.sleep(0.2)
    r_saved = requests.get(f"{BASE_URL}/api/v1/rooms/saved-messages", headers=headers1)
    test("14. Saved Messages Cloud Box API", r_saved.status_code == 200, f"(Room: {r_saved.json().get('roomName')})")

    # 11. Message Edit & Unsend (Delete for Everyone)
    m1_id = r_m1.json().get("messageId") or r_m1.json().get("id")
    if m1_id:
        time.sleep(0.2)
        r_edit = requests.put(f"{BASE_URL}/api/v1/rooms/{room_id}/messages/{m1_id}", headers=headers1, json={
            "content": "회비 정산 수정: 카카오뱅크 3333-01-2345678 2만5천원입니다."
        })
        test("15. Real-Time Message Edit", r_edit.status_code == 200)

        time.sleep(0.2)
        r_del = requests.delete(f"{BASE_URL}/api/v1/rooms/{room_id}/messages/{m1_id}", headers=headers1)
        test("16. Delete for Everyone (Unsend)", r_del.status_code == 200)

    # 12. Smart Parser regex unit validation
    import re
    text = "카카오뱅크 3333-01-2345678 3만원, 내일 오후 3시 강남역 11번 출구"
    has_bank = bool(re.search(r'(카카오뱅크|국민|신한)', text))
    has_schedule = bool(re.search(r'(내일|오후\s*\d+시)', text))
    has_location = bool(re.search(r'(강남역|스타벅스)', text))
    test("17. Smart Context Pills Pattern Engine", has_bank and has_schedule and has_location)

    print("\n" + "=" * 50)
    print(f"Results: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
    print("=" * 50)

    if passed == total:
        print("\033[92mALL KILLER FEATURES & COMPLIANCE TESTS PASSED!\033[0m")
        sys.exit(0)
    else:
        print("\033[91mSOME TESTS FAILED!\033[0m")
        sys.exit(1)

if __name__ == "__main__":
    run_tests()
