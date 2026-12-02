# Room-In-Us-Front

## 후기 이미지 다운로드

- 개발 서버(`npm run dev`), 빌드 미리보기(`npm run preview`), 배포 서버(`npm start`)와 Vercel은 `/api/image-proxy?url=...`에서 같은 이미지 프록시를 사용합니다.
- 테마 이미지 제공처는 `server/themeImageHosts.mjs`에서 정확한 호스트명으로 관리합니다. 새로운 출처는 공개 테마 이미지 URL을 확인한 뒤 추가하며, 리디렉션 대상도 허용 목록에 있어야 합니다.
- 이미지 URL의 서명과 쿼리를 유지하고, 프록시 실패 시 브라우저에서 원본 이미지를 읽어 재시도합니다. PNG에는 읽기와 디코딩을 확인한 이미지를 내장합니다.
- 이미지를 읽거나 디코딩할 수 없으면 재시도 및 사진 업로드를 안내합니다. 원본 파일 삭제, 인증서 오류, 연결 실패는 이미지 제공처의 조치가 필요할 수 있습니다.

관련 회귀 테스트:

```sh
node --test tests/image-proxy.test.cjs tests/my-reviews-share.test.cjs
```
