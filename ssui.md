# SSUI (Super Simple UI) Format Manual

SSUI는 마크다운 코드 블록에서 구조화된 UI를 정의하는 포맷입니다.

## 기본 문법

### 코드 블록 타입

````markdown
```ssui

 内容

```
````

### 옵션

- `ssui` - 프리뷰만 표시 (기본값)
- `ssui[code]` - 코드만 표시
- `ssui[preview]` - 프리뷰만 표시
- `ssui[code,preview]` - 코드와 프리뷰 모두 표시 (순서 변경 가능)

---

## 블럭 타입

### Window (제목 있음)

```
[===제목
  내용
===]
```

- 상단에 제목 표시
- 파란색 헤더 바

### Box (제목 없음)

```
[---
  내용
---]
```

- 제목 없음, 테두리만 표시


### 블럭 안에 블럭 중첩 (박스 혹은 윈도우)

```ssui
[===outer
  [---
    [item1] [item2]
  ---]
===]
```

---

### 멀티 단 (사이에 resizable split 생성)
```
[---
  왼쪽 단 내용
---] | [---
  오른쪽 단 내용
---]
```

---

## 인라인 요소

### 버튼

- `[text]` - 버튼 (테두리+rounded 모서리)

### 에디트 박스

- `[___]` - 빈 에디트 박스 (밑줄 3개 이상)
- `[_abc_]` - "abc" 텍스트가 포함된 에디트 박스

### 비밀번호 입력

- `[***]` - 비밀번호 입력 에디트 박스 (별 3개 이상)

### 체크박스

- `[]` - 빈 체크박스 (☑)

### 라디오 버튼

- `()` - 빈 라디오 버튼 (○)

---

## 예시

### 완전한 예시

```ssui
[===로그인
  사용자명: [___]
  비밀번호: [***]
  [] 로그인
  [---
    [확인]
    [취소]
  ---]
===]

[===등록
  이름: [___]
  [확인] [취소]
===]
```

### 중첩 예시

```ssui
[---
  [설정]

  [---
    [일반]
    [알림]
    [계정]
  ---]

  [---
    [정보]
  ---]
 ---]
```

---

## HTML에서 사용하기

### ESM 모듈로 import

```html
<script type="module">
  import { initialize, render } from './ssui.mjs';
  
  // 자동 초기화
  initialize();
  
  // 또는 수동으로 렌더링
  const html = render('[---내용---]');
</script>
```

### 옵션

```javascript
initialize({
  checkboxSvg: '<svg>...</svg>',  // 커스텀 체크박스 SVG
  radioSvg: '<svg>...</svg>',      // 커스텀 라디오 버튼 SVG
  cssClasses: {                     // CSS 클래스 커스터마이징
    button: 'my-button',
    editBox: 'my-edit-box',
    window: 'my-window',
    windowHeader: 'my-header',
    windowContent: 'my-content',
    box: 'my-box',
    boxContent: 'my-content'
  }
});
```

---

## 라이브러리 API

### 함수

- `tokenize(text: string): Token[]` - 텍스트를 토큰으로 파싱
- `renderTokens(tokens: Token[]): string` - 토큰을 HTML로 렌더링
- `parse(text: string): string` - 텍스트를 HTML로 변환 (인라인만)
- `parseBlock(lines: string[]): Block` - 라인 배열을 블럭 트리로 파싱
- `renderBlock(block: Block, processFn: Function): string` - 블럭을 HTML로 렌더링
- `render(ssuiText: string): string` - SSUI 텍스트 전체를 HTML로 변환
- `initialize(options?: SSSUIOptions): void` - DOM의 `<pre class="ssui">` 자동 렌더링

---

## 참고

- 블럭 마지막의 빈 줄은 무시됨
- 블럭 내부 줄의 앞쪽 공백은 무시됨
- 줄바꿈은 유지됨