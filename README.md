# 다운투윈 사이트

사이트는 정적 파일로 배포됩니다. Jinachin 아코디언 갤러리의 React 소스를 변경한 후에는 다음 명령으로 배포용 파일을 다시 생성합니다.

```sh
npm ci
npm run build:jinachin
```

생성된 `assets/jinachin/accordion-gallery.js`, `accordion-gallery.css`, `accordion-gallery.js.LEGAL.txt`와 `src/jinachin/`의 라이선스 파일을 함께 배포합니다. React Bits 컴포넌트의 사용 조건은 `src/jinachin/REACT-BITS-LICENSE.txt`를 참고하세요.
