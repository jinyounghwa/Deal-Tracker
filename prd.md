[PRD] Global Deal Tracker: 로컬 프로토타입
1. 프로젝트 목적
핵심 가치: 분산된 글로벌 할인 정보를 일관된 UI로 통합하고, 정확한 남은 시간을 제공하여 구매 긴박감 조성.

단기 목표: 로그인/수익화 없이 3개 타겟 사이트의 데이터를 성공적으로 수집하여 로컬 화면에 출력 및 검색 기능 검증.

2. 타겟 데이터 소스 (Phase 1)
AppSumo: 디지털 자산 및 SaaS (구독권 할인 핵심)

DealNews: 북미 가전, 잡화 등 종합 핫딜

YesStyle: K-뷰티 및 패션 (영문 기반 역직구 데이터)

3. 핵심 기능 및 로직
3.1. 시간 표기 전략 (Time Logic)
가장 중요한 '시간'은 세 가지 정보를 카드에 모두 노출하여 신뢰도와 긴박감을 동시에 잡습니다.

Local Time: 사용자(브라우저) 기준 마감 시각 (예: "내 주변 마감: 12/26 15:00")

Origin Time: 본토(출처 사이트) 기준 마감 시각 (예: "현지 마감: EST 01:00")

Countdown: 실시간 잔여 시간 (예: "남은 시간: 02:45:12") - 1초 단위 갱신

3.2. 데이터 정규화 (Data Normalization)
출처가 달라도 DB에는 아래 형식으로 통일하여 저장합니다.

uid: 고유 식별자

source: [AppSumo, DealNews, YesStyle]

title: 상품명 (너무 길 경우 자동 절삭)

image_url: 대표 이미지 1장

discount_rate: 할인율 (%)

final_price: 최종 할인가 (USD 기준 통일)

target_url: 클릭 시 이동할 원본 링크

expires_at: 마감 시각 (UTC 기준 저장)

4. UI/UX 설계 (일관된 인터페이스)
A. 메인 대시보드
검색바: 상품명, 브랜드, 카테고리 키워드 검색.

필터: 소스별(AppSumo만 보기 등), 할인율 높은 순, 마감 임박 순 정렬.

카드 리스트: 3개 사이트의 데이터가 섞여서 출력됨.

B. 딜 카드(Deal Card) 디자인
Visual: 1:1 비율의 상품 이미지 + 상단에 할인율 배지.

Info: 상품명 + 출처 로고.

Time Section (핵심):

Remaining: 05:12:33 (빨간색 강조)

Local: Dec 26, 18:00 (KST)

Origin: Dec 26, 04:00 (EST)

Action: "Go to Deal" 버튼 (새 창 열기).

5. 기술 스택 (로컬 검토용)
언어: TypeScript

프레임워크: Next.js 16(App Router)

DB: SQLite (설치 없이 파일로 관리 가능하여 로컬 검증에 최적)

크롤러: Playwright (AppSumo와 DealNews의 동적 로딩 대응)

상태 관리: React Query (실시간 데이터 동기화 및 캐싱)

6. 개발팀 주문 사항 (Prompt for Developers)
"우리는 수익 모델보다 데이터의 일관성과 시간의 정확성을 먼저 검증한다.

AppSumo, DealNews, YesStyle에서 데이터를 긁어올 때, 각 사이트의 마감 시각 파싱 로직을 최우선으로 작성할 것.

마감 시각은 DB에 UTC로 저장하되, 프론트엔드에서는 브라우저의 로케일을 감지해 현지 시각과 원본 시각을 모두 보여줄 것.

모든 상품 카드는 출처와 관계없이 동일한 크기와 폰트, 레이아웃을 유지해야 한다.

만료 시간이 지난 아이템은 DB에서 지우지 말고 is_active: false 처리하여 리스트에서만 제외할 것."

크롤링을 테스트 해서 안될경우 다른 대상을 사용할 것 (예: PitchGround, Dealify)