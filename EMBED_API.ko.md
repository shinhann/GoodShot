# GoodShot 임베드 API (`?mode=embed`)

**언어**: [English](./EMBED_API.md) · [繁體中文](./EMBED_API.zh-TW.md) · [日本語](./EMBED_API.ja.md) · **한국어**

`window.postMessage`만으로 **GoodShot**을 모든 웹사이트, LMS, **Google Apps Script(GAS)** 앱에 무료로 연동할 수 있습니다. **별도 서버가 필요 없으며**, 모든 이미지 처리·주석·내보내기가 사용자 브라우저에서 실행됩니다.

---

## 1. 시작 URL

`<iframe>` 또는 `window.open()`으로 호출합니다:

```text
https://goodshot.shinhann.com/?mode=embed&parentOrigin=https://your-app.example.com
```

| 파라미터 | 필수 | 설명 |
| :--- | :---: | :--- |
| `mode=embed` | 필수 | 임베드 모드 활성화(시작 화면 및 초안 배너 숨김, **완료** 버튼 표시). |
| `parentOrigin` | 권장 | `postMessage` 허용 출처를 고정(GAS 등 origin이 `'null'`인 샌드박스 iframe에서는 생략). |
| `autosave=1` | 선택 | 편집을 멈춘 후 4초 뒤 `GOODSHOT_AUTOSAVE`를 자동 전송합니다. |

---

## 2. 메시지 흐름

1. **GoodShot → 호스트**: `{ type: 'GOODSHOT_READY' }`
2. **호스트 → GoodShot**: `{ type: 'GOODSHOT_LOAD_IMAGE', dataUrl?, project?, meta? }`
3. **GoodShot → 호스트** (**완료** 클릭 시): `{ type: 'GOODSHOT_SAVE_IMAGE', dataUrl, thumbnailDataUrl?, project?, meta? }`
4. **GoodShot → 호스트** (선택 `&autosave=1`): `{ type: 'GOODSHOT_AUTOSAVE', dataUrl, thumbnailDataUrl?, project?, meta? }`

### 최소 예제 (HTML + JavaScript)

```js
const GOODSHOT_ORIGIN = 'https://goodshot.shinhann.com';
const editorWin = window.open(
  `${GOODSHOT_ORIGIN}/?mode=embed&parentOrigin=${encodeURIComponent(window.location.origin)}`,
  'goodshot-editor'
);

window.addEventListener('message', (event) => {
  if (event.origin !== GOODSHOT_ORIGIN) return;
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'GOODSHOT_READY') {
    editorWin?.postMessage(
      {
        type: 'GOODSHOT_LOAD_IMAGE',
        dataUrl: myImageDataUrl, // 이어서 편집하려면 `project` (.goodshot JSON) 전달
        meta: { itemId: 'card-42' }
      },
      GOODSHOT_ORIGIN
    );
  }

  if (msg.type === 'GOODSHOT_SAVE_IMAGE') {
    console.log('Annotated PNG:', msg.dataUrl);
    console.log('Thumbnail (<=480px):', msg.thumbnailDataUrl);
    console.log('Editable project JSON:', msg.project);
    console.log('Echoed metadata:', msg.meta);
  }
});
```

---

## 3. `.goodshot` 프로젝트 형식 (`version: 1`)

암호화되지 않은 공개 JSON 형식입니다:

```json
{
  "version": 1,
  "savedAt": "2026-12-31T00:00:00.000Z",
  "canvasWidth": 1280,
  "canvasHeight": 720,
  "paperMode": false,
  "bgDataUrl": "data:image/png;base64,...",
  "origBgDataUrl": "data:image/png;base64,...",
  "objects": []
}
```

---

## 4. 용량 권장 사항 (특히 Google Apps Script)

- **Base64는 원본보다 약 33% 커집니다.**
- GAS `google.script.run` 등은 단일 요청 한도가 약 **3~5 MB**이므로 입력 이미지를 **1600~1920px**(WebP/JPEG)로 리사이즈하고, 저장 시 `dataUrl`·`thumbnailDataUrl`·`project`를 분리해 업로드하세요.

---

© 2026 GoodShot · CC BY-NC-SA 4.0 · [GitHub](https://github.com/shinhann/GoodShot)
